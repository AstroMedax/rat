// ============================================================
// RAT FRAMEWORK - Virtual DOM & JSX Runtime
// ============================================================

import type { VNode, Props, Children, ComponentFn } from "../typescript/types";

// ============================================================
// JSX Factory
// ============================================================

export function h(
  type: string | ComponentFn | null,
  props: Props | null,
  ...children: Children[]
): VNode {
  const normalizedProps: Props = props ?? {};

  const flatChildren = flattenChildren(children);
  if (flatChildren.length === 1) {
    normalizedProps.children = flatChildren[0];
  } else if (flatChildren.length > 1) {
    normalizedProps.children = flatChildren;
  }

  // Flatten nested arrays in children prop (from .map() in JSX)
  if (Array.isArray(normalizedProps.children)) {
    normalizedProps.children = normalizedProps.children.flat(Infinity);
  }

  return { type, props: normalizedProps, key: normalizedProps.key ?? null };
}

export function Fragment(props: Props): VNode {
  return h(null, null, ...(Array.isArray(props.children) ? props.children : [props.children]));
}

function flattenChildren(children: any[]): any[] {
  const result: any[] = [];
  for (const child of children) {
    if (Array.isArray(child)) {
      result.push(...flattenChildren(child));
    } else if (child !== null && child !== undefined && child !== false) {
      result.push(child);
    }
  }
  return result;
}

// ============================================================
// CSR Component Tracking (used by build system)
// ============================================================

export interface CSRResult {
  id: string
  fn: Function
  props: Props
}

let csrResults: CSRResult[] = []
let csrCounter = 0
// Flag: true saat renderToString dipanggil untuk CSR page pre-render
let csrPageContext = false

export function setCSRPageContext(val: boolean): void {
  csrPageContext = val
}

export function clearCSRResults(): void {
  csrResults = []
  csrCounter = 0
  csrPageContext = false
}

export function getCSRResults(): CSRResult[] {
  return csrResults
}

// ============================================================
// SSR Renderer - VNode → HTML string
// ============================================================

const VOID_ELEMENTS = new Set([
  "area", "base", "br", "col", "embed", "hr", "img", "input",
  "link", "meta", "param", "source", "track", "wbr",
]);

const HTML_ATTR_MAP: Record<string, string> = {
  className: "class",
  htmlFor: "for",
  tabIndex: "tabindex",
  readOnly: "readonly",
  maxLength: "maxlength",
  colSpan: "colspan",
  rowSpan: "rowspan",
  crossOrigin: "crossorigin",
  autoComplete: "autocomplete",
  autoFocus: "autofocus",
  encType: "enctype",
  accessKey: "accesskey",
  charSet: "charset",
};

const RAW_TAGS = new Set(["style", "script"])
const URL_ATTRS = new Set(["href", "src", "action", "formaction", "xlink:href"])

function sanitizeUrl(url: string): string {
  if (typeof url !== "string") return url
  const trimmed = url.trim().toLowerCase()
  if (/^(javascript|vbscript|data):/.test(trimmed)) {
    console.warn(`[Rat] Blocked dangerous protocol in URL`)
    return "#"
  }
  return url
}

export function renderToString(node: VNode | null | undefined | string | number | boolean, raw?: boolean): string {
  if (node === null || node === undefined || node === false) return "";
  if (typeof node === "string") return raw ? node : escapeHtml(node);
  if (typeof node === "number") return String(node);
  if (typeof node === "boolean") return "";

  const { type, props } = node;

  // Fragment
  if (type === null) {
    return renderChildren(props.children, false);
  }

  // Component function
  if (typeof type === "function") {
    if ((type as any).csr === true) {
      if (csrPageContext) {
        // CSR page rendering CSR component → try function directly
        // (gagal di server → fallback markers)
        try {
          const result = type(props);
          return renderToString(result as any, raw);
        } catch (err) {
          const msg = (err as Error).message ?? ""
          if (msg.includes("useState called outside") || msg.includes("useEffect called outside")) {
            const id = `rat-${++csrCounter}`
            csrResults.push({ id, fn: type as Function, props })
            return `<!--*${id}--><!--/*${id}-->`
          }
          throw err
        }
      }
      const id = `rat-${++csrCounter}`
      csrResults.push({ id, fn: type as Function, props })
      return `<!--*${id}--><!--/*${id}-->`
    }
    try {
      const result = type(props);
      return renderToString(result as any, raw);
    } catch (err) {
      // CSR component in bundled module (no fn.csr marker)
      // Check if error is from useState/useEffect outside component
      const msg = (err as Error).message ?? ""
      if (msg.includes("useState called outside") || msg.includes("useEffect called outside")) {
        const id = `rat-${++csrCounter}`
        csrResults.push({ id, fn: type as Function, props })
        return `<!--*${id}--><!--/*${id}-->`
      }
      throw err
    }
  }

  // HTML element
  const tag = type as string;
  const hasHtml = props.dangerouslySetInnerHTML?.__html != null
  const attrs = buildAttrs(props, hasHtml);
  const isRaw = RAW_TAGS.has(tag)
  const children = hasHtml ? props.dangerouslySetInnerHTML.__html : renderChildren(props.children, isRaw);

  if (VOID_ELEMENTS.has(tag)) {
    return `<${tag}${attrs}>`;
  }

  return `<${tag}${attrs}>${children}</${tag}>`;
}

function renderChildren(children: any, raw: boolean): string {
  if (children === null || children === undefined) return "";
  if (Array.isArray(children)) {
    return children.map((c) => renderToString(c, raw)).join("");
  }
  return renderToString(children, raw);
}

function buildAttrs(props: Props, hasHtml: boolean = false): string {
  let result = "";
  for (const [key, value] of Object.entries(props)) {
    if (key === "children" || key === "key") continue;
    if (key.startsWith("on") && typeof value === "function") continue;
    if (value === null || value === undefined || value === false) continue;
    if (hasHtml && (key === "dangerouslySetInnerHTML" || key === "__html")) continue;

    const attrName = HTML_ATTR_MAP[key] ?? key;
    let attrValue = value

    // Sanitize URL-valued attributes (XSS: javascript: protocol)
    if (URL_ATTRS.has(attrName) || URL_ATTRS.has(key)) {
      attrValue = sanitizeUrl(String(value))
    }

    if (key === "style" && typeof value === "object") {
      result += ` style="${buildStyle(value)}"`;
    } else if (value === true) {
      result += ` ${attrName}`;
    } else {
      result += ` ${attrName}="${escapeAttr(String(attrValue))}"`;
    }
  }
  return result;
}

function buildStyle(style: Record<string, any>): string {
  return Object.entries(style)
    .map(([k, v]) => `${camelToKebab(k)}:${v}`)
    .join(";");
}

function camelToKebab(str: string): string {
  return str.replace(/([A-Z])/g, (m) => `-${m.toLowerCase()}`);
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeAttr(str: string): string {
  return str.replace(/"/g, "&quot;").replace(/&/g, "&amp;");
}

// ============================================================
// DOM Renderer (Client-side) - VNode → real DOM
// ============================================================

export function mount(vnode: VNode, container: HTMLElement): void {
  const dom = createDOM(vnode);
  if (dom) container.appendChild(dom);
}

export function createDOM(node: any): Node | null {
  if (node === null || node === undefined || node === false) return null;
  if (typeof node === "string" || typeof node === "number") {
    return document.createTextNode(String(node));
  }
  if (Array.isArray(node)) {
    const frag = document.createDocumentFragment();
    for (const child of node) {
      const dom = createDOM(child);
      if (dom) frag.appendChild(dom);
    }
    return frag;
  }

  const { type, props } = node as VNode;

  if (type === null) {
    const frag = document.createDocumentFragment();
    const children2 = Array.isArray(props.children) ? props.children : props.children != null ? [props.children] : [];
    for (const child of children2) {
      const dom = createDOM(child);
      if (dom) frag.appendChild(dom);
    }
    return frag;
  }

  if (typeof type === "function") {
    try {
      return createDOM(type(props))
    } catch (err) {
      const msg = (err as Error).message ?? ""
      if (msg.includes("useState called outside") || msg.includes("useEffect called outside")) {
        // CSR component during full DOM creation — skip
        return null
      }
      throw err
    }
  }

  const el = document.createElement(type as string);
  applyProps(el, props, {});
  if (type === "style" || type === "script") {
    const content = typeof props.children === "string" ? props.children
      : Array.isArray(props.children) ? props.children.map(c => typeof c === "string" ? c : "").join("")
      : ""
    el.textContent = content
    return el
  }
  const children = props.children;
  const childArray = Array.isArray(children) ? children : children != null ? [children] : [];
  for (const child of childArray) {
    const dom = createDOM(child);
    if (dom) el.appendChild(dom);
  }
  return el;
}



export function applyProps(el: HTMLElement, newProps: Props, oldProps: Props): void {
  // Remove old props
  for (const key of Object.keys(oldProps)) {
    if (key === "children" || key === "key") continue;
    if (!(key in newProps)) {
      if (key.startsWith("on")) {
        const evt = key.slice(2).toLowerCase();
        el.removeEventListener(evt, oldProps[key]);
      } else {
        el.removeAttribute(HTML_ATTR_MAP[key] ?? key);
      }
    }
  }

  // Set new props
  for (const [key, value] of Object.entries(newProps)) {
    if (key === "children" || key === "key") continue;
    if (oldProps[key] === value) continue;

    if (key.startsWith("on") && typeof value === "function") {
      const evt = key.slice(2).toLowerCase();
      if (oldProps[key]) el.removeEventListener(evt, oldProps[key]);
      el.addEventListener(evt, value);
    } else if (key === "style" && typeof value === "object") {
      Object.assign(el.style, value);
    } else if (key === "className") {
      el.className = value ?? "";
    } else if (value === null || value === undefined || value === false) {
      el.removeAttribute(HTML_ATTR_MAP[key] ?? key);
    } else if (value === true) {
      el.setAttribute(HTML_ATTR_MAP[key] ?? key, "");
    } else {
      const safeValue = URL_ATTRS.has(key) ? sanitizeUrl(String(value)) : String(value)
      el.setAttribute(HTML_ATTR_MAP[key] ?? key, safeValue);
    }
  }
}

// ============================================================
// Hydration — attach event listeners to existing DOM
// (no DOM creation, walks existing tree in parallel with VNode)
// ============================================================

function skipCSRMarkers(parent: HTMLElement, startIndex: number): number {
  let i = startIndex
  while (i < parent.childNodes.length) {
    const node = parent.childNodes[i]
    if (node.nodeType === 8) {
      const val = node.nodeValue ?? ''
      if (val.startsWith('/*')) {
        return i + 1
      }
    }
    i++
  }
  return startIndex + 2
}

export function hydrateDOM(node: any, el: HTMLElement, index: number = 0): void {
  if (node === null || node === undefined || node === false) return

  if (typeof node === "string" || typeof node === "number") {
    const existing = el.childNodes[index]
    if (existing && existing.nodeValue !== String(node)) {
      existing.nodeValue = String(node)
    }
    return
  }

  if (Array.isArray(node)) {
    let di = 0
    for (let i = 0; i < node.length; i++) {
      hydrateDOM(node[i], el, di)
      if (el.childNodes[di]?.nodeType === 8) {
        di = skipCSRMarkers(el, di)
      } else {
        di++
      }
    }
    return
  }

  const { type, props } = node as VNode

  if (type === null) {
    const children = Array.isArray(props.children) ? props.children : props.children != null ? [props.children] : []
    let di = 0
    for (let i = 0; i < children.length; i++) {
      hydrateDOM(children[i], el, di)
      if (el.childNodes[di]?.nodeType === 8) {
        di = skipCSRMarkers(el, di)
      } else {
        di++
      }
    }
    return
  }

  if (typeof type === "function") {
    try {
      hydrateDOM(type(props), el, index)
    } catch (err) {
      const msg = (err as Error).message ?? ""
      if (msg.includes("useState called outside") || msg.includes("useEffect called outside")) {
        // CSR component — skip during hydration, handled by companion boot
        return
      }
      throw err
    }
    return
  }

  if (type === "head") {
    return
  }

  if (type === "html") {
    const children = Array.isArray(props.children) ? props.children : props.children != null ? [props.children] : []
    for (const child of children) {
      if (child && typeof child === "object" && (child as any).type === "body") {
        hydrateDOM(child, el, index)
        return
      }
    }
    return
  }

  if (type === "body") {
    const children = Array.isArray(props.children) ? props.children : props.children != null ? [props.children] : []
    let di = 0
    for (let i = 0; i < children.length; i++) {
      hydrateDOM(children[i], el, di)
      if (el.childNodes[di]?.nodeType === 8) {
        di = skipCSRMarkers(el, di)
      } else {
        di++
      }
    }
    return
  }

  const existing = el.childNodes[index]
  if (existing instanceof HTMLElement) {
    applyProps(existing, props, {})
    const children = props.children
    const childArray = Array.isArray(children) ? children : children != null ? [children] : []
    let di = 0
    for (let i = 0; i < childArray.length; i++) {
      hydrateDOM(childArray[i], existing, di)
      if (existing.childNodes[di]?.nodeType === 8) {
        di = skipCSRMarkers(existing, di)
      } else {
        di++
      }
    }
  }
}

// ============================================================
// Diffing / Patch (simplified reconciler)
// ============================================================

export function patch(parent: Node, newNode: any, oldNode: any, index: number = 0): void {
  const domChild = parent.childNodes[index];

  if (oldNode === null || oldNode === undefined) {
    const dom = createDOM(newNode);
    if (dom) parent.appendChild(dom);
    return;
  }

  if (newNode === null || newNode === undefined || newNode === false) {
    if (domChild) parent.removeChild(domChild);
    return;
  }

  if (typeof newNode !== typeof oldNode || 
      (typeof newNode === "string" && newNode !== oldNode)) {
    const dom = createDOM(newNode);
    if (dom && domChild) parent.replaceChild(dom, domChild);
    return;
  }

  if (typeof newNode === "string" || typeof newNode === "number") {
    if (domChild && domChild.nodeValue !== String(newNode)) {
      domChild.nodeValue = String(newNode);
    }
    return;
  }

  if (newNode.type !== oldNode.type) {
    const dom = createDOM(newNode);
    if (dom && domChild) parent.replaceChild(dom, domChild);
    return;
  }

  if (typeof newNode.type === "function") {
    return;
  }

  if (typeof newNode.type === "string") {
    if (newNode.type === "head") return

    if (newNode.type === "html") {
      const children = Array.isArray(newNode.props.children)
        ? newNode.props.children : newNode.props.children != null ? [newNode.props.children] : []
      const oldChildren = Array.isArray(oldNode.props.children)
        ? oldNode.props.children : oldNode.props.children != null ? [oldNode.props.children] : []
      for (let i = 0; i < children.length; i++) {
        if (children[i] && typeof children[i] === "object" && children[i].type === "body") {
          patch(parent, children[i], oldChildren[i], index)
          return
        }
      }
      return
    }

    if (newNode.type === "body") {
      const newArr = Array.isArray(newNode.props.children)
        ? newNode.props.children : newNode.props.children != null ? [newNode.props.children] : []
      const oldArr = Array.isArray(oldNode.props.children)
        ? oldNode.props.children : oldNode.props.children != null ? [oldNode.props.children] : []
      const max = Math.max(newArr.length, oldArr.length)
      let di = 0
      for (let i = 0; i < max; i++) {
        patch(parent, newArr[i], oldArr[i], di)
        if (parent.childNodes[di]?.nodeType === 8) {
          di = skipCSRMarkers(parent as HTMLElement, di)
        } else {
          di++
        }
      }
      return
    }
  }

  if (domChild instanceof HTMLElement) {
    applyProps(domChild, newNode.props, oldNode.props);
    reconcileChildren(domChild, newNode.props.children, oldNode.props.children);
  }
}

function reconcileChildren(parent: HTMLElement, newChildren: any, oldChildren: any): void {
  const newArr = Array.isArray(newChildren) ? newChildren : newChildren != null ? [newChildren] : [];
  const oldArr = Array.isArray(oldChildren) ? oldChildren : oldChildren != null ? [oldChildren] : [];
  const max = Math.max(newArr.length, oldArr.length);
  let di = 0

  for (let i = 0; i < max; i++) {
    patch(parent, newArr[i], oldArr[i], di)
    if (parent.childNodes[di]?.nodeType === 8) {
      di = skipCSRMarkers(parent, di)
    } else {
      di++
    }
  }
}
