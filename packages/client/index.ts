// ============================================================
// RAT FRAMEWORK - Client Runtime
// Hydration + CSR component mounting + SPA navigation
// ============================================================

export { useState, useEffect, renderComponent, hydrateComponent, hydrateComponentMarkers } from "./reactivity";
export { useForm } from "./form";
export { h, Fragment } from "./vdom";
export { jsx, jsxs, jsxDEV } from "./jsx-runtime";
export type { VNode, ComponentFn, Props } from "../typescript/types";

import { renderComponent } from "./reactivity";
import type { ComponentFn, Props } from "../typescript/types";

// ============================================================
// Route entry matching build output
// ============================================================

interface RouteEntry {
  path: string
  page: string
  type: "ssr-static" | "ssr-island" | "csr"
  file_client?: { js: string }
  metadata: { title?: string; description?: string; [key: string]: string | undefined }
  companionScripts?: string[]
  styles?: string[]
}

// ============================================================
// Router (Client-side SPA)
// ============================================================

class ClientRouter {
  private routeEntries: RouteEntry[] = []
  private currentNav: string | null = null

  async init(): Promise<void> {
    try {
      const res = await fetch("/__rat__/router.js")
      const text = await res.text()
      const json = text.replace(/^export const routes = /, '').replace(/;$/, '')
      this.routeEntries = JSON.parse(json)
    } catch {
      this.routeEntries = []
    }
    this.listen()
  }

  isNavigating(): boolean {
    return this.currentNav !== null
  }

  navigate(path: string, force: boolean = false): void {
    const url = new URL(path, location.origin)
    const resolvedPath = url.pathname
    if (!force && resolvedPath === location.pathname) return
    if (resolvedPath === this.currentNav) return
    this.currentNav = resolvedPath
    history.pushState(null, "", resolvedPath)
    this.handleNavigation(resolvedPath).finally(() => {
      if (this.currentNav === resolvedPath) this.currentNav = null
    })
  }

  private async handleNavigation(path: string): Promise<void> {
    const url = new URL(path, location.origin)
    const resolvedPath = url.pathname

    // Reset globals yang mungkin stale dari page sebelumnya
    const w = window as any
    w.__RAT_MODULE__ = ''
    w.__RAT_PAGE__ = ''
    w.__RAT_SERVER_PROPS__ = {}
    w.__RAT_CSRF_TOKEN__ = ''

    try {
      const res = await fetch(resolvedPath)
      const html = await res.text()
      const parser = new DOMParser()
      const doc = parser.parseFromString(html, "text/html")

      // Swap title
      const newTitle = doc.querySelector("title")?.textContent
      if (newTitle) document.title = newTitle

      // Preload CSS before swapping to avoid FOUC
      const newCssHrefs = Array.from(doc.querySelectorAll('link[rel="stylesheet"]'))
        .map(l => l.getAttribute("href"))
        .filter(Boolean) as string[]
      await Promise.all(newCssHrefs.map(href => {
        if (document.querySelector(`link[href="${href}"]`)) return Promise.resolve()
        return new Promise<void>(resolve => {
          const link = document.createElement("link")
          link.rel = "preload"
          link.as = "style"
          link.href = href
          link.onload = () => { link.rel = "stylesheet"; resolve() }
          link.onerror = () => resolve()
          document.head.appendChild(link)
        })
      }))
      // Remove old page CSS that's no longer needed
      document.head.querySelectorAll('link[rel="stylesheet"][href*="/.rat/"]').forEach(l => {
        if (!newCssHrefs.includes(l.getAttribute("href") || "")) l.remove()
      })

      // Swap #rat-root content
      const newRoot = doc.getElementById("rat-root")
      const currentRoot = document.getElementById("rat-root")
      if (newRoot && currentRoot) {
        currentRoot.innerHTML = newRoot.innerHTML
      }

      // Update window.__RAT_* globals
      const scripts = doc.querySelectorAll("script")
      scripts.forEach(s => {
        const text = s.textContent || ""
        const moduleMatch = text.match(/window\.__RAT_MODULE__\s*=\s*"([^"]+)"/)
        if (moduleMatch) w.__RAT_MODULE__ = moduleMatch[1]

        const pageMatch = text.match(/window\.__RAT_PAGE__\s*=\s*"([^"]+)"/)
        if (pageMatch) w.__RAT_PAGE__ = pageMatch[1]

        const propsMatch = text.match(/window\.__RAT_SERVER_PROPS__\s*=\s*([^;]+)/)
        if (propsMatch) {
          try { w.__RAT_SERVER_PROPS__ = JSON.parse(propsMatch[1]) } catch {}
        }

        const csrfMatch = text.match(/window\.__RAT_CSRF_TOKEN__\s*=\s*"([^"]+)"/)
        if (csrfMatch) w.__RAT_CSRF_TOKEN__ = csrfMatch[1]
      })

      // Re-execute non-global scripts
      doc.querySelectorAll('script').forEach(s => {
        const script = s as HTMLScriptElement
        const type = script.getAttribute("type")
        const src = script.getAttribute("src")

        // Skip import map if already defined (can only be set once per document)
        if (type === "importmap" && document.querySelector('script[type="importmap"]')) return
        // Skip HMR script (already connected)
        if (!src && (script.textContent || "").includes("WebSocket") && (script.textContent || "").includes("/__hmr")) return
        // Skip fetch override for icon blocker (already applied once)
        if (!src && (script.textContent || "").includes("//__RAT_ICON__")) return

        if (src) {
          // External script — skip if already loaded
          if (document.querySelector(`script[src="${src}"]`)) return
        } else {
          // Inline script — skip if it only sets globals (already handled above)
          const text = script.textContent || ''
          if (text.match(/window\.__RAT_(MODULE|PAGE|SERVER_PROPS|CSRF_TOKEN)__\s*=/)) return
        }
        const newScript = document.createElement("script")
        newScript.type = script.type || "module"
        if (src) newScript.src = src
        else newScript.textContent = script.textContent || ''
        document.body.appendChild(newScript)
      })

      // Hapus flag hydrated biar hydration bisa jalan di re-visit
      const root = document.getElementById("rat-root")
      if (root) root.removeAttribute("data-rat-hydrated")

      // Hydrate CSR page via __RAT_MODULE__ (bukan entry.type — URLPattern unreliable)
      const moduleUrl = w.__RAT_MODULE__
      if (moduleUrl) {
        try {
          const pageMod = await import("/" + moduleUrl)
          const clientMod = await import("/__rat__/client.js") as any
          if (root && pageMod.default) {
            const serverProps = w.__RAT_SERVER_PROPS__ || {}
            // hydrateComponent cek flag data-rat-hydrated internal
            // Kalo boot code udah set flag (first SPA visit) → skip
            // Kalo gak ada flag (re-visit, module cached) → hydrasi
            clientMod.hydrateComponent(pageMod.default, serverProps, root)
          }
        } catch {}
      }
    } catch {
      location.href = resolvedPath
    }
  }

  private listen(): void {
    window.addEventListener("popstate", () => {
      this.handleNavigation(location.pathname)
    })

    document.addEventListener("click", (e) => {
      const target = (e.target as Element).closest("a")
      if (!target) return
      const href = target.getAttribute("href")
      if (!href || href.startsWith("http") || href.startsWith("//") || href.startsWith("#")) return
      if (target.getAttribute("target") === "_blank") return
      e.preventDefault()
      this.navigate(href)
    })
  }
}

export const router = new ClientRouter()

// ============================================================
// Link component (client-side navigation)
// ============================================================

import { h } from "./vdom";

export function Link({ href, children, className, load }: {
  href: string;
  children: any;
  className?: string;
  load?: boolean;
}) {
  return h("a", {
    href,
    className,
    onClick: (e: MouseEvent) => {
      e.preventDefault();
      router.navigate(href, !!load);
    }
  }, children);
}

// ============================================================
// Mount helper
// ============================================================

export function mountApp(component: ComponentFn, props: Props, container: HTMLElement): void {
  renderComponent(component, props, container);
}

if (typeof window !== "undefined") {
  (window as any).__ratMount = mountApp;
  router.init()
}
