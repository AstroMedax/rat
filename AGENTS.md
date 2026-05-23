# Rat Framework — Agent Guide

## Runtime & Package Manager
- **Bun only.** Never use npm, pnpm, or yarn. All commands use `bun` (install, dev, build, test).
- No lockfile committed. `bun install` generates `bun.lockb`.
- `install.sh` is Linux/macOS-only (bash + curl). Won't work on Windows.

## Dev Commands
| Command | What it does |
|---------|-------------|
| `bun run dev` | Dev: `bun run packages/rat/src/cli.ts dev` (config via `rat.config.ts`) |
| `bun run build` | Production build via toxiopack → `.rat/` |
| `bun run start` | Production server serving from `.rat/` |

No linter, formatter, or typecheck script configured.

## Architecture

### Monorepo
- Root `package.json` workspaces: `["packages/*"]`.
- `packages/rat/src/` → framework core. `app/` → user pages. `api/` → API routes.

### Dev Path
- **`packages/rat/src/cli.ts dev` (only path):** Reads `rat.config.ts` for config, runs toxiopack (builds to `.rat/`, file watcher with 150ms debounce, partial rebuild via mtime cache, WebSocket HMR on port+1), then starts server serving from `.rat/` output.

### Framework Entrypoints (`packages/rat/package.json` exports)
```
. → src/index.ts          (browser-safe: h, renderToString, useState, useEffect, router, Link, mountApp, jsx, jsxs, jsxDEV, Fragment)
./server → src/server/index.ts
./client → src/client/index.ts  (useState, useEffect, renderComponent, hydrateComponent, h, jsx, jsxs, jsxDEV, router, Link, mountApp)
./build → src/build/index.ts
./jsx-runtime → src/jsx-runtime.ts  (jsx, jsxs, jsxDEV = h)

CLI: packages/rat/src/cli.ts (bin: "rat", accessed via package.json scripts)
```

JSX is configured via `tsconfig.json`: `"jsx": "react-jsx", "jsxImportSource": "rat"`.

### Rendering Modes
- **SSR-static (default):** No `getServerProps`, no async. Component pre-rendered to HTML at build time. Side-effect code extracted by AST analyzer (`analyze.ts`), runs per-request.
- **SSR-island:** Export `getServerProps(ctx)`. Component rendered at request time. Props embedded in `window.__RAT_SERVER_PROPS__`.
- **CSR:** Export `const csr = true`. At build time, component pre-rendered to `.ui.html` for instant first-paint. Client runtime then **hydrates** the existing DOM via `hydrateComponent` — walks VNode tree + DOM tree in parallel, attaches event listeners with `applyProps`. No DOM creation, no clearing. First-paint ~0ms. State updates use `patch()` reconciler normally.
### Layout System

- `layout.tsx` in any pages subdirectory acts as a layout wrapper.
- Nested: walk up from page dir to `pagesDir`, wrap in order outermost→innermost.
- Layout receives `LayoutProps` (import from `rat`): `{ children, metadata?: PageMetadata, params?: Record<string,string>, path?: string }`.
- **Root layout is the HTML shell.** It renders `<html>`, `<head>`, `<body>` — framework auto-detects and injects scripts (CSS link, iconify, client runtime, import map) via string replacement on `</head>` / `</body>`.
- `<!DOCTYPE html>` is prepended automatically if missing.
- `<head>` is fully customizable by the root layout (title, meta tags, etc.).
- `build.ts`: `findLayouts()`, `generateLayoutWrapper()`, `injectFrameworkIntoHtml()`, `isFullHtmlDoc()`.
- Server (`server/index.ts`): `injectHtml()` mirrors build-time injection for SSR-island at request time.
- `vdom.ts` `HTML_ATTR_MAP` includes `charSet: "charset"`.

### SSR Pages

### CSR Hydration Architecture
- `build.ts:buildCSRBundle` generates boot code that calls `mod.hydrateComponent(pageDefault, serverProps, root)`.
- `/__rat__/client.js` exports `hydrateComponent` (creates `ComponentInstance`, calls `inst.hydrate`).
- `vdom.ts:hydrateDOM(node, el, index)` — recursive walk of existing DOM child nodes + VNode tree, calls `applyProps` on matching elements to attach event listeners. Text nodes verified for correctness.
- Import map in HTML maps `"rat"` → `/__rat__/client.js`, so `useState`/`useEffect`/`renderComponent` all come from the same module (shared `currentContext`).
- CSR bundles externalize `"rat"`, `"rat/jsx-runtime"`, `"rat/jsx-dev-runtime"` — browser resolves via import map.

## Critical Gotchas

### `useState` uses getter functions
```ts
const [count, setCount] = useState(0)
count()     // ← MUST call as function, NOT `count`
setCount(n)
```
This affects dependency arrays in `useEffect` — must use `count()`, not `count`.

### File Discovery & Routing
- Files starting with `_` are ignored.
- Folder-based `page.tsx` required: `about/page.tsx` → `/about`. Flat files (`about.ts`) are NOT routes.
- `app/app.tsx` → route `/` (home page, special exception).
- `[param]/page.tsx` → `/:param` dynamic routes.
- API routes: named exports `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `OPTIONS` map to HTTP methods. Export `default` as catch-all.

### Code style conventions
- No semicolons. Single quotes. Header banner `// ===...===` at top of every file.
- `any` used freely (no strict typing in VNode/DOM ops).
- CSS is inline via template strings in `<style>` tags.
- JSX requires `.tsx` extension. `.ts` files must use `h()` directly.

### Config via `rat.config.ts`
- `packages/rat/src/cli.ts` reads config from `rat.config.ts` at root.
- Only `port` and `host` are required; others default to `"app"`, `"api"`, `"public"`, `".rat"`.

### Build specifics (via Toxiopack)
- All build and dev code lives in `packages/rat/src/Toxiopack/`.
- Wraps `Bun.build()` — target `"browser"`, format `"esm"`, minify default `true` (`dev` mode disables via toxiopack).
- Output: `.rat/` directory. Client runtime is bundled to `.rat/client.js` (not inline).
- Dev mode: HMR WebSocket server runs on main port + 1 (e.g., port 3001 for server port 3000). HMR client script auto-injected into `.rat/index.html`.

### Bun `path.join` on Windows
- Bun's `path.join('C:\\cwd', 'F:\\abs\\path')` CONCATENATES instead of returning `'F:\\abs\\path'` when both are absolute paths on different drives. This differs from Node.js behavior.

### CSR Companion components must use source transform
- `import X from "./_comp"` in a page causes companion code to be inlined into the server bundle.
- `buildIslandPage` calls `createServerStubEntry()` which rewrites the page source at build time: replaces `import X from "./_likes"` → `import X from "./_stub_likes"` (a stub that returns `null` with `csr = true`).
- The server bundle is built from the STUB source, so real companion code stays out.
- At request time, `serveIslandPage` imports the BUNDLED version (`.rat/page/server/{page}.js`), not the source file.
- On the client, `hydrate` creates DOM from scratch when the wrapper container is empty (`childNodes.length === 0` → `createDOM()`).

## Session Protocol
- **Log every change to `context.md`.** Every prompt or modification must be recorded in `context.md` under "Yang Terakhir Dikerjakan" so the next session can resume without losing context.
- Always ask before coding (user's rule).
- Use Indonesian language (user's rule).

### Missing infrastructure
- **No `.gitignore`** — `node_modules/`, `.rat/`, `bun.lockb` would all be tracked.
- **No tests, no CI, no lint, no formatter.
- **No HMR** — `bun --hot` restarts the server process on file changes. Toxiopack rebuilds on file change and sends WebSocket reload signal to browser (HMR on port+1).

### Icon System (Iconify)
- `iconify-icon` web component at `public/iconify-icon.min.js` (self-hosted, copied from node_modules).
- Inject via `<script src="/iconify-icon.min.js">` in ALL HTML templates (`buildHTMLTemplate`, `buildSSRHtml`, `buildCSRHtml`).
- `app/icon.tsx` → `Icon` component with `name` prop (`"heroicons:home"`).
- `app/icons.tsx` → named convenience exports (`Heart`, `Home`, `Menu`, `Star`, etc.).
- **No `import "iconify-icon"` in page components** — the `<script>` tag registers the web component globally. Importing would inline the full 100KB+ module into bundles.
- CSP: `connect-src 'self' https://api.iconify.design` in `buildSecurityHeaders()`.
- SPA navigation: `client/index.ts` `handleNavigation()` skips external scripts already loaded via `document.querySelector('script[src="..."]')`.

### Icon Config (rat.config.ts)
- `icons.offline: false` (default) → SVG di-fetch on-demand dari API. `icons.offline: true` → pakai data lokal.
- `icons.collections: ["heroicons", "lucide", "tabler"]` — collection yang di-preload untuk offline mode.
- **Offline mode**: `generateOfflineIconsBundle()` import `@iconify-json/{col}`, generate `.rat/icons-offline.js` via `window.IconifyPreload = [...]`. Script di-inject SEBELUM `iconify-icon.min.js`.
- **Package requirements**: `@iconify-json/heroicons`, `@iconify-json/lucide`, etc. harus diinstall untuk offline mode.
- `buildIconifyScript(icons)` — helper function yg return `<script>` tag(s) sesuai mode. Dipanggil di semua HTML template functions.
- Config flow: `rat.config.ts` → `cli/index.ts` → `dev.ts` (ToxiopackOptions) → `build.ts` (BuildOptions + generate offline bundle).

### Testing server
- Jangan uji server (dev/start) lebih dari 1 menit.
- Kalau gak terlalu butuh, skip aja uji server. Cukup verifikasi lewat build output.

### Wajib bertanya
- Kalau belum paham atau ragu, tanya dulu sebelum ngoding.
