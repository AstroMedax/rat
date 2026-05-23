// ============================================================
// RAT FRAMEWORK - Server (Bun)
// Handles SSR, API routes, static files
// Uses .rat/ build output (router.js, index.html, page/)
// ============================================================

import type { RatConfig, RatRoute, RatHandler, SSRContext, PageModule, PageMetadata, IconsConfig, RatApi } from "../../../typescript/types";
import { renderToString, clearCSRResults } from "../../../client/vdom";
import { resolve, join, extname, relative, sep } from "path";
import { existsSync, readdirSync, statSync, readFileSync } from "fs";

// ============================================================
// Router
// ============================================================

class Router {
  private routes: RatRoute[] = [];

  add(method: string, pattern: string, handler: RatHandler): void {
    this.routes.push({
      method: method.toUpperCase(),
      pattern: new URLPattern({ pathname: pattern }),
      handler,
    });
  }

  match(method: string, url: URL): { handler: RatHandler; params: Record<string, string> } | null {
    for (const route of this.routes) {
      if (route.method !== method.toUpperCase() && route.method !== "*") continue;
      const result = route.pattern.exec(url);
      if (result) {
        const params = result.pathname.groups as Record<string, string>;
        return { handler: route.handler, params };
      }
    }
    return null;
  }
}

// ============================================================
// MIME Types
// ============================================================

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js":   "application/javascript",
  ".css":  "text/css",
  ".json": "application/json",
  ".png":  "image/png",
  ".jpg":  "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif":  "image/gif",
  ".svg":  "image/svg+xml",
  ".ico":  "image/x-icon",
  ".woff": "font/woff",
  ".woff2":"font/woff2",
  ".ttf":  "font/ttf",
};

// ============================================================
// Route entry from router.js
// ============================================================

interface RouteEntry {
  path: string
  page: string
  type: "ssr-static" | "ssr-island" | "csr"
  file_client?: { js: string }
  metadata: PageMetadata
  companionScripts?: string[]
  serverFile?: string
  styles?: string[]
}

// ============================================================
// Security Headers
// ============================================================

function buildSecurityHeaders(dev: boolean, port: number, icons?: IconsConfig): Record<string, string> {
  let connectSrc = icons?.fallback === false ? "connect-src 'self'" : "connect-src 'self' https://api.iconify.design"
  if (dev) {
    connectSrc += ` ws://localhost:${port} ws://127.0.0.1:${port}`
  }
  return {
    "Content-Security-Policy": [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data:",
      "font-src 'self'",
      connectSrc,
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; "),
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
  }
}

// ============================================================
// Main Server Class
// ============================================================

export class RatServer {
  private config: Required<RatConfig>;
  private router = new Router();
  private publicDir: string;
  private apiDir: string;
  private outDir: string;
  private htmlTemplate: string = "";
  private securityHeaders: Record<string, string>;
  private hmrClients = new Set<any>();
  private bunServer: any;

  constructor(config: RatConfig = {}) {
    this.config = {
      port: config.port ?? 3000,
      host: config.host ?? "localhost",
      pagesDir: config.pagesDir ?? "app/pages",
      publicDir: config.publicDir ?? "public",
      apiDir: config.apiDir ?? "app/api",
      buildDir: config.buildDir ?? ".rat",
      dev: config.dev ?? (process.env.NODE_ENV !== "production"),
      hmrPort: config.hmrPort ?? 0,
      transformCSS: config.transformCSS,
      icons: config.icons,
    } as Required<RatConfig>;

    this.publicDir = resolve(process.cwd(), this.config.publicDir);
    this.apiDir = resolve(process.cwd(), this.config.apiDir);
    this.outDir = resolve(process.cwd(), this.config.buildDir);
    this.securityHeaders = buildSecurityHeaders(this.config.dev, this.config.port, this.config.icons);

    // Load HTML template from build output
    const templatePath = join(this.outDir, "index.html")
    if (existsSync(templatePath)) {
      this.htmlTemplate = readFileSync(templatePath, "utf-8")
      }
  }

  async start(): Promise<void> {
    await this.registerAPIRoutes();
    await this.registerPageRoutes();
    this.startBunServer();
  }

  getHmrBroadcast(): (msg: string) => void {
    return (msg: string) => {
      for (const ws of this.hmrClients) {
        try { ws.send(msg) } catch { this.hmrClients.delete(ws) }
      }
    }
  }

  // ── API Routes ────────────────────────────────────────────

  private discoverBundledAPIRoutes(): Array<{ filePath: string; pattern: string }> {
    const apiBuildDir = join(this.outDir, "server/api")
    if (!existsSync(apiBuildDir)) return []
    const routes: Array<{ filePath: string; pattern: string }> = []
    const entries = readdirSync(apiBuildDir)
    for (const entry of entries) {
      if (!entry.endsWith(".server.js")) continue
      const name = entry.replace(/\.server\.js$/, "")
      let pattern: string
      if (name === "index") {
        pattern = "/api"
      } else {
        pattern = `/api/${name}`
      }
      routes.push({ filePath: join(apiBuildDir, entry), pattern })
    }
    return routes
  }

  private async registerAPIRoutes(): Promise<void> {
    // Use bundled API routes from .rat/server/api/ if available (standalone),
    // otherwise fall back to source API directory (dev mode)
    const bundled = this.discoverBundledAPIRoutes()
    const apiRoutes = bundled.length > 0 ? bundled : discoverAPIRoutes(this.apiDir);

      for (const { filePath, pattern } of apiRoutes) {
      try {
        const module = await import(filePath);
        const methods = ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"];

        const wrap = (handler: any, method: string) => async (req: any) => {
          try {
            // Auto CSRF validation for mutating methods
            if (["POST", "PUT", "PATCH", "DELETE"].includes(method) && pattern !== "/api/csrf-token") {
              const rawBody = await req.text()
              let parsedBody: any = {}
              try { parsedBody = JSON.parse(rawBody) } catch {}

              const csrfCookie = parseCookie(req.headers.get("cookie") || "")
              const csrfToken = parsedBody["csrf-token"] || req.headers.get("x-csrf-token")

              if (!csrfCookie["csrf-token"] || csrfToken !== csrfCookie["csrf-token"]) {
                return new Response(JSON.stringify({ error: "Invalid CSRF token" }), {
                  status: 403,
                  headers: { "Content-Type": "application/json" },
                })
              }

              // Cache body so handler can still read it
              req.body = () => Promise.resolve(rawBody)
              req.text = () => Promise.resolve(rawBody)
              req.json = () => Promise.resolve(parsedBody)
            }

            const apiReq: RatApi = {
              ...req,
              res: (status: number) => ({
                json: (data: any) => new Response(JSON.stringify(data), {
                  status,
                  headers: { "Content-Type": "application/json" },
                }),
                text: (data: string) => new Response(data, {
                  status,
                  headers: { "Content-Type": "text/plain" },
                }),
              }),
            }
            const result = await handler(apiReq);
            if (result instanceof Response) return result;
            return new Response(JSON.stringify(result), {
              headers: { "Content-Type": "application/json" },
            });
          } catch (err) {
            console.error(`[Rat] API error at ${pattern}:`, err);
            return new Response(JSON.stringify({ error: "Internal Server Error" }), {
              status: 500,
              headers: { "Content-Type": "application/json" },
            });
          }
        };

        for (const method of methods) {
          if (typeof module[method] === "function" || typeof module.default === "function") {
            const handler = module[method] ?? module.default;
            this.router.add(method, pattern, wrap(handler, method));
          }
        }

        if (!apiRoutes.some(r => r.pattern === pattern && r.filePath !== filePath)) {
          if (typeof module.default === "function") {
            this.router.add("*", pattern, wrap(module.default, "*"));
          }
        }
      } catch (err) {
        console.error(`[Rat] Failed to load API route ${filePath}:`, err);
      }
    }
  }

  // ── Page Routes (from router.js) ─────────────────────────

  private async registerPageRoutes(): Promise<void> {
    const routerPath = join(this.outDir, "router.js")
    if (!existsSync(routerPath)) {
      console.warn("[Rat] No router.js found. Run build first.")
      return
    }

    let routeEntries: RouteEntry[]
    try {
      const mod = await import(routerPath)
      routeEntries = mod.routes ?? []
    } catch {
      console.warn("[Rat] Failed to load router.js")
      return
    }

    for (const entry of routeEntries) {
      this.router.add("GET", entry.path, async (req) => {
        return this.handlePage(entry, req)
      })
    }
  }

  private async handlePage(entry: RouteEntry, req: any): Promise<Response> {
    if (entry.type === "csr") {
      return this.serveCSRPage(entry)
    }
    if (entry.type === "ssr-static") {
      return this.serveStaticPage(entry)
    }
    return this.serveIslandPage(entry, req)
  }

  // ── SSR (Static): run side effects, serve pre-rendered HTML ──

  private async serveStaticPage(entry: RouteEntry): Promise<Response> {
    const modPath = join(this.outDir, "page/server/javascript", `${entry.page}.js`)
    const htmlPath = join(this.outDir, "page/server/html", `${entry.page}.ui.html`)

    // Run side-effect code
    if (existsSync(modPath)) {
      try {
        const mod = await import(modPath)
        if (typeof mod.runSideEffects === "function") {
          mod.runSideEffects()
        }
      } catch (err) {
        console.error(`[Rat] Side-effect error for ${entry.page}:`, err)
      }
    }

    // Serve pre-rendered HTML
    if (existsSync(htmlPath)) {
      return this.csrfify(readFileSync(htmlPath, "utf-8"))
    }

    return this.csrfify("<h1>500 — Static page not built</h1>", 500)
  }

  // ── SSR (Island): full SSR per-request (getServerProps → render) ──

  private async serveIslandPage(entry: RouteEntry, req?: any): Promise<Response> {
    // Import the bundled server module (companion code replaced with stubs at build time)
    const modPath = join(this.outDir, "page/server/javascript", `${entry.page}.js`)

    if (existsSync(modPath)) {
      try {
        const mod: PageModule = await import(modPath)
        const Component = mod.default
        const ctx: SSRContext = {
          url: req?.url?.href ?? `/${entry.page}`,
          params: req?.params ?? {},
          query: req?.url ? Object.fromEntries(new URL(req.url.href).searchParams) : {},
          headers: req?.headers ?? {},
        }
        let serverProps: Record<string, any> = {}
        if (typeof mod.getServerProps === "function") {
          serverProps = await mod.getServerProps(ctx)
        }
        clearCSRResults()
        const vnode = Component({ ...serverProps, path: entry.path })
        const html = renderToString(vnode as any)
        const filled = this.isFullHtml(html)
          ? this.injectHtml(html, {
              serverProps,
              pagePath: entry.path,
              moduleUrl: `.rat/page/client/${entry.page}.js`,
              companionScripts: entry.companionScripts,
              styles: entry.styles,
            })
          : this.fillTemplate({
              html,
              serverProps,
              metadata: entry.metadata,
              pagePath: entry.path,
              moduleUrl: `.rat/page/client/${entry.page}.js`,
              companionScripts: entry.companionScripts,
              styles: entry.styles,
            })
        return this.csrfify(filled)
      } catch (err) {
        console.error(`[Rat] Island SSR error for ${entry.page}:`, err)
      }
    }

    return this.csrfify("<h1>500 — Island page not built</h1>", 500)
  }

  // ── CSR: serve pre-rendered .ui.html (fast first-paint) ─────

  private async serveCSRPage(entry: RouteEntry): Promise<Response> {
    const htmlPath = join(this.outDir, "page/server/html", `${entry.page}.ui.html`)
    if (existsSync(htmlPath)) {
      return this.csrfify(readFileSync(htmlPath, "utf-8"))
    }

    // Fallback: fill template with empty html
    const moduleUrl = entry.file_client?.js ?? `.rat/page/client/${entry.page}.js`
    const html = this.fillTemplate({
      html: "",
      serverProps: {},
      metadata: entry.metadata,
      pagePath: entry.path,
      moduleUrl,
      companionScripts: entry.companionScripts,
    })
    return this.csrfify(html)
  }

  // ── HTML Template ──────────────────────────────────────────

  private fillTemplate(opts: {
    html: string
    serverProps: Record<string, any>
    metadata: PageMetadata
    pagePath: string
    moduleUrl: string
    companionScripts?: string[]
    styles?: string[]
  }): string {
    const { html, serverProps, metadata, pagePath, moduleUrl, companionScripts, styles } = opts
    const metaHtml = this.buildMetaTags(metadata)
    const companionTags = companionScripts && companionScripts.length > 0
      ? companionScripts.map((s: string) => `    <script type="module" src="${s}"></script>`).join("\n")
      : ""
    const styleTags = styles && styles.length > 0
      ? styles.map((s: string) => `    <link rel="stylesheet" href="/${s}">`).join("\n")
      : ""
    const escTitle = (metadata.title ?? "Rat App").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    const result = this.htmlTemplate
      .replace("__TITLE__", () => escTitle)
      .replace("__META__", () => metaHtml)
      .replace("__STYLES__", () => styleTags)
      .replace("__SERVER_PROPS__", () => JSON.stringify(serverProps))
      .replace("__PAGE__", () => pagePath)
      .replace("__MODULE__", () => moduleUrl)
      .replace("__HTML__", () => html)
      .replace("__COMPANION_SCRIPTS__", () => companionTags)
    return result
  }

  private injectHtml(html: string, opts: {
    serverProps: Record<string, any>
    pagePath: string
    moduleUrl: string
    companionScripts?: string[]
    styles?: string[]
  }): string {
    const { serverProps, pagePath, moduleUrl, companionScripts, styles } = opts
    const styleTags = styles && styles.length > 0
      ? styles.map((s: string) => `    <link rel="stylesheet" href="/${s}">`).join("\n")
      : ""
    const companionTags = companionScripts && companionScripts.length > 0
      ? companionScripts.map((s: string) => `    <script type="module" src="${s}"></script>`).join("\n")
      : ""

    let result = html
    if (!result.trim().startsWith("<!DOCTYPE")) result = "<!DOCTYPE html>\n" + result

    // Wrap body content in #rat-root for SPA navigation
    result = result.replace("<body>", "<body>\n<div id=\"rat-root\">")
    result = result.replace("<body ", (m: string) => m + ">\n<div id=\"rat-root\">")

    if (styleTags) result = result.replace("</head>", styleTags + "\n  </head>")

    const serverPropsScript = serverProps ? `    <script>window.__RAT_SERVER_PROPS__ = ${JSON.stringify(serverProps)};</script>` : ""
    const pageScript = `    <script>window.__RAT_PAGE__ = "${pagePath}";</script>`
    const moduleScript = `    <script>window.__RAT_MODULE__ = "${moduleUrl}";</script>`
    const importMap = `    <script type="importmap">
{
  "imports": {
    "rat": "/__rat__/client.js",
    "rat/jsx-runtime": "/__rat__/client.js",
    "rat/jsx-dev-runtime": "/__rat__/client.js"
  }
}
    </script>`

    const headExtra = [importMap, serverPropsScript, pageScript, moduleScript].filter(Boolean).join("\n")
    if (headExtra) result = result.replace("</head>", headExtra + "\n  </head>")

    const clientRuntime = `    <script type="module" src="/__rat__/client.js"></script>`
    const moduleLoader = `    <script>if(window.__RAT_MODULE__){import('/'+window.__RAT_MODULE__)}</script>`
    const bodyExtra = [`    </div>`, clientRuntime, moduleLoader, companionTags].filter(Boolean).join("\n")
    if (bodyExtra) result = result.replace("</body>", bodyExtra + "\n  </body>")

    return result
  }

  private isFullHtml(html: string): boolean {
    const t = html.trim()
    return t.startsWith("<!DOCTYPE") || t.startsWith("<html")
  }

  private buildMetaTags(metadata: PageMetadata): string {
    const tags: string[] = []
    const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
    if (metadata.description) {
      tags.push(`<meta name="description" content="${esc(metadata.description)}">`)
    }
    for (const [k, v] of Object.entries(metadata)) {
      if (!["title", "description", "charset", "viewport"].includes(k) && v !== undefined) {
        tags.push(`<meta name="${esc(k)}" content="${esc(v)}">`)
      }
    }
    return tags.join("\n    ")
  }

  // ── CSRF injection ──────────────────────────────────────────

  private csrfify(html: string, status: number = 200): Response {
    const token = crypto.randomUUID()
    const withToken = html.includes("__RAT_CSRF_TOKEN__")
      ? html
      : html.replace("</head>", `<script>window.__RAT_CSRF_TOKEN__="${token}"</script></head>`)
    return new Response(withToken, {
      status,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Set-Cookie": `csrf-token=${token}; Path=/; HttpOnly; SameSite=Strict`,
        ...this.securityHeaders,
      },
    })
  }

  // ── Bun HTTP Server ────────────────────────────────────────

  stop(): void {
    if (this.bunServer) {
      try { this.bunServer.stop() } catch {}
    }
    this.hmrClients.clear()
  }

  private startBunServer(): void {
    const self = this;

    this.bunServer = Bun.serve({
      port: this.config.port,
      hostname: this.config.host,

      async fetch(request: Request, server: any) {
        const url = new URL(request.url);

        // ── HMR WebSocket (dev only) ────────────────────────
        if (url.pathname === "/__hmr") {
          const origin = request.headers.get('Origin')
          if (origin && !origin.startsWith('http://localhost') && !origin.startsWith('https://localhost')) {
            return new Response('Forbidden', { status: 403 })
          }
          const upgraded = server.upgrade(request)
          if (!upgraded) return new Response("Upgrade failed", { status: 426 })
          return
        }

        // ── Static files (/public) ──────────────────────────
        if (!url.pathname.startsWith("/api") && !url.pathname.startsWith("/__rat__")) {
          const safeReqPath = url.pathname.replace(/\.\./g, '').replace(/\\/g, '/')
          const staticPath = resolve(join(self.publicDir, '.' + safeReqPath))
          const publicRoot = resolve(self.publicDir)
          if (staticPath.startsWith(publicRoot + sep) && existsSync(staticPath) && statSync(staticPath).isFile()) {
            const file = Bun.file(staticPath);
            const mime = MIME_TYPES[extname(staticPath)] ?? "application/octet-stream";
            return new Response(file, {
              headers: { "Content-Type": mime },
            });
          }
        }

        // ── Built-in client runtime (/__rat__/client.js) ──
        if (url.pathname === "/__rat__/client.js") {
          return self.serveClientRuntime();
        }

        // ── Route definitions for SPA navigation ──
        if (url.pathname === "/__rat__/router.js") {
          return await self.serveRouterDefinition();
        }

        // ── Matched routes ──────────────────────────────────
        const match = self.router.match(request.method, url);
        if (match) {
          const C = { cy: "\x1b[36m", gn: "\x1b[32m", gr: "\x1b[90m", re: "\x1b[0m" }
          console.log(`  ${C.cy}${request.method.padEnd(6)}${C.re}${C.gr}"${url.pathname}"${C.re}`)
          const ratReq = self.buildRequest(request, url, match.params);
          return match.handler(ratReq);
        }

        // ── Serve files from .rat/ (use outDir) ──
        if (url.pathname.startsWith('/.rat/')) {
          const blocked = [
            'page/server/javascript/',
            'server/api/',
            '.boot/',
          ]
          const safeRel = url.pathname.slice('/.rat/'.length).replace(/\.\./g, '').replace(/\\/g, '/')
          if (blocked.some(p => safeRel.startsWith(p))) {
            return new Response('Forbidden', { status: 403 })
          }
          const filePath = resolve(join(self.outDir, safeRel))
          if (existsSync(filePath) && statSync(filePath).isFile()) {
            const ext = extname(filePath)
            const mime = MIME_TYPES[ext] ?? 'application/javascript'
            return new Response(Bun.file(filePath), {
              headers: { 'Content-Type': mime },
            })
          }
        }

        // ── 404 ─────────────────────────────────────────────
        const safePath = url.pathname.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
        return self.csrfify(
          `<html><head></head><body><h1>404 — Page Not Found</h1><p>${safePath}</p></body></html>`,
          404
        );
      },

      websocket: {
        open(ws) {
          self.hmrClients.add(ws)
        },
        close(ws) {
          self.hmrClients.delete(ws)
        },
        message() {},
      },
    });

    const C = { gr: "\x1b[90m", re: "\x1b[0m" }
    console.log(`  ${C.gr}Server:  http://${this.config.host}:${this.config.port}${C.re}`);
  }

  private buildRequest(raw: Request, url: URL, params: Record<string, string>): any {
    return {
      raw,
      url,
      params,
      query: Object.fromEntries(url.searchParams),
      headers: raw.headers,
      method: raw.method,
      body: () => raw.text(),
      json: <T = any>() => raw.json() as Promise<T>,
      text: () => raw.text(),
    };
  }

  private serveClientRuntime(): Response {
    const clientPath = join(this.outDir, 'client.js')
    if (existsSync(clientPath)) {
      return new Response(Bun.file(clientPath), {
        headers: { 'Content-Type': 'application/javascript' },
      })
    }
    return new Response('', { status: 404 })
  }

  private async serveRouterDefinition(): Promise<Response> {
    const routerPath = join(this.outDir, 'router.js')
    if (existsSync(routerPath)) {
      const content = Bun.file(routerPath)
      const text = await content.text()
      const sanitized = text.replace(/,\s*"serverFile"\s*:\s*"[^"]*"/g, '')
      return new Response(sanitized, {
        headers: { 'Content-Type': 'application/javascript' },
      })
    }
    return new Response('export const routes = [];', {
      headers: { 'Content-Type': 'application/javascript' },
    })
  }
}

// ============================================================
// API Route Discovery (imports from source)
// ============================================================

function discoverAPIRoutes(apiDir: string): Array<{ filePath: string; pattern: string }> {
  const routes: Array<{ filePath: string; pattern: string }> = [];

  function walk(dir: string, prefix: string = ""): void {
    if (!existsSync(dir)) return;
    const entries = readdirSync(dir);

    for (const entry of entries) {
      const fullPath = join(dir, entry);
      const stat = statSync(fullPath);

      if (stat.isDirectory()) {
        walk(fullPath, `${prefix}/${entry}`);
      } else if (entry.match(/\.(ts|js)$/)) {
        const name = entry.replace(/\.(ts|js)$/, "");
        let pattern: string;

        if (name === "index") {
          pattern = `/api${prefix || ""}`;
        } else if (name.startsWith("[") && name.endsWith("]")) {
          const param = name.slice(1, -1);
          pattern = `/api${prefix}/:${param}`;
        } else {
          pattern = `/api${prefix}/${name}`;
        }

        routes.push({ filePath: fullPath, pattern });
      }
    }
  }

  walk(apiDir);
  return routes;
}

// ============================================================
// Cookie parser
// ============================================================

function parseCookie(s: string): Record<string, string> {
  const obj: Record<string, string> = {}
  s.split(";").forEach(pair => {
    const [k, ...v] = pair.trim().split("=")
    if (k) obj[k] = v.join("=")
  })
  return obj
}

// ============================================================
// createServer factory
// ============================================================

export function createServer(config?: RatConfig): RatServer {
  return new RatServer(config);
}
