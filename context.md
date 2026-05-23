# Konteks Proyek Rat Framework

> Dibuat: 20 Mei 2026
> Tujuan: Biar gak kehilangan konteks kalau lanjut koding di lain waktu.

## Ringkasan

Rat adalah fullstack web framework pakai Bun. Punya Virtual DOM sendiri (bukan React), SSR & CSR, file-based routing, dan CLI custom. Bahasa TypeScript, JSX via custom `jsxImportSource: "rat"`.

## Struktur Monorepo

```
rat/
├── packages/
│   ├── Toxiopack/         ← build tools (dev, build, analyze)
│   │   ├── index.ts
│   │   ├── dev.ts
│   │   ├── build.ts
│   │   └── analyze.ts
│   ├── cli/               ← CLI entry (dev/build/start)
│   │   └── index.ts
│   ├── client/            ← browser runtime + jsx-runtime
│   │   ├── index.ts
│   │   ├── vdom.ts
│   │   ├── reactivity.ts
│   │   ├── sanitize.ts
│   │   └── jsx-runtime.ts
│   ├── typescript/        ← type definitions
│   │   ├── types.ts
│   │   └── jsx.d.ts
│   └── rat/               ← main package (barrel, server, package.json)
│       ├── package.json
│       └── src/
│           ├── index.ts       ← barrel exports
│           ├── server/index.ts
│           ├── jsx-runtime.ts  (re-export)
│           ├── jsx-dev-runtime.ts (re-export)
│           └── css.d.ts
├── app/                 ← halaman (folder-based routing)
│   ├── app.tsx              ← / (home)
│   ├── about/page.tsx       ← /about
│   ├── products/page.tsx    ← /products (SSR-island)
│   ├── counter/page.tsx     ← /counter (CSR)
│   ├── jsx-demo/page.tsx    ← /jsx-demo (CSR)
│   └── [slug]/page.tsx      ← /:slug (SSR-island, dynamic)
├── api/                 ← API routes
│   └── products.ts
├── public/              ← static files
├── rat.config.ts        ← config (port, host, paths)
├── tsconfig.json
├── package.json
└── .rat/                ← build output
```

## Framework Core (`packages/`)

| File | Fungsi |
|------|--------|
| `rat/src/index.ts` | Barrel exports (browser-safe): `h`, `Fragment`, `renderToString`, `mount`, `createDOM`, `useState`, `useEffect`, `router`, `Link`, `mountApp`, `jsx`, `jsxs`, `jsxDEV`. Server/build harus via subpath `"rat/server"`, `"rat/build"` |
| `typescript/types.ts` | Semua type definitions (VNode, RatConfig, SSRContext, dll) |
| `client/vdom.ts` | Virtual DOM engine: `h()` JSX factory, `renderToString()` SSR, `mount()` client-side, `createDOM()`, `applyProps()`, `patch()` reconciler, `hydrateDOM()` walk existing DOM + attach events |
| `client/reactivity.ts` | Reactivity: `useState` (getter function!), `useEffect`, `ComponentInstance`, `renderComponent()`, `hydrateComponent()`, `hydrate()` method, scheduler via requestAnimationFrame |
| `client/sanitize.ts` | Sanitasi input: `sanitizeUrl`, `sanitizeHtml`, `stripHtml` |
| `client/jsx-runtime.ts` | JSX automatic runtime: `jsx`, `jsxs`, `jsxDEV` → `h()`. Plus `declare global { namespace JSX }` buat type-check (`style` pake `csstype.Properties`, event handlers, common attrs) |
| `rat/src/server/index.ts` | Bun HTTP server: `Router` class (URLPattern), `RatServer` class, `fillTemplate()` dengan `__COMPANION_SCRIPTS__`, `createServer()` factory, API route discovery. RouteEntry punya `companionScripts[]` |
| `client/index.ts` | Client runtime: `ClientRouter` SPA router, `Link` component, `mountApp()`, singleton `router` export |
| `Toxiopack/build.ts` | Build engine: `build()`, `buildCSRBundle()`, `buildCSRHtml()`, `buildIslandPage()`, `buildStaticPage()`, `buildCompanionBundles()` untuk companion client components, `findCompanionFiles()` |
| `Toxiopack/dev.ts` | Dev server: `toxioBuild()`, `toxioDev()`, HMR WebSocket, build cache, debounce, partial rebuild |
| `Toxiopack/analyze.ts` | TypeScript AST analyzer: deteksi side-effect, async, getServerProps, CSR |
| `Toxiopack/index.ts` | Barrel exports: `build`, `toxioBuild`, `toxioDev`, `findFiles`, types |
| `typescript/jsx.d.ts` | JSX type declarations (kosong — semua type ada di `client/jsx-runtime.ts` via `declare global`) |
| `cli/index.ts` | CLI entry (dev/build/start), baca `rat.config.ts` |

## Routing

### Aturan Routing
- **Folder-based routing WAJIB**: hanya `**/page.tsx` yang jadi route
- `app/app.tsx` → route `/` (home page, pengecualian khusus)
- `app/[param]/page.tsx` → `/:param` (dynamic route)
- File flat seperti `app/foo.tsx`, `app/bar.ts` → BUKAN route
- `_` prefix diabaikan

### Halaman

| Route | File | Type | Desc |
|-------|------|------|------|
| `/` | `app/app.tsx` | SSR-static | Home, metadata + inline CSS |
| `/about` | `app/about/page.tsx` | SSR-static | Folder-based routing demo, build timestamp |
| `/products` | `app/products/page.tsx` | SSR-island | Product catalog, `getServerProps` fetch API |
| `/counter` | `app/counter/page.tsx` | CSR | useState/useEffect demo |
| `/jsx-demo` | `app/jsx-demo/page.tsx` | CSR | JSX syntax demo |
| `/iconpage` | `app/iconpage/page.tsx` | CSR | Icon showcase — grid semua 24 named icons + custom icon input |
| `/:slug` | `app/[slug]/page.tsx` | SSR-island | Dynamic route, params via `getServerProps(ctx)` |

### API

| Route | File | Methods |
|-------|------|---------|
| `/api/products` | `api/products.ts` | GET (filter by `?id=`, `?category=`), POST |

### Entry

| File | Fungsi |
|------|--------|
| `packages/rat/src/cli.ts` | CLI entry (dev/build/start), hidden di framework |
| `rat.config.ts` | Konfigurasi user (port, host, paths) |

## Build Output (`.rat/`)

```
.rat/
├── client.js                    ← Bundled client runtime
├── index.html                   ← HTML template (placeholders)
├── router.js                    ← Route definitions (JSON)
├── page/
│   ├── client/                  ← CSR page bundles (page.tsx with csr=true)
│   │   ├── counter.js
│   │   ├── jsx-demo.js
│   │   └── ...
│   ├── components/              ← Client companion widget bundles
│   │   ├── likes.js
│   │   └── ...
│   └── server/
│       ├── html/                ← Pre-rendered .ui.html files
│       │   ├── index.ui.html
│       │   ├── products.ui.html
│       │   ├── counter.ui.html
│       │   └── ...
│       └── javascript/          ← Server JS bundles
│           ├── index.js
│           ├── products.js
│           └── ...
└── server/api/                  ← API route bundles
    └── products.server.js
```

## Dev Commands

| Command | Fungsi |
|---------|--------|
| `bun run dev` | Dev server (`bun run packages/rat/src/cli.ts dev`) |
| `bun run build` | Build (`bun run packages/rat/src/cli.ts build`) |
| `bun run start` | Production server (`bun run packages/rat/src/cli.ts start`) |

## Aturan Penting

### useState pakai getter function
```ts
const [count, setCount] = useState(0)
count()   // ← PAKAI (), bukan `count`
setCount(n)
```
Berlaku juga untuk dependency array di `useEffect`.

### Kode style
- No semicolons
- Single quotes
- Header banner `// ===...===` di atas tiap file
- `any` dipakai bebas
- CSS inline via template string di tag `<style>`
- Tidak ada JSX di file `.ts` -- harus `.tsx`

### Rendering modes
- **SSR-static (default)**: Tidak ada `getServerProps`, tidak async. Komponen pre-render di build time. Side-effect code diekstrak AST analyzer, jalan per-request.
- **SSR-island**: Export `getServerProps(ctx)`. Komponen di-render tiap request. Props di-inject ke `window.__RAT_SERVER_PROPS__`. Dynamic route harus pake mode ini.
- **CSR**: Export `const csr = true`. Client runtime bersihin SSR root dan mount via `renderComponent`.
- **No hydration**: Halaman SSR statis, tanpa client interactivity.

### Dynamic Route Params
- Server: `ctx.params.slug` di `getServerProps(ctx)`
- Client: `router.match()` otomatis extract params via `URLPattern`

### File discovery
- pages: `findFiles()` sinkron, recursive, filter `.ts|tsx` di folder `app/`
- API routes: Sama, di folder `api/`

## Masalah yang Belum Selesai

- **Belum ada `.gitignore`** — node_modules, `.rat/`, bun.lockb bakal ke-track
- **Belum ada test** — `bun test` no-op
- **Belum ada CI/linter/formatter**
- **Tidak ada type safety** — VNode/DOM pake `any`

## Sudah Dibuat

- **HMR WebSocket** — server WS di port+1, inject script ke `.rat/index.html`, broadcast `reload` ke browser
- **Client runtime bundled** — `.rat/client.js` dari `Bun.build()`
- **Delay 500ms** setelah initial build sebelum server jalan
- **Folder-based routing** — hanya `**/page.tsx`, `app/app.tsx` → `/`
- **Dynamic route** — `app/[slug]/page.tsx` → `/:slug`, SSR-island via `getServerProps(ctx)`
- **CSR pre-render (.ui.html)** — CSR pages juga dapet .ui.html di build time untuk first-paint instan, client JS hydrate tanpa clear/replace DOM
- **Import map** — `"rat"` dan `"rat/jsx-runtime"` di-mapping ke `/__rat__/client.js` via import map di HTML. CSR bundle external-kan bare import, browser resolve ke runtime yang sama.
- **Island architecture** — Companion client components (`_*.tsx` di folder page) auto-build sebagai bundle terpisah, inject script ke `.ui.html` + route entry. SSR page + client widget dalam satu halaman.
- **Import map via `fillTemplate`** — Server pakai `this.htmlTemplate` yang dibaca dari `.rat/index.html` lalu di-`fillTemplate()` untuk inject HTML, serverProps, companion scripts. Import map (`<script type="importmap">`) adalah bagian dari template.

### Security — Whitelist `.rat/` static file serving

**Problem**: Catch-all `url.pathname.startsWith('/.rat/')` serve SEMUA file di `.rat/`, termasuk server bundles (`page/server/javascript/`, `server/api/`, `.boot/`) yang berisi source code server (SSR logic, API, DB queries, secret keys) — bisa dibaca siapa aja via `http://localhost:3000/.rat/page/server/javascript/products.js`.

**Solusi (Next.js-style)**: Block 3 path sensitif sebelum serve file:

```ts
const blocked = [
  '/.rat/page/server/javascript/',
  '/.rat/server/api/',
  '/.rat/.boot/',
]
if (blocked.some(p => url.pathname.startsWith(p)))
  return new Response('Forbidden', { status: 403 })
```

**File diubah**: `packages/rat/src/server/index.ts` — di catch-all `/.rat/` handler, tambah blocked check sebelum file serving.

**Hasil**:
- ✅ Server bundles → 403 Forbidden
- ✅ API bundles → 403 Forbidden
- ✅ .boot stubs → 403 Forbidden
- ✅ Client bundles, CSS, companion widgets, HTML → tetap bisa diakses

### Security — Sanitasi `serverFile` dari `/__rat__/router.js`

**Problem**: Endpoint `/__rat__/router.js` ngekspos `serverFile` (absolute path server, misal `F:\\programming language\\js\\framework\\rat\\app\\about\\page.tsx`) ke client browser — kebocoran informasi internal.

**Fix**: `packages/rat/src/server/index.ts` — `serveRouterDefinition()`:
1. Baca file `router.js`
2. Regex `,\s*"serverFile"\s*:\s*"[^"]*"` — hapus field `serverFile` + koma sebelumnya
3. Return JSON bersih ke client

Method dijadikan `async` + `await` di pemanggil karena pake `Bun.file().text()`.

### CSS autocomplete — Type `style` prop pake `csstype`

**Problem**: `style={{ color: "pink" }}` di JSX gak ada autocomplete. Penyebab:
1. `jsx-runtime.ts` pake `declare global { namespace JSX { IntrinsicElements: { [elem: string]: any } } }` → `style` = `any`
2. `jsx.d.ts` pake `import` → jadi module → `declare namespace JSX` gak global

**Fix**:
1. Install `csstype` v3 (standalone package, `Properties` not `CSSProperties`)
2. Update `packages/rat/src/jsx-runtime.ts`:
   - `IntrinsicElements` pake object explicit: `style?: Properties<string & {}>`
   - Tambah `className`, `class`, `id`, `key`, `children`
   - Tambah event handlers: `onClick`, `onChange`, `onSubmit`, `onInput`, `onFocus`, `onBlur`, `onKeyDown`, `onKeyUp`, `onMouseEnter`, `onMouseLeave`
   - Tambah common attrs: `href`, `src`, `alt`, `type`, `value`, `placeholder`, `disabled`, `checked`, `target`, `rel`
   - `[key: string]: any` — biar atribut lain gak error
3. Kosongin `jsx.d.ts` (cuma comment) — biar gak konflik

**Hasil**: `tsc --noEmit` zero errors. VS Code pake `Properties` dari `csstype` (sama kayak React). Restart TS server → autocomplete muncul.

## Yang Terakhir Dikerjakan

### Fix layout wrapper — page/layout function dipanggil langsung, bukan via `h()` (23 Mei 2026)

**Problem**: Counter button di /about gak bisa di-click. State changes gak ngefek ke DOM.

**Root cause**: Dua bug terpisah:

**Bug 1 — Context lifecycle**: `mount()`, `render()`, `hydrate()` semua pop context SEBELUM `createDOM()`/`hydrateDOM()` jalan. Saat tree walk nemu function component yang pake `useState`/`useEffect`, `currentContext` = null → throw → komponen skip → event handlers gak pernah attach.

**Fix**: Pindah `popContext()` ke `finally` block — setelah `createDOM`, `hydrateDOM`, `patch`, dan `runEffects` selesai. Context tetap aktif selama seluruh tree walk.

**Bug 2 — `_W` wrapper pake `h()` → `patch` skip function types**: `generateLayoutWrapper()` di `build.ts` bikin wrapper kayak `h(RootLayout, { children: h(AboutPage, p) })`. Kedua fungsi (RootLayout, AboutPage) UNEVALUATED — cuma disimpen sebagai `{type: fn}` di VNode tree.

Saat `hydrate()`: `hydrateDOM` nemu `typeof type === "function"` → panggil `type(props)` → resolve jadi element tree → OK.
Saat `update()`: `patch()` nemu `typeof type === "function"` → **skip** (line 504-507 vdom.ts). Layout & page gak pernah di-re-evaluate → state changes gak reflected.

**Fix di `generateLayoutWrapper()`** (`packages/Toxiopack/build.ts:452-455`):
```
// Before:
inner = `h(_P.default, p)`           // VNode { type: AboutPage, props: p }
inner = `h(_L${i}, { children: ${inner} })`  // VNode { type: Layout, props: { children: VNode } }

// After:
inner = `_P.default(p)`              // EVALUATE → element tree langsung
inner = `_L${i}({ children: ${inner} })`  // EVALUATE → element tree langsung
```

Wrapper sekarang return **fully resolved VNode tree** tanpa function types. `patch()` bisa diff & update DOM.

**File diubah**: `packages/Toxiopack/build.ts:452-455`

**Problem**: Event handlers gak attach setelah hydration (counter di /about gak bisa di-click).

**Root cause**: Semua method (`mount`, `render`, `hydrate`) push context → `this.fn(props)` (bikin VNode) → `popContext()` SEBELUM `createDOM()`/`hydrateDOM()` jalan. Saat `hydrateDOM` atau `createDOM` nemu function component yang pake `useState`/`useEffect`, `currentContext` = null → throw error → komponen skip → event handlers gak pernah attach.

**Fix**: Pindah `popContext()` ke `finally` block — setelah `createDOM`, `hydrateDOM`, `patch`, dan `runEffects` selesai. Context tetap aktif selama seluruh tree walk.

**Method diubah**:
| Method | Sebelum | Sesudah |
|--------|---------|---------|
| `mount()` | pop before createDOM | keep context until finally |
| `render()` | pop before createDOM/patch | keep context until finally |
| `hydrate()` | pop before createDOM/hydrateDOM | keep context until finally |
| `update()` | pop before patch (patch skips fn) | **(unchanged** — patch gak panggil function components) |

**File**: `packages/client/reactivity.ts:161-284`

### Smart offline icons — hanya icon yang dipakai di app/ (23 Mei 2026)

**Problem**: `generateOfflineIconsBundle()` sebelumnya meng-import SELURUH collection (`@iconify-json/heroicons` = 1288 icons). Offline bundle bisa 1MB+ meski hanya 24 icon yang dipakai.

**Solusi**:
1. `scanUsedIcons(pagesDir)` — regex scan semua `.tsx`/`.ts` di `app/`, cari pattern `Icon name="prefix:icon"` dan `iconify-icon icon="prefix:icon"`
2. `generateOfflineIconsBundle()` — filter: hanya import icon yang terdeteksi dari `@iconify-json/{prefix}`, sisanya dibuang. Output `window.IconifyPreload` cuma berisi icon yang perlu.

**Hasil**: 24 icon (heroicons + heroicons-solid) = **7.9 KB** (vs 1.2MB+ kalo full collection)

**Files diubah**:
| File | Perubahan |
|------|-----------|
| `Toxiopack/build.ts` | Tambah `scanUsedIcons()`. Update `generateOfflineIconsBundle()` — terima `pagesDir`, scan dulu, filter by used icons. Call site di `build()` pass `pagesDir`. |

### rat-icon workspace package — icon deps extracted dari root (23 Mei 2026)

**Goal**: Pisah semua `@iconify-json/*` dependencies (190+ packages) dari root `package.json` ke package terpisah `packages/icon/` (nama: `rat-icon`).

**Problem**: `Bun.build()` (digunakan Toxiopack) tidak bisa resolve workspace packages. Runtime bun bisa (`bun pm ls`), tapi `Bun.build()` error `Cannot find package 'rat-icon'`.

**Arsitektur akhir**:
- `packages/icon/src/icon.tsx` — `Icon` component (`<iconify-icon>` wrapper)
- `packages/icon/src/icons.tsx` — 26 named exports
- `packages/icon/src/index.ts` — barrel exports
- `packages/icon/package.json` — `name: "rat-icon"`, `exports` map, semua `@iconify-json/*` deps
- `app/icon.tsx` — implementasi **langsung** (bukan re-export dari `rat-icon`) karena `Bun.build()` gak resolve workspace
- `app/icons.tsx` — sama, implementasi langsung

**Catatan**: `packages/icon/` tetap berguna untuk publishing ke npm sebagai library icon utility untuk Rat, tapi source code `app/` harus pake implementasi langsung (bukan import dari `rat-icon`) karena keterbatasan `Bun.build()`.

**Files created/updated**:
| File | Perubahan |
|------|-----------|
| `packages/icon/package.json` | Update dengan semua 190+ `@iconify-json/*` deps + `exports` map |
| `packages/icon/src/icon.tsx` | **BARU** — `Icon` component |
| `packages/icon/src/icons.tsx` | **BARU** — 26 named exports |
| `packages/icon/src/index.ts` | **BARU** — barrel exports |
| `app/icon.tsx` | Implementasi langsung (bukan re-export) |
| `app/icons.tsx` | Implementasi langsung (bukan re-export) |
| `package.json` (root) | Semua `@iconify-json/*` deps dihapus (cuma `iconify-icon` + `tailwindcss` + `postcss` + `csstype` tersisa) |
| `bun.lockb` | Update lockfile |

**Files deleted**: `packages/rat-icon/` (duplicate — nama sudah dipakai `packages/icon/`)

**Build**: ✅ 9/9 artifacts sukses

### Iconify configuration — online/offline mode di rat.config.ts (23 Mei 2026)

**Config API**:
```ts
// rat.config.ts
icons: {
  offline: true,           // false = online (fetch from API)
  collections: ["heroicons", "lucide", "tabler"]
}
```

**Online (default)**: `<script src="/iconify-icon.min.js">` — web component fetch SVG on-demand dari `https://api.iconify.design`. CSP: `connect-src https://api.iconify.design`.

**Offline**: `<script src="/.rat/icons-offline.js">` + `<script src="/iconify-icon.min.js">` — `window.IconifyPreload` set icon data BEFORE web component loads. Web component skip API call, render from local data. Requires `@iconify-json/{collection}` packages.

**Build flow** (`build.ts`):
- `generateOfflineIconsBundle()` — import `@iconify-json/{col}`, extract `icons` data, write `.rat/icons-offline.js`
- `buildIconifyScript(icons)` — return `<script>` tag(s) for online vs offline mode
- Semua HTML templates (`buildHTMLTemplate`, `buildSSRHtml`, `buildCSRHtml`) pake `buildIconifyScript()`
- Config flow: `rat.config.ts` → `cli/index.ts` → `dev.ts` → `build.ts`
- Online mode: satu script tag (`iconify-icon.min.js`)
- Offline mode: dua script tags (preload + web component)

**Changes**:
| File | Perubahan |
|------|-----------|
| `types.ts` | Tambah `IconsConfig` interface (`offline?`, `collections?`) + `icons?` field di `RatConfig` |
| `build.ts` | `BuildOptions` tambah `icons`. Fungsi baru `generateOfflineIconsBundle()`, `buildIconifyScript()`. `buildHTMLTemplate`, `buildSSRHtml`, `buildCSRHtml` terima `icons`. `buildStaticPage` terima `icons`. |
| `dev.ts` | `ToxiopackOptions` tambah `icons`. Semua `BuildOptions` di `toxioBuild`, `toxioDev`, `triggerRebuild` pass `icons`. |
| `cli/index.ts` | Pass `icons` dari config ke `toxioDev`, `toxioBuild` |
| `rat.config.ts` | Contoh config offline di-comment |

**Package yang diinstall**: `@iconify-json/heroicons`, `@iconify-json/lucide`, `@iconify-json/tabler`

**File generated**: `.rat/icons-offline.js` (offline mode only) — contains `window.IconifyPreload = [...]` dengan data ikon untuk semua collection yang dikonfigurasi.

### Iconify integration — 100k+ icons via iconify-icon web component (23 Mei 2026)

**Goal**: Akses semua Heroicons, Lucide, Tabler — plus 200+ icon sets — tanpa React dependencies, tanpa bundle 100KB, tanpa setup manual.

**Architecture**:
- `iconify-icon` web component (3KB) — script di `public/iconify-icon.min.js`, diserve via `/iconify-icon.min.js`
- Inline SVG rendering via web component (bukan CSS background-image atau import per ikon)
- Ikon di-fetch on-demand dari `https://api.iconify.design` — gak perlu bundle data ikon
- Self-hosted script (gak perlu CDN), satu CSP exception: `connect-src 'self' https://api.iconify.design`

**Files**:

| File | Deskripsi |
|------|-----------|
| `public/iconify-icon.min.js` | Web component runtime (copied from `node_modules/iconify-icon/dist/`) |
| `app/icon.tsx` **BARU** | `Icon` component — `name` prop untuk string `"collection:icon"`, `className` untuk Tailwind |
| `app/icons.tsx` **UPDATE** | Semua named exports (`Heart`, `Menu`, `Star`, dll) sekarang pake Iconify names. Tambah: `Home`, `Settings`, `User`, `Search`, `Xmark`, `Check`, `Plus`, `Minus`, `Trash`, `Pencil`, `ExternalLink`, `Sun`, `Moon` |

**API**:
```tsx
// Generic — akses semua 100k+ icons
import { Icon } from "../icon"
<Icon name="heroicons:home" className="w-5 h-5" />
<Icon name="lucide:heart" className="w-4 h-4 text-red-400" />
<Icon name="tabler:rocket" className="w-6 h-6" />

// Named convenience imports (Heroicons outline)
import { Heart, Home, Settings, Search } from "../icons"
<Heart className="w-5 h-5" />
```

**CSP update**: `server/index.ts` — `buildSecurityHeaders()` tambah `https://api.iconify.design` ke `connect-src`. Ikon di-fetch dari Iconify API, langsung render sebagai inline SVG.

**HTML templates update**: `build.ts` — `buildHTMLTemplate()`, `buildSSRHtml()`, `buildCSRHtml()` semua inject `<script src="/iconify-icon.min.js">` di `<head>`. SPA navigation di `client/index.ts` otomatis skip script duplikat (cek `document.querySelector('script[src="/iconify-icon.min.js"]')`).

**Build**: ✅ 9/9 artifacts sukses. Bundle size gak bertambah (iconify-icon gak di-bundle ke page JS).

**Problem**: `ClientRouter.handleNavigation()` di `packages/client/index.ts` meng-`appendChild` SEMUA `<script>` dari HTML baru, termasuk **import map** (cuma boleh sekali per dokumen) dan **HMR WebSocket script** (koneksi duplikat). Akibat:

1. Import map kedua → `TypeError: Import map is already defined.` → error di `forEach` → catch block → `location.href` → full page reload tiap navigasi
2. HMR script di-append ulang tiap navigasi → WebSocket duplikat

**Fix di `handleNavigation()`**:

| Sebelum | Sesudah |
|---------|---------|
| Semua script di-re-execute | Import map: skip kalo sudah ada (`document.querySelector('script[type="importmap"]')`) |
| — | HMR script: skip kalo inline + contains "WebSocket" + "/__hmr" |
| CSR boot script kadang kegapah (karena error duluan) | Boot script `__RAT_MODULE__` tetap jalan |

**File**: `packages/client/index.ts` — di loop `doc.querySelectorAll('script').forEach()`

**Tema baru**: `bg-white`, `text-black`, `font-serif` (Times New Roman via `--font-serif: "Times New Roman", Times, serif`) untuk headline besar. Semua styling pake Tailwind utility classes, zero hand-written CSS.

**Perubahan per halaman**:

| Halaman | Route | Tone Baru |
|---------|-------|-----------|
| `app/app.tsx` | `/` | "Build Without Limits." — hero TNR, 3 filosofi (Born from Passion, Made for Makers, Built Different), quote "The best tools are the ones you forget you're using." |
| `app/about/page.tsx` | `/about` | "Why Rat?" — cerita inspiratif, bukan teknis. "Every framework starts with a question." |
| `app/about/user/page.tsx` | `/about/user` | "Every User Has a Story" — minimal, inspirational |
| `app/products/page.tsx` | `/products` | "Stories" — katalog produk sebagai "Things We Love". SSR-island, server-rendered badge |
| `app/counter/page.tsx` | `/counter` | "Playground — Feel the Reaction." CSR interaktif dengan Like widget, history panel, theme picker |
| `app/jsx-demo/page.tsx` | `/jsx-demo` | "Write JSX. Ship Real." — simpel, fokus ke kemudahan JSX |
| `app/hybrid/page.tsx` | `/hybrid` | "Ideas — Server + Client, One Page." SSR + Like widget (client hydrated), product list |
| `app/hybrid/likes.tsx` | widget | Like widget pake Tailwind murni (tanpa inline `<style>`) |
| `app/[slug]/page.tsx` | `/:slug` | "Every URL tells a story." Dynamic route dengan vibe personal |

**File dihapus**: Semua CSS file di `app/css/` kecuali `tailwind.css`:
- `base.css`, `home.css`, `about.css`, `products.css`, `counter.css`, `css/hybrid.css`, `jsx-demo.css`, `slug.css`

**Build**: ✅ 9/9 artifacts sukses

### Module cache fix — importFresh() + .rat/ deletion recovery

**Problem**: Bun `import()` cache module. Saat rebuild, `import(file)` balikin modul LAMA meski file diubah. Akibat: output `.rat/` stale.

**Juga**: `.rat/` dihapus saat dev jalan → partial rebuild skip file lain (output ilang).

#### Fix 1: `importFresh(file)` di `build.ts`
Clear `require.cache` sebelum dynamic import, biar file BERUBAH dapet modul FRESH:
```ts
function clearModuleCache(file: string): void {
  if (require.cache) {
    delete require.cache[file]
    delete require.cache[resolve(file)]
    delete require.cache[file.replace(/\\/g, '/')]
  }
}
async function importFresh(file: string): Promise<any> {
  clearModuleCache(file)
  return import(file)
}
```

Dipasang di semua dynamic import page/companion:
- `build()` line 130 → main page import
- `prescanAllCompanionFiles()` → companion scan
- `setupCSRComponents()` → companion CSR detection

File SKIP (partial rebuild, gak berubah) tetap pake `import()` biasa — cache → cepat.

#### Fix 2: Deteksi `.rat/` ilang → full rebuild
```ts
if (isPartial && !existsSync(join(outDir, "index.html"))) {
  return build({ ...options, changedFiles: undefined })
}
```

#### Arsitektur cache
| Cache | Fungsi | Update |
|-------|--------|--------|
| `require.cache` | Module import cache | Clear cuma buat file yang berubah (importFresh) |
| `_builtFiles` | Skip Bun.build buat file unchanged | ✅ Full rebuild kalo .rat/ ilang |
| `buildCache` (mtime) | Deteksi file berubah | ✅ Sama |

**Dampak performa**: Project 50 halaman, 1 file berubah → 0.1s (bukan 8s). File unchanged tetap cached.

**Verified**: `app/about/page.tsx` ubah "ajaib" → "HEBAT", delete `.rat/`, dev rebuild → output fresh ✅

**3 masalah**: Watch gak rebuild file baru, HMR gak jalan, port HMR dipisah (port+1).

#### 1. Watch fix — new file detection + polling

**Bug di `Toxiopack/dev.ts`**: `findChangedFiles()` dipanggil SEBELUM file baru ditambah ke cache → selalu return empty.

**Fix**: Tambah file baru ke cache dengan `mtimeMs: 0` SEBELUM `findChangedFiles()`. Mtime 0 beda sama mtime asli → file terdeteksi sebagai changed.

**Masalah kedua**: `fs.watch` di Windows unreliable buat file/folder baru.

**Fix**: Periodic polling tiap 2 detik — scan `pagesDir` + `apiDir`, deteksi file baru (gak ada di cache) dan file dihapus (gak ada di disk). Pake `isBuilding` flag biar gak double-trigger.

#### 2. HMR path-based (gak pake port terpisah)

**Sebelum**: `toxioDev()` buka WebSocket server di `port+1`, HMR script connect ke `ws://hostname:${port+1}`. Client harus buka port tambahan → kena firewall, ribet.

**Sesudah**: WebSocket di `ws://hostname/__hmr` (path yang sama di port utama). Server handle upgrade di `startBunServer()`:
- `fetch()`: cek `url.pathname === "/__hmr"` → `server.upgrade(request)`
- `websocket`: open/close → add/remove dari `hmrClients` Set
- `getHmrBroadcast()` return function yg send ke semua clients

**Shared broadcast**: `Toxiopack/dev.ts` export `setHmrBroadcast(fn)`. CLI panggil `setHmrBroadcast(server.getHmrBroadcast())` setelah server start. `handleChange` + polling panggil `_broadcast?.("reload")`.

**3 functions di `build.ts` diupdate**:
- `buildHTMLTemplate`: path-based HMR script
- `buildCSRHtml`: path-based HMR script
- `buildSSRHtml`: tambah `hmrPort` parameter + path-based HMR script
- `buildStaticPage`: tambah `hmrPort` parameter, pass ke `buildSSRHtml`

**CSP di `server/index.ts`**: `connect-src 'self' ws://localhost:${port} ws://127.0.0.1:${port}` (pake main port, bukan hmrPort)

**HMR script**:
```js
(function(){var c=function(){var w=new WebSocket("ws://"+location.host+"/__hmr");w.onmessage=function(e){if(e.data==="reload")location.reload()};w.onclose=function(){setTimeout(c,500)}};c()})()
```

**Verified**: Semua page (SSR-static, SSR-island, CSR) dapet HMR script ✅

### Package restructuring — monorepo terorganisir per fungsi

**Masalah**: Semua file core ada di `packages/rat/src/core/` + campur aduk (`cli.ts`, `jsx-runtime.ts`, `server/`, `client/`, `Toxiopack/`). Susah dinavigasi.

**Solusi**: Pisah jadi 5 packages terpisah:
- `packages/Toxiopack/` — build tools (dev.ts, build.ts, analyze.ts)
- `packages/cli/` — CLI entry (dev/build/start)
- `packages/client/` — browser runtime (vdom, reactivity, sanitize, jsx-runtime, index)
- `packages/typescript/` — type definitions (types.ts, jsx.d.ts)
- `packages/rat/` — main package (barrel index.ts, server/index.ts, package.json, re-export jsx-runtime)

**Import paths fix**:
- `packages/rat/src/index.ts`: `../x` → `../../x` (naik 2 level ke `packages/`)
- `packages/rat/src/jsx-runtime.ts` & `jsx-dev-runtime.ts`: `../x` → `../../x`
- `packages/rat/src/server/index.ts`: tetap `../../../x` (udah bener dari 3 level)
- `packages/rat/package.json` exports: `../client/`, `../Toxiopack/` relatif ke `packages/rat/` — udah bener

**Build**: ✅ 9 artifacts sukses
**TypeScript**: ✅ 0 errors
**Server test**: ✅ Home 200, /about/user 200

**Files dihapus**: `packages/rat/src/core/`, `packages/rat/src/client/`, `packages/rat/src/Toxiopack/`, `packages/rat/src/cli.ts`, `packages/rat/src/jsx-runtime.ts`, `packages/rat/src/jsx-dev-runtime.ts` (lalu dibuat ulang sebagai re-export)

### Fix hydration — 2 bugs: comment marker space mismatch + extra wrapper div

#### Bug 1: Comment marker space mismatch

**Problem**: `<!-- *rat-1 -->` → browser DOM `nodeValue` = ` *rat-1 ` (dengan spasi). Boot code ngecek `=== '*rat-1'` (tanpa spasi). **Gagal match** → TreeWalker skip → `hydrateComponent` gak pernah dipanggil.

**Fix**: Hapus spasi di `packages/rat/src/core/vdom.ts:115,127`:
  - Sebelum: `` `<!-- *${id} --><!-- /*${id} -->` ``
  - Sesudah: `` `<!--*${id}--><!--/*${id}-->` ``

#### Bug 2: Extra wrapper `<div>` merusak CSS selector

**Problem**: Boot code bikin `<div>` wrapper, render komponen di dalemnya. CSS selector `.widget-section > .like-widget` gak match karena ada `<div>` ekstra.

**Solution**: Marker-based rendering — komponen di-render LANGSUNG di antara comment markers, tanpa wrapper.

**4 file diubah**:

| File | Apa yang diubah |
|------|----------------|
| `core/reactivity.ts` | `ComponentInstance` tambah `startMarker`/`endMarker` fields + `setMarkers()` + `unsyncFromMarkers()`/`syncToMarkers()`. `hydrate()` dan `update()` pake marker-based sync. Fungsi baru `hydrateComponentMarkers()`. |
| `Toxiopack/build.ts` | Boot code companion panggil `hydrateComponentMarkers(start, end)` — gak bikin wrapper div. |
| `client/index.ts` | Export `hydrateComponentMarkers`. |

**Flow marker-based**:
```
Before: <!--*rat-1--><!--/*rat-1-->
After:  <!--*rat-1--><div class="like-widget">...</div><!--/*rat-1-->
                               ↑
                   komponen langsung di antara marker
```

Update state: `unsyncFromMarkers()` → `patch(container)` → `syncToMarkers()`. Container (detached div) dipake internal aja, gak masuk DOM.

### SSR-island skip `.ui.html` — build output lebih ringan

**Problem**: `buildIslandPage()` bikin `.ui.html` padahal gak kepake — server pake server bundle tiap request.

**Fix**: Hapus `writeFileSafe` untuk `.ui.html` di `buildIslandPage()`. Pre-render cuma jalan buat populate `csrResults` (keperluan companion bundle). Hapus juga fallback `.ui.html` di `serveIslandPage()`.

### CSR→CSR no markers + DOM index fix + companion manifest

**Problem 1**: CSR component (`LikeButton`) di CSR page (`counter`) pake markers `<!--*rat-1-->` (2 DOM nodes) padahal 1 VNode → DOM index kacau → `div.counter-card` (setelah LikeButton) gak kena `applyProps` → onClick gak jalan.

**Akar masalah**: `renderToString` selalu output markers utk semua CSR component, tanpa bedain konteks.

**Fix di `vdom.ts`**:
- Tambah flag `csrPageContext` + `setCSRPageContext()`
- `renderToString`: kalo `csrPageContext=true` (CSR page), **coba panggil function dulu**. Kalo error (useState di server) → fallback markers. Kalo `csrPageContext=false` (SSR page) → langsung markers (seperti biasa).
- `hydrateDOM`: catch error "useState/useEffect outside" → skip CSR component
- `hydrateDOM` element/array/fragment children: pake `di` terpisah, deteksi comment node (type 8) → skip 2
- `reconcileChildren`: pake `di` terpisah (sama)

**Problem 2**: Dev rebuild terus generate file companion random baru.

**Fix**: `.rat/companion-manifest.json` — cache `filePath → {randName, ids[]}`. Cek manifest dulu, skip kalo udah ada + IDs sama.

**Problem**: Dev rebuild gagal di `createServerStubEntry` — Nulis ke `.boot/` yang belum dibuat.

**Fix**: Tambah `mkdirSync(join(outDir, ".boot"), { recursive: true })` sebelum `writeFileSync` di `createServerStubEntry`.

**Problem 1**: State perubahan di `/counter` gak bekerja (click gak respon).

**Akar masalah**: `reconcileChildren` pake index `i` yang sama buat VNode array dan DOM position. CSR component punya 1 VNode ⇄ 2 DOM nodes (comment markers), jadi anak setelah CSR dapet DOM index salah. Contoh: `div.counter-card` di VNode index 2 nyari `main.childNodes[2]` yang ternyata `<!--/*rat-1-->` (comment) → `instanceof HTMLElement` false → `applyProps` & `reconcileChildren` gak pernah dipanggil.

**Fix 3 lokasi di `vdom.ts`**:

| Lokasi | Perubahan |
|--------|-----------|
| `createDOM()` — component handler | Catch "useState/useEffect outside" error → return `null` |
| `hydrateDOM()` — function handler | Catch error → skip CSR component |
| `hydrateDOM()` — element children, array, fragment | Ganti index `i` → `di` terpisah. Deteksi comment node → skip 2 |
| `reconcileChildren()` | Sama: pake `di` terpisah, deteksi comment → skip 2 |

**Problem 2**: Dev rebuild terus generate file companion baru (`*.js`) meski gak ada perubahan.

**Fix**: Companion manifest JSON (`.rat/companion-manifest.json`):
- Map: `filePath → { randName, ids[] }`
- `collectCSRResults()`: cek manifest dulu, reuse `randName` kalo udah ada
- `flushCompanionBundles()`: kalo file + IDs sama → skip build
- Manifest cuma diupdate kalo ada perubahan (nambah/ubah entry)

**Problem**: `counter/page.tsx` (CSR) pake `<LikeButton/>`. Saat `hydrateDOM` walk VNode tree + DOM tree, nemu `LikeButton` → `type(props)` tanpa context → `useState` error. Boot file companion (`ls2uylob.js`) juga nyoba search marker tapi gagal karena error duluan di page hydration.

**Akar masalah**: `hydrateDOM` gak handle CSR components:
1. Panggil `type(props)` langsung tanpa context, beda dengan `renderToString` yang catch error → treat as CSR
2. One CSR VNode ⇄ TWO DOM comment nodes (`<!--*rat-1-->` + `<!--/*rat-1-->`), index-based iteration jadi kacau untuk children setelahnya

**Fix 3 perubahan di `vdom.ts`**:

| Lokasi | Perubahan |
|--------|-----------|
| `createDOM()` (line 232) | Catch "useState/useEffect called outside" error, return `null` (skip) |
| `hydrateDOM()` function handler (line 342) | Catch error → skip CSR component (mirror SSR behavior) |
| `hydrateDOM()` element children iteration (line 314, 330) | Ganti index `i` → `di` terpisah. Deteksi comment node (`nodeType === 8`) di posisi DOM → skip 2 (start + end marker) |

**Hasil**: `LikeButton` di CSR page gak error. DOM index tetap sinkron setelah skip CSR markers.

**Problem 1 (dedup)**: Komponen yang sama dipake di banyak halaman dibuild berkali-kali. Misal `likes.tsx` dipake di `counter` dan `hybrid` → dua file (`1oxlt27h.js`, `g05m1p37.js`).

**Fix 1**: Pisah jadi 2 fase:
1. **Kumpulin** (`collectCSRResults`): accumulate semua `{filePath, id}` pairs ke `companionAccum` Map.
2. **Build** (`flushCompanionBundles`): setelah semua halaman diproses, build SEKALI per filePath unik.

Boot code diubah handle MULTIPLE IDs: iterate `walker` dan cari `id` dari array JSON.

**Problem 2 (cross-directory)**: `counter/page.tsx` import `LikeButton` dari `../hybrid/likes`, tapi karena `setupCSRComponents` cuma scan folder halaman sendiri, `csrFileMap` gak punya entry → counter gak dapet companion script.

**Fix 2**: `prescanAllCompanionFiles()` jalan SEBELUM page loop. Scan semua file `.tsx`/`.ts` di `app/`, register CSR components ke `csrFileMap` secara global. Cross-directory import jadi gak masalah.

**Hasil**: Satu bundle `7ckz2fwh.js` untuk `likes.tsx`, kedua halaman (counter + hybrid) dapet companion script yang sama.

### Restruktur folder output `.rat/page/` — html, javascript, components

**Problem**: Semua file campur aduk di `page/server/` (`.js` + `.ui.html`) dan `page/client/` (page bundle + companion widget).

**Struktur baru**:
```
page/server/html/         ← .ui.html (pre-rendered)
page/server/javascript/   ← server JS bundles
page/client/              ← CSR page bundles (page.tsx → csr)
page/components/          ← client companion widgets (non-page)
```

**File diubah**:
| File | Perubahan |
|------|-----------|
| `Toxiopack/build.ts` | Semua path `.ui.html` → `html/`, server `.js` → `javascript/`, companion → `components/`. Header komentar diupdate. |
| `server/index.ts` | `serveStaticPage`, `serveIslandPage`, `serveCSRPage` — path diupdate ke `html/` dan `javascript/`. |

### Hapus aturan `_` prefix — routing murni pake `page.tsx`

**Problem**: File companion WAJIB `_` prefix (`_likes.tsx`). Seharusnya cukup `export const csr = true`.

**Akar masalah**: `findFiles()` dulu skip file `_*` karena routing lama scan semua `.tsx`. Tapi routing udah berbasis `page.tsx` aja.

**Fix**:
- `findFiles()` — hapus `!entry.startsWith("_")`. Semua file ditemukan, routing tetep cuma `page.tsx`.
- `findCompanionFiles()` — ganti dari `entry.startsWith("_")` ke `entry !== "page.tsx"`. Scan semua file `.tsx` di folder yang sama.
- File apapun (misal `likes.tsx`, `widget/button.tsx`) bisa jadi client component selama ada `export const csr = true`.

### Source transform — CSR companion code terpisah dari server bundle

**Problem**: `import LikeButton from "./_likes"` di `hybrid/page.tsx` menyebabkan kode `_likes.tsx` (dengan `console.log("di click")`) ikut dicompile ke `.rat/page/server/hybrid.js`. Juga `renderToString` memanggil fungsi CSR komponen (dengan dummy context) yang menjalankan `console.log` di console server.

**4 perubahan**:

| File | Apa yang diubah |
|------|----------------|
| `core/vdom.ts` | `renderToString` — utk komponen `csr === true`, output `<!-- *rat-{id} --><!-- /*{id} -->` LANGSUNG tanpa panggil fungsi. Juga catch block di error fallback skip retry. Import `createDummyContext/setCurrentContext/getCurrentContext` dihapus (gak dipake lagi). |
| `core/reactivity.ts` | `hydrate()` — klo `container.childNodes.length === 0`, create DOM from scratch pake `createDOM()` bukan cuma walk existing DOM pake `hydrateDOM()`. |
| `Toxiopack/build.ts` | `buildIslandPage` — pre-render pake source asli (biar csrResults jalan), tapi server bundle dibuild dari STUB entry. Fungsi baru `createServerStubEntry()` baca page source, cari `import.*from "./_"`, ganti dengan import ke stub file di `.boot/_stub_*.ts` (berisi `() => null` + `csr = true`). |
| `server/index.ts` | `serveIslandPage` — import BUNDLED version (`.rat/page/server/{page}.js`) bukan source file. `isAbsolute` import dihapus (gak dipake). |

**Hasil**:
- ✅ Server bundle (`hybrid.js`) bersih dari kode `_likes.tsx` — cuma ada stub `()=>null;t.csr=!0`
- ✅ `console.log("di click")` gak muncul di console server
- ✅ Client companion bundle (`likes.js`) tetap terpisah dan berfungsi
- ✅ Client `hydrate()` detect container kosong → `createDOM()` dari scratch
- ✅ Import map, comment markers, serverProps semua OK

**Cara kerja flow**:
```
Build:
  page.tsx import _likes ─real→ pre-render (.ui.html) ─renderToString output <!-- *-1 --><-- /*1 -->
                        ─stub→ server bundle (hybrid.js) ─renderToString pake stub → <!-- *-1 --><-- /*1 -->

Request:
  server import hybrid.js (stub) → renderToString → <!-- *-1 --><-- /*1 --> (kosong)
  client companion bundle → TreeWalker cari *rat-1 → wrapper kosong → hydrateComponent → detect empty → createDOM
```

2. **Bundle size 4.2MB → 9KB (99.8% reduksi)**:
   - Root cause: `index.ts` re-export server/build code (`createServer`, `build`, `toxioBuild`) yang import `"path"`, `"fs"`, `"os"`, `"util"`. Bun.build untuk target browser polyfill seluruh Node.js modules itu.
   - Fix: Hapus re-export server dan build dari `packages/rat/src/index.ts`. Main entry cuma core + client (browser-safe). Server/build tetap bisa diakses via subpath `"rat/server"`, `"rat/build"` yang sudah ada di `package.json` `exports`.
   - Hasil: `counter.js` 4.2MB (188K lines) → **9.41 KB (145 lines)**

 3. **Fix `useState called outside of component render`**:
    - Root cause: Dua copy `reactivity.ts` — satu di `counter.js` (inline dari `import useState from "rat"`) dan satu di `/__rat__/client.js` (dynamic import untuk `renderComponent`). Masing-masing punya `currentContext` sendiri.
    - Fix: Pasang **import map** di HTML (`buildCSRHtml`, `buildHTMLTemplate`) mapping `"rat"` → `/__rat__/client.js`. CSR bundle external-kan `"rat"`, `"rat/jsx-runtime"`, `"rat/jsx-dev-runtime"`. Browser resolve bare imports ke module yang sama dengan `renderComponent`.
    - Juga tambah re-export `jsx`, `jsxs`, `jsxDEV` di `client/index.ts` agar JSX runtime juga bisa di-resolve via import map.
    - Hasil: `useState` dan `renderComponent` dari `currentContext` yang sama. Error hilang.

 4. **Hydration + Island Architecture (Client Component in SSR Page)** — komponen client (`_widget.tsx`) bisa disisipkan di halaman SSR. Build detect companion `_*.tsx`, bundle sebagai client entry, inject `<script>` ke `.ui.html` + route entry:<br>
    - `build.ts`: Tambah `buildCompanionBundles()` + `findCompanionFiles()`. Build boot code yang panggil `hydrateComponent()` ke mount point (`widget-root`). Inject script ke `.ui.html` post-build.
    - `server/index.ts`: RouteEntry tambah `companionScripts[]`. `fillTemplate()` render `<script>` via `__COMPANION_SCRIPTS__` placeholder. Pass ke `serveIslandPage`, `serveCSRPage`.
    - `buildHTMLTemplate()`: Tambah placeholder `__COMPANION_SCRIPTS__`.
    - Contoh: `app/hybrid/page.tsx` (SSR-island) + `app/hybrid/_likes.tsx` (widget client). Widget di-hydrate ke `#likes-root`.
    - Hasil: Halaman SSR statis dengan widget interaktif ter-embed. Bundle widget: **2.9 KB**.

 5. **CSR Hydration** — ganti full replace (`root.innerHTML = ''` + `renderComponent`) dengan **hydrate** yang walk existing DOM + VNode tree parallel, attach event listeners via `applyProps`:
    - `vdom.ts`: Tambah `hydrateDOM(node, el, index)` — recursive walk childNodes, cocokin dengan VNode, attach event listeners. Skip createDOM. Text nodes diverifikasi kontennya.
    - `reactivity.ts`: Tambah `hydrate(props)` method di `ComponentInstance` + export `hydrateComponent(fn, props, container)`.
    - `client/index.ts`: Re-export `hydrateComponent`.
    - `build.ts`: Boot code panggil `mod.hydrateComponent(pageDefault, serverProps, root)` — tanpa `innerHTML=''`.
    - Hasil: First-paint ~0ms (pre-rendered HTML langsung tampil), interaktivitas attach tanpa DOM creation. State update tetap pakai `patch()` normal.

### Client stub entry — CSR component gak ikut di-compile ke CSR bundle

**Problem**: `counter.js` (CSR bundle) include kode `like.tsx` padahal udah ada companion bundle `4hruj3zg.js`. Duplikasi kode dan bikin bundle lebih besar.

**Fix**: `buildCSRBundle()` panggil `createClientStubEntry()` yang:
1. Scan source page untuk import statement
2. Resolve import ke absolute path
3. Cek apakah path ada di `csrComponentPaths` (Set dari `prescanAllCompanionFiles`)
4. Kalo iya → ganti import dengan stub `() => null` (file `.ts` terpisah di `.boot/`)
5. Kalo bukan CSR component → rewrite relative path sesuai lokasi stub entry

Boot file import dari stub entry, bukan page asli. Bun.build bundle cuma kode non-CSR.

**File**:
| File | Perubahan |
|------|-----------|
| `Toxiopack/build.ts` | Tambah `csrComponentPaths: Set<string>`, populate di `prescanAllCompanionFiles`. Fungsi baru `createClientStubEntry()`, `resolveImportPath()`. `buildCSRBundle` pake stub entry kalo ada. |

### Fix race condition companion vs CSR page bundle

**Problem**: CSR page bundle (`counter.js`) dan companion bundle (`4hruj3zg.js`) adalah dua modul terpisah yang jalan independen di browser. Execution order tidak bisa dikontrol. Kalau companion keburu duluan:
1. Companion insert LikeButton DOM di antara `<!--*rat-1--><!--/*rat-1-->`
2. DOM bergeser: `div.counter-card` pindah index
3. `hydrateDOM` pake `di += 2` (asumsi selalu 2 comment nodes) → kena `<!--/*rat-1-->` di index baru → counter-card kelewat

**Fix arsitektural — `skipCSRMarkers()` di `vdom.ts`**:
- Ganti semua `if (nodeType === 8) { di += 2 }` dengan `di = skipCSRMarkers(el, di)`
- Fungsi `skipCSRMarkers()` search forward dari posisi saat ini cari end marker `/*rat-` → return index setelahnya
- Robust terhadap apapun yang ada di antara markers (0, 1, atau N elemen)

**4 lokasi diubah di `vdom.ts`**:
| Lokasi | Baris |
|--------|-------|
| `hydrateDOM` — array children | 340 |
| `hydrateDOM` — fragment children | 356 |
| `hydrateDOM` — element children | 388 |
| `reconcileChildren` | 457 |

### Suppress console.log selama CSR pre-render

**Problem**: `console.log("counter di click " + count())` di `app/counter/page.tsx:43` muncul di console server saat `bun run dev`. Ini karena `build.ts:renderCSRComponent()` manggil fungsi CounterPage di server untuk pre-render `.ui.html`. Side-effect seperti `console.log` gak seharusnya muncul di server — CSR component harusnya cuma jalan di browser.

**Fix**: `packages/rat/src/Toxiopack/build.ts` — bungkus pre-render CSR dengan console suppression. Simpan referensi `console.log/warn/error`, ganti dengan `()=>{}`, jalankan pre-render, lalu restore di `finally`.

**File diubah**:
| File | Perubahan |
|------|-----------|
| `Toxiopack/build.ts` | Tambah `savedLog/savedWarn/savedError` di atas try block CSR pre-render, overwrite console methods, restore di `finally` |

### CSS External — Import CSS langsung + extract di build time

**Cara kerja**: User tulis `import './page.css'` di file `.tsx`. Build time `extractPageCSS()` scan source, ambil CSS content, tulis ke `.rat/page/server/css/{outName}.css`. CSS imports dihapus dari source sebelum Bun.build (server bundles bersih). `<link>` di-inject ke HTML.

**Flow per page type**:
- **Static SSR**: `extractPageCSS` → modified source → Bun.build → `buildSSRHtml(html, cssUrl)` → injek `<link>`
- **Island SSR**: `extractPageCSS` → modified → clean build → `cssUrl` masuk route entry → `fillTemplate` render `__STYLES__` → `<link>` di template
- **CSR**: `extractPageCSS` → `stripCSSImports` → `createClientStubEntry` pake source bersih + original file path (buat path resolution) → `buildCSRHtml(html, cssUrl)` → injek `<link>`

**File diubah**:
| File | Perubahan |
|------|-----------|
| `Toxiopack/build.ts` | Tambah `stripCSSImports()`, `extractPageCSS()`. Update `buildStaticPage`, `buildIslandPage`, `buildCSRBundle`: return `cssUrl`, pake modified source tanpa CSS imports. Update `buildCSRHtml`, `buildSSRHtml`: accept `cssUrl`, injek `<link>`. `buildHTMLTemplate`: tambah `__STYLES__`. `createClientStubEntry`: accept optional `source` param. `RouteEntry`: tambah `styles` field. RouteEntries: kumpulin `cssUrl` dari build functions. |
| `server/index.ts` | `RouteEntry`: tambah `styles`. `fillTemplate`: handle `__STYLES__`, inject `<link>`. `serveIslandPage`: pass `styles` ke `fillTemplate`. |
| `Toxiopack/dev.ts` | Watch `.css` files. Saat CSS berubah, trigger rebuild page terkait + HMR reload. |
| `app/counter/page.css` | **BARU** — Static CSS pake CSS custom properties (`--primary`, `--glow`, `--bg`). |
| `app/counter/page.tsx` | Tambah `import "./page.css"`. Hapus `generateStyles()`. Ganti `<style>` dengan inline `style={{ "--primary": ..., "--glow": ..., "--bg": ... }}` di root `div.page`. |

**Output CSS**: `.rat/page/server/css/counter.css` — diserve via `/.rat/page/server/css/counter.css`

**CSS dinamis Counter**: Sebelumnya `generateStyles(colors)` template string dengan interpolasi. Sekarang static `.css` file pake `var(--primary)`. Warna di-set via CSS custom properties di inline `style` attribute root element. Theme switch tinggal ganti nilai custom properties — gak perlu regenerate seluruh CSS.

### CSS External — Semua page pake import CSS (bukan inline `<style>`)

**Problem**: Setiap page punya `const PAGE_STYLES = \`...\`` + `<style>{PAGE_STYLES}</style>`. CSS duplikat, gak reusable, gak bisa di-cache browser.

**Solution**: Semua CSS dipindah ke `app/css/`, masing-masing page import yang diperlukan:

| File CSS | Dipake di |
|----------|-----------|
| `app/css/base.css` | Semua page (reset + navbar) |
| `app/css/home.css` | `/` (app.tsx) |
| `app/css/about.css` | `/about` |
| `app/css/products.css` | `/products` |
| `app/css/hybrid.css` | `/hybrid` |
| `app/css/slug.css` | `/:slug` |
| `app/css/jsx-demo.css` | `/jsx-demo` |
| `app/css/counter.css` | `/counter` |

**IMPORTANT**: Companion component (`app/hybrid/likes.tsx`) tetap pake inline `<style>` — Bun.build di `flushCompanionBundles` gak handle CSS imports. `flushCompanionBundles` strip CSS imports dari companion source biar gak error.

### Fix `<style>` hilang di companion component saat state update

**Problem**: Di `/hybrid`, saat tombol Like di-click, `<style>` element di dalam komponen ilang dari DOM (`querySelector('.like-widget style')` return null).

**Akar masalah**: `<style>` adalah HTML raw text element. `createDOM()` pake `appendChild(textNode)` untuk set konten CSS. Saat `reconcileChildren()` di `patch()` nanganin perubahan children dari `[button, style]` ke `[button, span, style]`, element `<style>` baru yang dibuat di `createDOM()` gagal nempel di DOM.

**Fix 3 file**:

| File | Perubahan |
|------|-----------|
| `core/vdom.ts` | `createDOM()` — `<style>` dan `<script>` pake `el.textContent` langsung (bukan `appendChild(textNode)`). `type === "style" || type === "script"` early return. |
| `core/reactivity.ts` | `update()` & `render()` — patch LIVE DOM langsung (cari index `startMarker` → `patch(parent, newVNode, currentVNode, idx+1)`). Gak pake `unsyncFromMarkers/syncToMarkers` yang detach/attach hidden container. |
| `core/reactivity.ts` | `update()` — save `style.innerHTML` sebelum patch, restore dengan `appendChild` kalo `<style>` ilang setelah patch (safety net). |

**Before (broken)**:
```
update():
  unsyncFromMarkers() → pindahin DOM ke hidden container
  patch(container, ...) → patch di hidden
  syncToMarkers() → pindahin balik
  → <style> ilang
```

**After (fixed)**:
```
update():
  simpan styleHTML
  patch(liveParent, newVNode, currentVNode, markerIndex+1) → patch langsung di live DOM
  kalo <style> ilang → restore dari styleHTML
  → <style> aman
```

### CSRF refresh before each submit + SPA navigation fixes (24 Mei 2026)

**Problem 1 — CSRF token stale**: `useForm` fetch CSRF token ONCE di mount. Kalo token expire (default session), form submit gagal 403.

**Fix**: `useForm` fetch token FRESH setiap kali `onSubmit()` dipanggil, bukan di mount.
- `packages/client/form.ts`: Hapus `initCsrf()` dari constructor. Panggil `fetchCsrfToken()` di awal `onSubmit()`.
- `app/api/csrf-token.ts`: **BARU** — API route `GET /api/csrf-token` return `{ token }`.
- `app/pages/form/page.tsx`: Button disabled kalo `pending()`.

**Problem 2 — CSRF script di-recreate via DOM saat SPA navigation**: `handleNavigation()` di `client/index.ts` loop semua `<script>` dari HTML baru dan `appendChild` ke body. Script `window.__RAT_CSRF_TOKEN__ = "..."` dianggap inline script baru → di-append ulang → token di-reset ke nilai OLD (dari HTML hasil fetch, bukan nilai fresh).

**Fix**:
- Skip regex: `text.match(/window\.__RAT_(MODULE|PAGE|SERVER_PROPS|CSRF_TOKEN)__\s*=/)` → inline script yang cuma set global variable gak di-re-execute
- Extract value: Sebelum skip, regex extract `CSRF_TOKEN` value dan set ke `window.__RAT_CSRF_TOKEN__`

**Problem 3 — CSR page state gak work setelah SPA navigation**: ES module cache. Saat SPA navigation ke CSR page, inline script `import('/.rat/page/client/xxx.js')` di-re-execute. Tapi modulnya SUDAH di-cache dari kunjungan pertama. Top-level boot code (yg panggil `hydrateComponent`) gak jalan lagi. Counter tetap 0, events gak attach.

**Fix 3 changes**:

1. `packages/client/index.ts:handleNavigation()` — Tambah hydration block setelah script loop:
```typescript
if (entry?.type === "csr") {
  const moduleUrl = entry.file_client?.js ?? `.rat/page/client/${entry.page}.js`
  const pageMod = await import("/" + moduleUrl)
  const clientMod = await import("/__rat__/client.js")
  root.removeAttribute("data-rat-hydrated")
  clientMod.hydrateComponent(pageMod.default, serverProps, root)
}
```

2. `packages/client/reactivity.ts:hydrateComponent()` — Tambah data attribute guard:
```typescript
if (container.getAttribute("data-rat-hydrated") === "true") return null
// ... hydrate ...
container.setAttribute("data-rat-hydrated", "true")
```
Mencegah double hydration saat boot script di HTML juga jalan (first SPA navigation).

$flow:
```
**Root cause entry `undefined`**: `URLPattern` gagal match route (mungkin browser issue atau init timing). Akibat: CSR hydration block gak pernah jalan → counter gak terhydrasi pas re-visit.

**Fix**: Ganti deteksi CSR dari `entry?.type === "csr"` ke `w.__RAT_MODULE__` (dari globals extraction). Reset `__RAT_MODULE__` tiap navigasi biar gak stale dari page sebelumnya.

**Fix `data-rat-hydrated` stale**: Hapus flag SEBELUM script loop + SEBELUM explicit hydration. `hydrateComponent` cek flag internal:
- First SPA visit: boot code (module eval) set flag → explicit hydration skip
- Re-visit: module cached → boot code gak jalan → flag gak ada → explicit hydration jalan

$flow:
```
handleNavigation(path):
  reset __RAT_MODULE__ = ''
  fetch() → parse HTML
  swap #rat-root content
  extract globals → __RAT_MODULE__ di-set (kalo CSR page)
  re-execute scripts (boot script import module)
  removeAttribute("data-rat-hydrated")
  if (__RAT_MODULE__):
    import(page module)
    import(client runtime)
    hydrateComponent(default, serverProps, root)
      └─ cek data-rat-hydrated:
           ├─ set → skip (boot code udah hydrasi di first visit)
           └─ unset → hydrasi + set flag (re-visit, module cached)
```
```

## Custom Rules

<!-- Aturan custom ditambah/dihapus via command. JANGAN diedit manual. -->


## Catatan

- Kalau mau nambah fitur, TANYA DULU sebelum koding
- Jangan push/commit tanpa izin
- Pakai bahasa Indonesia
