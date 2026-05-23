// ============================================================
// RAT FRAMEWORK - Reactivity System
// (useState, useEffect, component lifecycle)
// ============================================================

import type { ComponentContext, EffectEntry, Setter } from "../typescript/types";
import type { VNode, ComponentFn, Props } from "../typescript/types";
import { createDOM, patch, applyProps, hydrateDOM } from "./vdom";

// ============================================================
// Global Hook State
// ============================================================

let currentContext: ComponentContext | null = null;
const contextStack: ComponentContext[] = [];

export function setCurrentContext(ctx: ComponentContext | null): void {
  currentContext = ctx;
}

export function getCurrentContext(): ComponentContext | null {
  return currentContext;
}

export function createDummyContext(): ComponentContext {
  return {
    states: [],
    effects: [],
    stateIndex: 0,
    effectIndex: 0,
    element: null as any,
    dirty: false,
  }
}

function pushContext(ctx: ComponentContext): void {
  contextStack.push(ctx);
  currentContext = ctx;
}

function popContext(): void {
  contextStack.pop();
  currentContext = contextStack[contextStack.length - 1] ?? null;
}

// ============================================================
// useState
// ============================================================

export function useState<T>(initial: T): [() => T, Setter<T>] {
  if (!currentContext) {
    throw new Error("[Rat] useState called outside of component render");
  }

  const ctx = currentContext;
  const idx = ctx.stateIndex++;

  if (ctx.states[idx] === undefined) {
    ctx.states[idx] = initial;
  }

  const getter = (): T => ctx.states[idx];

  const setter: Setter<T> = (valueOrUpdater) => {
    const next =
      typeof valueOrUpdater === "function"
        ? (valueOrUpdater as (prev: T) => T)(ctx.states[idx])
        : valueOrUpdater;

    if (ctx.states[idx] !== next) {
      ctx.states[idx] = next;
      scheduleUpdate(ctx);
    }
  };

  return [getter, setter];
}

// ============================================================
// useEffect
// ============================================================

export function useEffect(
  fn: () => void | (() => void),
  deps?: any[]
): void {
  if (!currentContext) {
    throw new Error("[Rat] useEffect called outside of component render");
  }

  const ctx = currentContext;
  const idx = ctx.effectIndex++;

  if (!ctx.effects[idx]) {
    ctx.effects[idx] = { fn, deps, cleanup: null, prevDeps: null };
  } else {
    ctx.effects[idx].fn = fn;
    ctx.effects[idx].deps = deps;
  }
}

// ============================================================
// Update Scheduler
// ============================================================

const updateQueue = new Set<ComponentInstance>();
let rafId: number | null = null;

function scheduleUpdate(ctx: ComponentContext): void {
  const instance = instanceMap.get(ctx);
  if (instance) {
    updateQueue.add(instance);
    if (!rafId) {
      rafId = requestAnimationFrame(flushUpdates);
    }
  }
}

function flushUpdates(): void {
  rafId = null;
  const batch = [...updateQueue];
  updateQueue.clear();
  for (const inst of batch) {
    inst.update();
  }
}

// ============================================================
// Component Instance
// ============================================================

const instanceMap = new WeakMap<ComponentContext, ComponentInstance>();

export class ComponentInstance {
  private ctx: ComponentContext;
  private fn: ComponentFn;
  private container: HTMLElement;
  private currentVNode: VNode | null = null;
  private startMarker: Node | null = null;
  private endMarker: Node | null = null;

  constructor(fn: ComponentFn, props: Props, container: HTMLElement) {
    this.fn = fn;
    this.container = container;
    this.ctx = {
      states: [],
      effects: [],
      stateIndex: 0,
      effectIndex: 0,
      element: container,
      dirty: false,
    };
    instanceMap.set(this.ctx, this);
  }

  setMarkers(start: Node, end: Node): void {
    this.startMarker = start
    this.endMarker = end
  }

  render(props: Props): void {
    this.ctx.stateIndex = 0;
    this.ctx.effectIndex = 0;

    pushContext(this.ctx);
    try {
      const newVNode = this.fn(props) as VNode | null

      if (this.currentVNode === null) {
        const dom = createDOM(newVNode);
        if (dom) this.container.appendChild(dom);
      } else if (this.startMarker) {
        const parent = this.startMarker.parentNode
        if (parent) {
          let idx = 0
          let n = parent.firstChild
          while (n && n !== this.startMarker) { idx++; n = n.nextSibling }
          patch(parent, newVNode, this.currentVNode, idx + 1)
        }
      } else {
        patch(this.container, newVNode, this.currentVNode, 0);
      }

      this.currentVNode = newVNode;
      this.runEffects();
    } finally {
      popContext();
    }
  }

  update(): void {
    this.ctx.stateIndex = 0;
    this.ctx.effectIndex = 0;

    pushContext(this.ctx);
    let newVNode: VNode | null = null;
    try {
      newVNode = this.fn(this._props ?? {}) as VNode | null;
    } finally {
      popContext();
    }

    let savedStyleHTML = ''
    if (this.startMarker && this.currentVNode) {
      const parent = this.startMarker.parentNode
      if (parent) {
        let idx = 0
        let n = parent.firstChild
        while (n && n !== this.startMarker) { idx++; n = n.nextSibling }
        const root = parent.childNodes[idx + 1]
        if (root instanceof HTMLElement) {
          const s = root.querySelector('style')
          if (s) savedStyleHTML = s.innerHTML
        }
        patch(parent, newVNode, this.currentVNode, idx + 1)
        const newRoot = parent.childNodes[idx + 1]
        if (newRoot instanceof HTMLElement && !newRoot.querySelector('style') && savedStyleHTML) {
          const style = document.createElement('style')
          style.innerHTML = savedStyleHTML
          newRoot.appendChild(style)
        }
      }
    } else {
      patch(this.container, newVNode, this.currentVNode, 0)
    }

    this.currentVNode = newVNode;
    this.runEffects();
  }

  private _props: Props = {};

  mount(props: Props): void {
    this._props = props;
    this.ctx.stateIndex = 0;
    this.ctx.effectIndex = 0;

    pushContext(this.ctx);
    try {
      const newVNode = this.fn(props) as VNode | null

      if (this.currentVNode === null) {
        const dom = createDOM(newVNode);
        if (dom) this.container.appendChild(dom);
      } else {
        patch(this.container, newVNode, this.currentVNode, 0);
      }

      this.currentVNode = newVNode;
      this.runEffects();
    } finally {
      popContext();
    }
  }

  hydrate(props: Props): void {
    this._props = props
    this.ctx.stateIndex = 0
    this.ctx.effectIndex = 0

    pushContext(this.ctx)
    try {
      const newVNode = this.fn(props) as VNode | null

      if (newVNode) {
        if (this.startMarker) {
          this.unsyncFromMarkers()
          const dom = createDOM(newVNode)
          if (dom) this.container.appendChild(dom)
          this.syncToMarkers()
        } else if (this.container.childNodes.length === 0) {
          const dom = createDOM(newVNode)
          if (dom) this.container.appendChild(dom)
        } else {
          hydrateDOM(newVNode, this.container, 0)
        }
      }

      this.currentVNode = newVNode
      this.runEffects()
    } finally {
      popContext()
    }
  }

  destroy(): void {
    for (const effect of this.ctx.effects) {
      if (effect.cleanup) effect.cleanup();
    }
  }

  private unsyncFromMarkers(): void {
    if (!this.startMarker || !this.endMarker) return
    const toMove: Node[] = []
    let node = this.startMarker.nextSibling
    while (node && node !== this.endMarker) {
      toMove.push(node)
      node = node.nextSibling
    }
    for (const child of toMove) {
      this.container.appendChild(child)
    }
  }

  private syncToMarkers(): void {
    if (!this.startMarker || !this.endMarker) return
    const parent = this.startMarker.parentNode
    if (!parent) return
    let node = this.startMarker.nextSibling
    while (node && node !== this.endMarker) {
      const next = node.nextSibling
      parent.removeChild(node)
      node = next
    }
    while (this.container.firstChild) {
      parent.insertBefore(this.container.firstChild, this.endMarker)
    }
  }

  private runEffects(): void {
    for (const effect of this.ctx.effects) {
      const { fn, deps, prevDeps } = effect;

      const shouldRun =
        prevDeps === null ||
        deps === undefined ||
        !depsEqual(deps, prevDeps);

      if (shouldRun) {
        if (effect.cleanup) {
          effect.cleanup();
          effect.cleanup = null;
        }
        const cleanup = fn();
        effect.cleanup = cleanup ?? null;
        effect.prevDeps = deps ? [...deps] : null;
      }
    }
  }
}

function depsEqual(a: any[], b: any[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((v, i) => Object.is(v, b[i]));
}

// ============================================================
// renderComponent — top-level mount helper
// ============================================================

export function renderComponent(
  fn: ComponentFn,
  props: Props,
  container: HTMLElement
): ComponentInstance {
  const inst = new ComponentInstance(fn, props, container);
  inst.mount(props);
  return inst;
}

export function hydrateComponent(
  fn: ComponentFn,
  props: Props,
  container: HTMLElement
): ComponentInstance | null {
  if (container.getAttribute("data-rat-hydrated") === "true") return null
  const inst = new ComponentInstance(fn, props, container);
  inst.hydrate(props);
  container.setAttribute("data-rat-hydrated", "true")
  return inst;
}

export function hydrateComponentMarkers(
  fn: ComponentFn,
  props: Props,
  startMarker: Node,
  endMarker: Node
): ComponentInstance {
  const container = document.createElement('div')
  const inst = new ComponentInstance(fn, props, container)
  inst.setMarkers(startMarker, endMarker)
  inst.hydrate(props)
  return inst
}

export function hydrateCSRComponents(container: HTMLElement): void {
  const walker = document.createTreeWalker(container, 128, null)
  while (walker.nextNode()) {
    const val = walker.currentNode.nodeValue
    if (val && val.startsWith('*rat-')) {
      const id = val.slice(1)
      const start = walker.currentNode
      let end = start.nextSibling
      while (end && !(end.nodeType === 8 && end.nodeValue === '/*' + id)) {
        end = end.nextSibling
      }
      if (!end) break
      // Import widget module for this component
      // (handled by companion boot for SSR, inline for CSR)
    }
  }
}
