// ============================================================
// RAT FRAMEWORK - Build System
// Compiles pages + client runtime → .rat/
// Structure:
//   .rat/
//     index.html                ← HTML shell template
//     router.js                 ← Route definitions
//     client.js                 ← Client runtime
//     page/server/html/         ← Pre-rendered .ui.html files
//     page/server/javascript/   ← Server JS bundles

// Colors
const C = {
  gr: "\x1b[90m",
  cy: "\x1b[36m",
  gn: "\x1b[32m",
  ye: "\x1b[33m",
  rd: "\x1b[31m",
  b: "\x1b[1m",
  d: "\x1b[2m",
  re: "\x1b[0m",
}

function logv(silent: boolean | undefined, ...args: any[]) { if (!silent) console.log(...args) }
//     page/client/              ← CSR page bundles
//     page/components/          ← Client companion widget bundles
//     server/api/               ← API route bundles
// ============================================================

import { resolve, join, relative, sep, dirname, basename, extname } from "path"
import { createRequire } from "module"
import { existsSync, readdirSync, statSync, mkdirSync, writeFileSync, unlinkSync, rmdirSync, readFileSync, symlinkSync, copyFileSync } from "fs"
import type { PageMetadata, SSRContext, ComponentContext, ComponentFn, Props, VNode, IconsConfig } from "../typescript/types"
import type { BunPlugin } from "bun"
import { h, renderToString, clearCSRResults, getCSRResults, setCSRPageContext } from "../client/vdom"
import { setCurrentContext, getCurrentContext } from "../client/reactivity"
import { analyzePageSource } from "./analyze"

const cwd = process.cwd()

function ratIconPlugin(): BunPlugin {
  const iconDir = join(cwd, "packages/icon/src")
  const iconIndex = join(iconDir, "index.ts")
  const iconIcon = join(iconDir, "icon.tsx")
  const iconIcons = join(iconDir, "icons.tsx")
  return {
    name: "rat-icon",
    setup(build) {
      build.onResolve({ filter: /^rat-icon$/ }, () => ({ path: iconIndex }))
      build.onResolve({ filter: /^rat-icon\/icon$/ }, () => ({ path: iconIcon }))
      build.onResolve({ filter: /^rat-icon\/icons$/ }, () => ({ path: iconIcons }))
    },
  }
}

// Bun on Windows doesn't create workspace symlinks for packages/icon (rat-icon).
// Create a junction so both runtime import() and Bun.build() can resolve it.
function ensureRatIconJunction(): void {
  if (process.platform !== "win32") return
  const target = join(cwd, "packages/icon")
  const link = join(cwd, "node_modules", "rat-icon")
  if (existsSync(link)) {
    try { const s = statSync(link); if (s.isDirectory()) return } catch {}
  }
  try { symlinkSync(target, link, "junction") } catch {}
}


export interface BuildOptions {
  outDir?: string
  pagesDir?: string
  apiDir?: string
  minify?: boolean
  sourcemap?: boolean
  hmrPort?: number
  changedFiles?: string[]
  transformCSS?: (css: string, filePath: string) => string | Promise<string>
  icons?: IconsConfig
  silent?: boolean
  port?: number
  host?: string
}

// Module-level build cache for partial rebuilds
const _builtFiles = new Set<string>()

// Clear Bun's module cache so dynamic import() gets fresh code
function clearModuleCache(file: string): void {
  if (typeof require !== 'undefined' && require.cache) {
    const keys = [file, resolve(file), file.replace(/\\/g, '/')]
    for (const k of keys) {
      delete require.cache[k]
    }
  }
}

async function importFresh(file: string): Promise<any> {
  clearModuleCache(file)
  return import(file)
}

export async function build(options: BuildOptions = {}): Promise<void> {
  ensureRatIconJunction()
  const outDir = resolve(process.cwd(), options.outDir ?? ".rat")
  const pagesDir = resolve(process.cwd(), options.pagesDir ?? "app/pages")
  const apiDir = resolve(process.cwd(), options.apiDir ?? "app/api")
  const minify = options.minify ?? true
  const sourcemap = options.sourcemap ?? false

  const isPartial = options.changedFiles !== undefined
  const changedSet = isPartial ? new Set(options.changedFiles) : null

  // Clean .rat/ on full rebuild
  if (!isPartial) {
    const rmDir = (dir: string) => {
      try {
        for (const entry of readdirSync(dir)) {
          const full = join(dir, entry)
          if (statSync(full).isDirectory()) rmDir(full)
          else unlinkSync(full)
        }
        rmdirSync(dir)
      } catch {}
    }
    if (existsSync(outDir)) rmDir(outDir)
  }

  // If .rat/ is missing (deleted during dev), do full rebuild
  const indexHtmlPath = join(outDir, "index.html")
  if (isPartial && !existsSync(indexHtmlPath)) {
    logv(options.silent, `  .rat/ output missing — full rebuild`)
    return build({ ...options, changedFiles: undefined })
  }

  // pages found → build starts

  mkdirSync(outDir, { recursive: true })

  // ── 1. Find all pages ──────────────────────────────────────
  const rawPageFiles = findFiles(pagesDir, /\.(ts|tsx|js|jsx)$/)

  // Folder-based routing only: **/page.tsx → route, app/app.tsx → /
  // Flat files (e.g. /app/foo.tsx) are NOT routes
  const pageMap = new Map<string, { file: string; outName: string; routeRel: string; isFolderPage: boolean }>()
  for (const file of rawPageFiles) {
    let rel = relative(pagesDir, file).replace(/\.(ts|tsx|js|jsx)$/, "").split(sep).join("/")

    // app/app.tsx → home page (/)
    if (rel === "app") {
      pageMap.set("/", { file, outName: "index", routeRel: "", isFolderPage: false })
      continue
    }

    // Only **/page.tsx files are valid routes
    if (!rel.endsWith("/page")) continue

    const routeRel = rel.slice(0, -5) // "about/page" → "about"
    const routePath = routePathFromRel(routeRel)
    const outName = (routeRel || "index").replace(/\[/g, "_").replace(/\]/g, "_").replace(/[/\\]/g, "_")

    pageMap.set(routePath, { file, outName, routeRel, isFolderPage: true })
  }

  const routeEntries: RouteEntry[] = []

  // ── 2. Pre-scan all companion components ────────────────────
  await prescanAllCompanionFiles(pagesDir)

  // ── 3. Build pages ─────────────────────────────────────────
  if (pageMap.size > 0) {
    mkdirSync(join(outDir, "page/server/html"), { recursive: true })
    mkdirSync(join(outDir, "page/server/javascript"), { recursive: true })
    mkdirSync(join(outDir, "page/client"), { recursive: true })
    mkdirSync(join(outDir, "page/components"), { recursive: true })

    for (const [routePath, { file, outName, routeRel, isFolderPage }] of pageMap) {
      // Partial rebuild: skip files that haven't changed and were previously built
      if (isPartial && changedSet && !changedSet.has(file) && _builtFiles.has(file)) {
        // Need route entry even for skipped pages
        try {
          const mod = await import(file)
          routeEntries.push({
            path: routePath,
            page: outName,
            type: mod.csr === true ? "csr" : (mod.getServerProps ? "ssr-island" : "ssr-static"),
            file_client: mod.csr === true ? { js: `.rat/page/client/${outName}.js` } : undefined,
            metadata: mod.metadata ?? {},
          })
        } catch {
          // Silent skip — page might be gone
        }
        continue
      }
      _builtFiles.add(file)

      const rel = routeRel ? routeRel + (isFolderPage ? "/page" : "") : "app"

      // ── Find layouts ──────────────────────────────────────
      const layoutFiles = findLayouts(file, pagesDir)

      // Detect CSR/SSR + metadata by importing the source
      let isCSR = false
      let metadata: PageMetadata = {}
      let componentFn: any = null
      let getServerPropsFn: any = null
      try {
        const mod = await importFresh(file)
        isCSR = mod.csr === true
        metadata = mod.metadata ?? {}
        componentFn = mod.default
        getServerPropsFn = mod.getServerProps
      } catch (err) {
        console.error(`  ✗ Failed to load ${rel}:`, err)
        continue
      }

      // ── Wrap component with layouts ────────────────────────
      if (layoutFiles.length > 0) {
        const layoutMods = await Promise.all(layoutFiles.map(f => importFresh(f)))
        const origFn = componentFn
        const pagePath = routePath
        componentFn = function (props: any) {
          let content = h(origFn, props)
          for (let i = layoutFiles.length - 1; i >= 0; i--) {
            content = h(layoutMods[i].default, { children: content, metadata: metadata ?? {}, params: props.params ?? {}, path: pagePath })
          }
          return content
        }
      }

      // ── Setup CSR components: import companion _*.tsx, set fn.csr ──
      await setupCSRComponents(file)
      clearCSRResults()

      let analysis: any = null
      if (!isCSR) {
        analysis = analyzePageSource(file)
        // Merge layout side-effect code
        for (const lf of layoutFiles) {
          const la = analyzePageSource(lf)
          if (la.sideEffect.code) {
            analysis.sideEffect.code += "\n" + la.sideEffect.code
          }
        }
      }

      let cssUrl: string | null = null

      if (isCSR) {
        // ── CSR page: build browser bundle + pre-render HTML ──
        cssUrl = await buildCSRBundle(file, outDir, outName, minify, sourcemap, options.transformCSS, layoutFiles)

        // Pre-render static HTML untuk first-paint cepat
        if (componentFn) {
          const savedLog = console.log
          const savedWarn = console.warn
          const savedError = console.error
          console.log = () => {}
          console.warn = () => {}
          console.error = () => {}
          try {
            const prev = getCurrentContext()
            const dummyCtx: ComponentContext = {
              states: [], effects: [], stateIndex: 0, effectIndex: 0, element: null as any, dirty: false,
            }
            setCurrentContext(dummyCtx)
            const vnode = componentFn({})
            setCSRPageContext(true)
            const html = renderToString(vnode as any)
            setCSRPageContext(false)
            setCurrentContext(prev)
            const fullHtml = isFullHtmlDoc(html)
              ? injectFrameworkIntoHtml(html, { cssUrl, hmrPort: options.hmrPort, icons: options.icons, serverProps: { path: routePath }, pagePath: routePath, moduleUrl: `.rat/page/client/${outName}.js` })
              : buildCSRHtml(metadata, html, routePath, `.rat/page/client/${outName}.js`, options.hmrPort, cssUrl, options.icons, { path: routePath })
            writeFileSafe(join(outDir, `page/server/html/${outName}.ui.html`), fullHtml)
          } catch {
            // Pre-render gagal — fallback ke template kosong
          } finally {
            console.log = savedLog
            console.warn = savedWarn
            console.error = savedError
          }
        }

        logv(options.silent, `${C.gn}  ✓ ${C.re}${rel}`)
      } else {
        // ── SSR page: static or island ────────────────────
        const isIsland = analysis.hasGetServerProps || analysis.isAsync

        if (isIsland) {
          cssUrl = await buildIslandPage(file, outDir, outName, componentFn, getServerPropsFn, metadata, minify, sourcemap, options.transformCSS, layoutFiles)
          logv(options.silent, `${C.gn}  ✓ ${C.re}${rel}`)
        } else {
          cssUrl = await buildStaticPage(file, outDir, outName, componentFn, metadata, analysis, minify, sourcemap, options.hmrPort, options.transformCSS, options.icons, layoutFiles)
          logv(options.silent, `${C.gn}  ✓ ${C.re}${rel}`)
        }
      }

      // ── Process CSR component results ─────────────────────
      const csrResults = getCSRResults()
      const companionScripts = collectCSRResults(csrResults, outDir)

      // Post-process .ui.html: inject companion scripts
      if (companionScripts.length > 0) {
        const uiHtmlPath = join(outDir, `page/server/html/${outName}.ui.html`)
        if (existsSync(uiHtmlPath)) {
          let html = readFileSync(uiHtmlPath, "utf-8")
          for (const url of companionScripts) {
            html = html.replace("</body>", `    <script type="module" src="/${url}"></script>\n  </body>`)
          }
          writeFileSync(uiHtmlPath, html, "utf-8")
        }
      }

      const styles = cssUrl ? [`.rat/page/server/css/${cssUrl}.css`] : undefined
      routeEntries.push({
        path: routePath,
        page: outName,
        type: isCSR ? "csr" : (analysis.hasGetServerProps || analysis.isAsync ? "ssr-island" : "ssr-static"),
        ...(isCSR ? { file_client: { js: `.rat/page/client/${outName}.js` } } : {}),
        metadata,
        companionScripts: companionScripts.length > 0 ? companionScripts.map((s: string) => `/${s}`) : undefined,
        serverFile: isCSR ? undefined : file,
        styles,
      })
    }
  }

  // ── 3. Build companion bundles (once per unique component) ─────
  await flushCompanionBundles(outDir, options.minify ?? true, options.sourcemap ?? false)

  // ── 4. Generate router.js ──────────────────────────────────
  const routerCode = `export const routes = ${JSON.stringify(routeEntries, null, 2)};\n`
  writeFileSync(join(outDir, "router.js"), routerCode, "utf-8")

  // ── 4. Generate index.html ─────────────────────────────────
  writeFileSync(join(outDir, "index.html"), buildHTMLTemplate(options.hmrPort, options.icons), "utf-8")

  // ── 5. Bundle client runtime → .rat/client.js ─────────────
  const clientSrc = join(process.cwd(), "packages/client/index.ts")
  if (existsSync(clientSrc)) {
    const clientResult = await Bun.build({
      entrypoints: [clientSrc],
      outdir: outDir,
      naming: "client.js",
      target: "browser",
      format: "esm",
      minify,
      sourcemap: "none",
      plugins: [ratIconPlugin()],
    })
    if (!clientResult.success) {
      console.error("  ✗ Failed to build client runtime:")
      for (const log of clientResult.logs) console.error(log)
    }
  }

  // ── 5b. Copy iconify-icon.min.js to .rat/ ────────────────
  const iconifySrc = join(process.cwd(), "public", "iconify-icon.min.js")
  if (existsSync(iconifySrc)) {
    try { copyFileSync(iconifySrc, join(outDir, "iconify-icon.min.js")) } catch {}
  }

  // ── 6. Build API route bundles (server) ───────────────────
  let apiCount = 0
  const apiFiles = findFiles(apiDir, /\.(ts|js)$/)
  if (apiFiles.length > 0) {
    mkdirSync(join(outDir, "server/api"), { recursive: true })
    for (const file of apiFiles) {
      const rel = relative(apiDir, file).replace(/\.(ts|js)$/, "").split(sep).join("/")
      const outName = rel || "index"
      const result = await Bun.build({
        entrypoints: [file],
        outdir: join(outDir, "server/api"),
        naming: `${outName}.server.js`,
        target: "bun",
        format: "esm",
        minify,
        sourcemap: "none",
        plugins: [ratIconPlugin()],
      })
      if (result.success) {
        apiCount++
        logv(options.silent, `${C.gn}  ✓ ${C.re}api/${rel}`)
      }
    }
  }

  // ── 7. Generate offline icon bundle ────────────────────────
  if (options.icons?.offline && options.icons.collections?.length) {
    await generateOfflineIconsBundle(outDir, pagesDir, options.icons.collections, options.icons.fallback === false)
  }

  // ── 8. Generate standalone server (production only) ────────
  if (!isPartial && !options.hmrPort) {
    await generateStandaloneServer(outDir, options)
  }

  // ── 9. Cleanup ────────────────────────────────────────────────
  const cacheDir = join(outDir, ".boot")
  if (existsSync(cacheDir)) {
    const rmDir = (dir: string) => {
      for (const entry of readdirSync(dir)) {
        const full = join(dir, entry)
        if (statSync(full).isDirectory()) rmDir(full)
        else unlinkSync(full)
      }
      rmdirSync(dir)
    }
    try { rmDir(cacheDir) } catch { /* ignore */ }
  }

  const relOut = relative(process.cwd(), outDir)
  const pageCount = pageMap.size
  const total = pageCount + apiCount
  logv(options.silent, `  ${C.gr}${total} artifacts (${pageCount} pages, ${apiCount} API routes) → ${relOut}/${C.re}`)
}

// ── Layout System ────────────────────────────────────────────

function findLayouts(pageFile: string, pagesDir: string): string[] {
  const layouts: string[] = []
  let dir = dirname(pageFile)
  while (true) {
    const layoutFile = join(dir, "layout.tsx")
    if (existsSync(layoutFile)) layouts.push(layoutFile)
    if (dir === pagesDir) break
    const parent = dirname(dir)
    if (parent === dir) break
    dir = parent
  }
  return layouts.reverse()
}

function writeStrippedSource(srcFile: string, outFile: string): void {
  const src = readFileSync(srcFile, "utf-8")
  writeFileSync(outFile, resolveRelativeImports(stripCSSImports(src), srcFile), "utf-8")
}

function generateLayoutWrapper(
  strippedPage: string,
  strippedLayouts: string[],
): string {
  const dir = dirname(strippedPage)
  const wrapperFile = join(dir, basename(strippedPage).replace(".page.tsx", ".wrapper.tsx"))
  const pageRel = basename(strippedPage).replace(/\.tsx$/, "")
  const lines = [`import { h } from "rat"`, `import * as _P from "./${pageRel}"`]
  for (let i = 0; i < strippedLayouts.length; i++) {
    const rel = basename(strippedLayouts[i]).replace(/\.tsx$/, "")
    lines.push(`import _L${i} from "./${rel}"`)
  }
  let inner = `_P.default(p)`
  for (let i = strippedLayouts.length - 1; i >= 0; i--) {
    inner = `_L${i}({ children: ${inner}, metadata: _P.metadata ?? {}, params: p.params ?? {}, path: p.path ?? "" })`
  }
  lines.push(
    ``,
    `export default function _W(p: any) { return ${inner} }`,
    `export const metadata = _P.metadata`,
    `export const csr = _P.csr`,
    `export const getServerProps = _P.getServerProps`,
  )
  writeFileSafe(wrapperFile, lines.join("\n"))
  return wrapperFile
}

// ── SSR (Static): pre-render HTML + side-effect-only JS ─────

async function buildStaticPage(
  file: string,
  outDir: string,
  outName: string,
  componentFn: any,
  metadata: PageMetadata,
  analysis: any,
  minify: boolean,
  sourcemap: boolean,
  hmrPort?: number,
  transformCSS?: (css: string, filePath: string) => string | Promise<string>,
  icons?: IconsConfig,
  layoutFiles: string[] = [],
): Promise<string | null> {
  // 0. Extract CSS imports from page + layouts
  const { cssUrl } = await extractPageCSS([file, ...layoutFiles], outDir, outName, transformCSS)

  // 1. Create entry file (wrapper or stripped original)
  const cacheDir = join(outDir, ".boot")
  mkdirSync(cacheDir, { recursive: true })

  let entryFile: string
  if (layoutFiles.length > 0) {
    const pageStripped = join(cacheDir, `${outName}.page.tsx`)
    writeStrippedSource(file, pageStripped)
    const layoutStripped: string[] = []
    for (let i = 0; i < layoutFiles.length; i++) {
      const ls = join(cacheDir, `${outName}_L${i}.tsx`)
      writeStrippedSource(layoutFiles[i], ls)
      layoutStripped.push(ls)
    }
    entryFile = generateLayoutWrapper(pageStripped, layoutStripped)
  } else {
    const source = readFileSync(file, "utf-8")
    entryFile = join(cacheDir, `${outName}.no-css.tsx`)
    writeFileSync(entryFile, resolveRelativeImports(stripCSSImports(source), file), "utf-8")
  }

  // 2. Bundle the full module temporarily to resolve imports + transpile
  const serverResult = await Bun.build({
    entrypoints: [entryFile],
    outdir: cacheDir,
    naming: `${outName}.ssr.bundle.js`,
    target: "bun",
    format: "esm",
    minify: false,
    sourcemap: "none",
  })
  if (!serverResult.success) {
    for (const log of serverResult.logs) console.error(log)
    return cssUrl
  }

  // 3. Pre-render using source function (preserves fn.csr for CSR detection)
  try {
    if (typeof componentFn === "function") {
      const vnode = componentFn({})
      const html = renderToString(vnode as any)
      const fullHtml = isFullHtmlDoc(html)
        ? injectFrameworkIntoHtml(html, { cssUrl, hmrPort, icons })
        : buildSSRHtml(metadata, {}, html, cssUrl, hmrPort, icons)
      writeFileSafe(join(outDir, `page/server/html/${outName}.ui.html`), fullHtml)
    }
  } catch (err) {
    console.error(`  ✗ Pre-render ${outName} failed:`, (err as Error).message?.slice(0, 120))
  }

  // 4. Write the side-effect-only JS file
  const sideEffectCode = analysis?.sideEffect?.code ?? ""
  const indentedCode = sideEffectCode
    .split("\n")
    .map((l: string) => "  " + l)
    .join("\n")

  const serverCode = `// Generated by Rat Build — Static SSR
export function runSideEffects() {
${indentedCode || "  // no side effects"}
}
`
  writeFileSafe(join(outDir, `page/server/javascript/${outName}.js`), serverCode)

  // 5. Client stub
  const clientCode = `export const metadata = ${JSON.stringify(metadata)};
export const csr = false;
export default {};
`
  writeFileSafe(join(outDir, `page/client/${outName}.js`), clientCode)

  return cssUrl
}

// ── SSR (Island): full module + runtime render ───────────────

async function buildIslandPage(
  file: string,
  outDir: string,
  outName: string,
  componentFn: any,
  getServerPropsFn: any,
  metadata: PageMetadata,
  minify: boolean,
  sourcemap: boolean,
  transformCSS?: (css: string, filePath: string) => string | Promise<string>,
  layoutFiles: string[] = [],
): Promise<string | null> {
  // 0. Extract CSS imports from page + layouts
  const { cssUrl } = await extractPageCSS([file, ...layoutFiles], outDir, outName, transformCSS)

  // 1. Pre-render using source functions (preserves fn.csr for CSR detection)
  try {
    let serverProps: Record<string, any> = {}
    if (typeof getServerPropsFn === "function") {
      const ctx: SSRContext = {
        url: "/" + outName,
        params: {},
        query: {},
        headers: {},
      }
      serverProps = await getServerPropsFn(ctx)
    }
    const vnode = componentFn({ ...serverProps })
    renderToString(vnode as any)
  } catch {
    // Skip — island pages re-render at request time
  }

  // 2. Create stub entry that replaces companion imports with stubs
  const stubEntry = createServerStubEntry(file, outDir, outName)

  // 3. Build entry (wrapper or stripped original)
  const cacheDir = join(outDir, ".boot")
  mkdirSync(cacheDir, { recursive: true })

  let buildEntry: string
  if (layoutFiles.length > 0) {
    const pageStripped = join(cacheDir, `${outName}.page.tsx`)
    writeStrippedSource(stubEntry ?? file, pageStripped)
    const layoutStripped: string[] = []
    for (let i = 0; i < layoutFiles.length; i++) {
      const ls = join(cacheDir, `${outName}_L${i}.tsx`)
      writeStrippedSource(layoutFiles[i], ls)
      layoutStripped.push(ls)
    }
    buildEntry = generateLayoutWrapper(pageStripped, layoutStripped)
  } else {
    const source = readFileSync(stubEntry ?? file, "utf-8")
    buildEntry = join(cacheDir, `${outName}.build.tsx`)
    writeFileSync(buildEntry, stripCSSImports(source), "utf-8")
  }

  // 4. Bundle the build entry
  const serverResult = await Bun.build({
    entrypoints: [buildEntry],
    outdir: join(outDir, "page/server/javascript"),
    naming: `${outName}.js`,
    target: "bun",
    format: "esm",
    minify,
    sourcemap: "none",
    external: ["rat", "rat/jsx-runtime", "rat/jsx-dev-runtime"],
    plugins: [ratIconPlugin()],
  })
  if (!serverResult.success) {
    for (const log of serverResult.logs) console.error(log)
    return cssUrl
  }

  // 5. Client stub
  const clientCode = `export const metadata = ${JSON.stringify(metadata)};
export const csr = false;
export default {};
`
  writeFileSafe(join(outDir, `page/client/${outName}.js`), clientCode)

  return cssUrl
}

function createServerStubEntry(pageFile: string, outDir: string, outName: string): string | null {
  const companions = findCompanionFiles(pageFile)
  if (companions.length === 0) return null

  let source = readFileSync(pageFile, "utf-8")

  for (const compFile of companions) {
    const baseName = basename(compFile).replace(/\.(tsx|ts)$/, "")
    const stubName = `_stub_${baseName.replace(/^_/, "")}`

    const stubContent = `const CSR_Stub = () => null;\nCSR_Stub.csr = true;\nexport default CSR_Stub;`
    const stubPath = join(outDir, ".boot", `${stubName}.ts`)
    mkdirSync(join(outDir, ".boot"), { recursive: true })
    writeFileSync(stubPath, stubContent, "utf-8")

    // Replace import specifier: from "./_likes" or from "./_likes.tsx"
    source = source.replace(
      new RegExp(`from\\s+["']\\./${escapeRegex(baseName)}(?:\\.(?:tsx|ts))?["']`, "g"),
      `from "./${stubName}"`,
    )
  }

  const entryPath = join(outDir, ".boot", `${outName}.server.entry.tsx`)
  writeFileSync(entryPath, source, "utf-8")
  return entryPath
}

function createClientStubEntry(pageFile: string, outDir: string, outName: string, source?: string): string | null {
  if (csrComponentPaths.size === 0) return null

  const pageDir = dirname(pageFile)
  const stubEntryDir = join(outDir, ".boot")
  const extensions = ['.tsx', '.ts', '.jsx', '.js']
  if (source === undefined) source = readFileSync(pageFile, "utf-8")

  const importRegex = /from\s+['"]([^'"]+)['"]/g
  source = source.replace(importRegex, (fullMatch: string, specifier: string) => {
    if (!specifier.startsWith('./') && !specifier.startsWith('../')) return fullMatch

    const resolved = resolveImportPath(pageDir, specifier, extensions)
    if (!resolved) return fullMatch

    if (csrComponentPaths.has(resolved)) {
      const baseName = basename(resolved).replace(/\.(tsx|ts)$/, "")
      const stubName = `_client_stub_${baseName.replace(/^_/, "")}`
      const stubPath = join(stubEntryDir, `${stubName}.ts`)
      mkdirSync(stubEntryDir, { recursive: true })
      if (!existsSync(stubPath)) {
        writeFileSync(stubPath, `const CSR_Stub = () => null;\nCSR_Stub.csr = true;\nexport default CSR_Stub;`, "utf-8")
      }

      const rel = relative(stubEntryDir, stubPath).replace(/\\/g, "/").replace(/\.ts$/, "")
      return `from "./${rel}"`
    }

    // Non-CSR import: rewrite relative path for new file location
    const withoutExt = resolved.replace(/\.(tsx|ts|jsx|js)$/, "")
    const rel = relative(stubEntryDir, withoutExt).replace(/\\/g, "/")
    const importPath = rel.startsWith(".") ? rel : "./" + rel
    return `from "${importPath}"`
  })

  const entryPath = join(stubEntryDir, `${outName}.client.entry.tsx`)
  writeFileSync(entryPath, source, "utf-8")
  return entryPath
}

function resolveImportPath(baseDir: string, specifier: string, extensions: string[]): string | null {
  const base = resolve(baseDir, specifier)
  if (existsSync(base) && statSync(base).isFile()) return base

  for (const ext of extensions) {
    const p = base + ext
    if (existsSync(p) && statSync(p).isFile()) return p
  }

  for (const ext of extensions) {
    const p = join(base, `index${ext}`)
    if (existsSync(p) && statSync(p).isFile()) return p
  }

  return null
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

function escHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
}

function buildCSRHtml(metadata: PageMetadata, html: string, pagePath: string, moduleUrl: string, hmrPort?: number, cssUrl?: string | null, icons?: IconsConfig, serverProps?: Record<string, any>): string {
  const hmrScript = hmrPort
    ? `\n    <script>(function(){var c=function(){var w=new WebSocket("ws://"+location.host+"/__hmr");w.onmessage=function(e){if(e.data==="reload")location.reload()};w.onclose=function(){setTimeout(c,500)}};c()})()<\/script>`
    : ""
  const styleLink = cssUrl ? `    <link rel="stylesheet" href="/.rat/page/server/css/${cssUrl}.css">` : ""
  const title = escHtml(metadata.title ?? "Rat App")
  const desc = metadata.description ? escHtml(metadata.description) : null
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title}</title>
    ${desc ? `<meta name="description" content="${desc}">` : ""}
    ${styleLink}
    ${buildIconifyScript(icons)}
    <script type="importmap">
{
  "imports": {
    "rat": "/__rat__/client.js",
    "rat/jsx-runtime": "/__rat__/client.js",
    "rat/jsx-dev-runtime": "/__rat__/client.js"
  }
}
    </script>
    <script>window.__RAT_SERVER_PROPS__ = ${JSON.stringify(serverProps ?? {})};</script>
    <script>window.__RAT_PAGE__ = "${pagePath}";</script>
    <script>window.__RAT_MODULE__ = "${moduleUrl}";</script>
  </head>
  <body>
    <div id="rat-root">${html}</div>
    <script type="module" src="/__rat__/client.js"></script>
    <script>if(window.__RAT_MODULE__){import('/'+window.__RAT_MODULE__)}</script>${hmrScript}
  </body>
</html>`
}

function buildSSRHtml(metadata: PageMetadata, serverProps: Record<string, any>, html: string, cssUrl?: string | null, hmrPort?: number, icons?: IconsConfig): string {
  const hmrScript = hmrPort
    ? `\n    <script>(function(){var c=function(){var w=new WebSocket("ws://"+location.host+"/__hmr");w.onmessage=function(e){if(e.data==="reload")location.reload()};w.onclose=function(){setTimeout(c,500)}};c()})()<\/script>`
    : ""
  const styleLink = cssUrl ? `    <link rel="stylesheet" href="/.rat/page/server/css/${cssUrl}.css">` : ""
  const title = escHtml(metadata.title ?? "Rat App")
  const desc = metadata.description ? escHtml(metadata.description) : null
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title}</title>
    ${desc ? `<meta name="description" content="${desc}">` : ""}
    ${styleLink}
    ${buildIconifyScript(icons)}
    <script>window.__RAT_SERVER_PROPS__ = ${JSON.stringify(serverProps)};</script>
  </head>
  <body>
    <div id="rat-root">${html}</div>
    <script type="module" src="/__rat__/client.js"></script>
    ${hmrScript}
  </body>
</html>`
}

// ── CSR: build browser bundle with auto-mount wrapper ─────

async function buildCSRBundle(
  file: string,
  outDir: string,
  outName: string,
  minify: boolean,
  sourcemap: boolean,
  transformCSS?: (css: string, filePath: string) => string | Promise<string>,
  layoutFiles: string[] = [],
): Promise<string | null> {
  // 0. Extract CSS imports from page + layouts
  const { cssUrl } = await extractPageCSS([file, ...layoutFiles], outDir, outName, transformCSS)

  const cacheDir = join(outDir, ".boot")
  mkdirSync(cacheDir, { recursive: true })

  let bootPath: string
  if (layoutFiles.length > 0) {
    // Stripped page + layouts, generate wrapper
    const pageStripped = join(cacheDir, `${outName}.page.tsx`)
    writeStrippedSource(file, pageStripped)
    const layoutStripped: string[] = []
    for (let i = 0; i < layoutFiles.length; i++) {
      const ls = join(cacheDir, `${outName}_L${i}.tsx`)
      writeStrippedSource(layoutFiles[i], ls)
      layoutStripped.push(ls)
    }
    const wrapperFile = generateLayoutWrapper(pageStripped, layoutStripped)
    bootPath = join(cacheDir, `${outName}.boot.ts`)
    const bootCode = [
      `      import pageDefault, { csr, metadata, getServerProps } from "./${basename(wrapperFile).replace(/\.tsx$/, "")}";`,
      `export default pageDefault;`,
      `export { csr, metadata, getServerProps };`,
      `if (typeof window !== 'undefined' && csr === true) {`,
      `  import("/__rat__/client.js").then(mod => {`,
      `    const root = document.getElementById('rat-root');`,
      `    if (root) {`,
      `      const serverProps = window.__RAT_SERVER_PROPS__ || {};`,
      `      mod.hydrateComponent(pageDefault, serverProps, root);`,
      `    }`,
      `  });`,
      `}`,
    ].join("\n")
    writeFileSync(bootPath, bootCode, "utf-8")
  } else {
    // Strip CSS imports from original source for clean build
    const source = readFileSync(file, "utf-8")
    const cleanSource = stripCSSImports(source)
    const cleanFile = join(cacheDir, `${outName}.no-css.tsx`)
    writeFileSync(cleanFile, cleanSource, "utf-8")

    const stubEntry = createClientStubEntry(file, outDir, outName, cleanSource)
    const importFile = stubEntry ?? cleanFile
    let pageRel = relative(cacheDir, importFile).split(sep).join("/")
    if (!pageRel.startsWith(".")) pageRel = "./" + pageRel

    bootPath = join(cacheDir, `${outName.replace(/[\\/]/g, "_")}.boot.ts`)
    const bootCode = [
      `import pageDefault, { csr, metadata, getServerProps } from "${pageRel}";`,
      `export default pageDefault;`,
      `export { csr, metadata, getServerProps };`,
      `if (typeof window !== 'undefined' && csr === true) {`,
      `  import("/__rat__/client.js").then(mod => {`,
      `    const root = document.getElementById('rat-root');`,
      `    if (root) {`,
      `      const serverProps = window.__RAT_SERVER_PROPS__ || {};`,
      `      mod.hydrateComponent(pageDefault, serverProps, root);`,
      `    }`,
      `  });`,
      `}`,
    ].join("\n")
    writeFileSync(bootPath, bootCode, "utf-8")
  }

  const clientResult = await Bun.build({
    entrypoints: [bootPath],
    outdir: join(outDir, "page/client"),
    naming: `${outName}.[ext]`,
    target: "browser",
    format: "esm",
    minify,
    sourcemap: "none",
    external: ["/__rat__/*", "rat", "rat/jsx-runtime", "rat/jsx-dev-runtime"],
    plugins: [ratIconPlugin()],
  })
  if (!clientResult.success) {
    for (const log of clientResult.logs) console.error(log)
  }
  return cssUrl
}

// ── CSR: server-safe component render (dummy ctx for useState) ─

function renderCSRComponent(fn: ComponentFn, props: Props): VNode | null {
  const prev = getCurrentContext()
  const ctx: ComponentContext = {
    states: [],
    effects: [],
    stateIndex: 0,
    effectIndex: 0,
    element: null as any,
    dirty: false,
  }
  setCurrentContext(ctx)
  try {
    return fn(props) as VNode | null
  } finally {
    setCurrentContext(prev)
  }
}

// ── Helpers ─────────────────────────────────────────────────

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

function stripCSSImports(source: string): string {
  return source.split("\n").filter(line => {
    const trimmed = line.trim()
    if (trimmed.startsWith("import type")) return true
    return !trimmed.match(/import\s+(?:\w+(?:\s*,?\s*\{[^}]*\})?\s+from\s+)?['"]([^'"]+\.css)['"]\s*;?/)
  }).join("\n")
}

function resolveRelativeImports(source: string, sourceFile: string): string {
  const sourceDir = dirname(sourceFile)
  return source.replace(
    /(import\s+(?:[\w*{}\s,]+\s+from\s+)?['"])(\.\.?\/[^'"]+)(['"])/g,
    (match, prefix, importPath, suffix) => {
      const resolved = resolve(sourceDir, importPath)
      return `${prefix}${resolved.split(sep).join('/')}${suffix}`
    }
  )
}

interface CSSManifestEntry {
  name: string
  hash: string
}
type CSSManifest = Record<string, CSSManifestEntry>

function readCSSManifest(outDir: string): CSSManifest {
  const manifestPath = join(outDir, "css-manifest.json")
  try {
    return JSON.parse(readFileSync(manifestPath, "utf-8"))
  } catch {
    return {}
  }
}

function writeCSSManifest(outDir: string, manifest: CSSManifest): void {
  writeFileSync(join(outDir, "css-manifest.json"), JSON.stringify(manifest, null, 2), "utf-8")
}

function hashContent(content: string): string {
  let hash = 5381
  for (let i = 0; i < content.length; i++) {
    hash = ((hash << 5) + hash + content.charCodeAt(i)) | 0
  }
  return (hash >>> 0).toString(36)
}

async function extractPageCSS(files: string[], outDir: string, outName: string, transformCSS?: (css: string, filePath: string) => string | Promise<string>): Promise<{ cssUrl: string | null }> {
  const cssPaths: { file: string; path: string }[] = []

  for (const f of files) {
    const source = readFileSync(f, "utf-8")
    for (const line of source.split("\n")) {
      const trimmed = line.trim()
      if (trimmed.startsWith("import type")) continue
      const match = trimmed.match(/import\s+(?:\w+(?:\s*,?\s*\{[^}]*\})?\s+from\s+)?['"]([^'"]+\.css)['"]\s*;?/)
      if (match) cssPaths.push({ file: f, path: match[1] })
    }
  }

  if (cssPaths.length === 0) return { cssUrl: null }

  const cssContents: string[] = []
  const cssSourceFiles: string[] = []
  for (const { file, path } of cssPaths) {
    const absPath = resolve(dirname(file), path)
    if (existsSync(absPath)) {
      cssContents.push(readFileSync(absPath, "utf-8"))
      cssSourceFiles.push(relative(process.cwd(), absPath).split(sep).join("/"))
    }
  }

  if (cssContents.length === 0) return { cssUrl: null }

  let combined = cssContents.join("\n")

  // Run user-defined CSS transform (e.g., Tailwind via PostCSS)
  if (transformCSS) {
    combined = await transformCSS(combined, files[0])
  }

  const cssDir = join(outDir, "page/server/css")
  mkdirSync(cssDir, { recursive: true })

  // Use manifest to persist naming across rebuilds
  const manifest = readCSSManifest(outDir)
  const contentHash = hashContent(combined)
  const manifestKey = cssSourceFiles.join("|")

  let cssName: string
  if (manifest[manifestKey] && manifest[manifestKey].hash === contentHash) {
    cssName = manifest[manifestKey].name
  } else {
    cssName = Math.random().toString(36).slice(2, 10)
    manifest[manifestKey] = { name: cssName, hash: contentHash }
    writeCSSManifest(outDir, manifest)
  }

  writeFileSync(join(cssDir, `${cssName}.css`), combined, "utf-8")
  return { cssUrl: cssName }
}

function writeFileSafe(path: string, content: string): void {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, content, "utf-8")
}

function isFullHtmlDoc(html: string): boolean {
  const t = html.trim()
  return t.startsWith("<!DOCTYPE") || t.startsWith("<html")
}

function injectFrameworkIntoHtml(html: string, opts: {
  metadata?: PageMetadata
  serverProps?: Record<string, any>
  pagePath?: string
  moduleUrl?: string
  cssUrl?: string | null
  hmrPort?: number
  icons?: IconsConfig
  companionScripts?: string[]
}): string {
  const { cssUrl, hmrPort, icons, serverProps, pagePath, moduleUrl, companionScripts } = opts

  const head: string[] = []
  const body: string[] = []
  const bodyBefore: string[] = []

  if (cssUrl) {
    head.push(`    <link rel="stylesheet" href="/.rat/page/server/css/${cssUrl}.css">`)
  }

  const iscript = buildIconifyScript(icons)
  if (iscript) head.push(`    ${iscript}`)

  if (pagePath || moduleUrl) {
    head.push(`    <script type="importmap">
{
  "imports": {
    "rat": "/__rat__/client.js",
    "rat/jsx-runtime": "/__rat__/client.js",
    "rat/jsx-dev-runtime": "/__rat__/client.js"
  }
}
    </script>`)
  }

  if (serverProps !== undefined) {
    head.push(`    <script>window.__RAT_SERVER_PROPS__ = ${JSON.stringify(serverProps)};</script>`)
  }
  if (pagePath) head.push(`    <script>window.__RAT_PAGE__ = "${pagePath}";</script>`)
  if (moduleUrl) head.push(`    <script>window.__RAT_MODULE__ = "${moduleUrl}";</script>`)

  bodyBefore.push(`<div id="rat-root">`)
  body.push(`    </div>`)
  body.push(`    <script type="module" src="/__rat__/client.js"></script>`)
  if (moduleUrl) body.push(`    <script>if(window.__RAT_MODULE__){import('/'+window.__RAT_MODULE__)}</script>`)
  if (hmrPort) body.push(`    <script>(function(){var c=function(){var w=new WebSocket("ws://"+location.host+"/__hmr");w.onmessage=function(e){if(e.data==="reload")location.reload()};w.onclose=function(){setTimeout(c,500)}};c()})()<\/script>`)
  if (companionScripts?.length) {
    for (const s of companionScripts) body.push(`    <script type="module" src="${s}"></script>`)
  }

  let result = html
  if (!result.trim().startsWith("<!DOCTYPE")) result = "<!DOCTYPE html>\n" + result
  if (head.length) result = result.replace("</head>", head.join("\n") + "\n  </head>")
  if (bodyBefore.length) result = result.replace("<body>", "<body>\n" + bodyBefore.join("\n"))
  if (bodyBefore.length) result = result.replace("<body ", (m: string) => m + ">\n" + bodyBefore.join("\n"))
  if (body.length) result = result.replace("</body>", body.join("\n") + "\n  </body>")
  return result
}

function routePathFromRel(rel: string): string {
  if (rel === "index") return "/"
  return "/" + rel.replace(/\[([^\]]+)\]/g, ":$1")
}

function scanUsedIcons(pagesDir: string): Set<string> {
  const iconNames = new Set<string>()
  const files = findFiles(pagesDir, /\.(tsx|ts)$/)
  const iconRegex = /(?:Icon|RatIcon|iconify-icon)\s+name="([a-z0-9-]+(?::[a-z0-9-]+)+)"/gi
  const propRegex = /name:\s*"([a-z0-9-]+(?::[a-z0-9-]+)+)"/gi
  for (const file of files) {
    const content = readFileSync(file, 'utf-8')
    let match
    while ((match = iconRegex.exec(content)) !== null) iconNames.add(match[1])
    while ((match = propRegex.exec(content)) !== null) iconNames.add(match[1])
  }
  return iconNames
}

async function generateOfflineIconsBundle(outDir: string, pagesDir: string, collections: string[], strict: boolean): Promise<void> {
  const usedIcons = scanUsedIcons(pagesDir)
  if (usedIcons.size === 0) return

  const byCollection = new Map<string, Set<string>>()
  const uncovered = new Set<string>()
  for (const fullName of usedIcons) {
    const idx = fullName.indexOf(':')
    if (idx === -1) continue
    const prefix = fullName.slice(0, idx)
    if (!collections.includes(prefix)) {
      uncovered.add(fullName)
      continue
    }
    const name = fullName.slice(idx + 1)
    if (!byCollection.has(prefix)) byCollection.set(prefix, new Set())
    byCollection.get(prefix)!.add(name)
  }

  if (uncovered.size > 0) {
    if (strict) {
      console.error(`  ✗ Icons not in any configured collection and fallback is disabled:`)
      for (const icon of uncovered) console.error(`    - ${icon}`)
    } else {
      console.warn(`  ⚠ Icons not in any configured collection (will fallback to API):`)
      for (const icon of uncovered) console.warn(`    - ${icon}`)
    }
  }

  if (byCollection.size === 0) return

  // Resolve @iconify-json/* from packages/icon/node_modules (workspace dep)
  const iconReq = createRequire(join(cwd, "packages/icon/node_modules"))

  const preloadData: any[] = []
  for (const [prefix, iconNames] of byCollection) {
    try {
      const mod = iconReq(`@iconify-json/${prefix}`)
      const full = mod.icons as any
      const filtered: Record<string, any> = {}
      for (const name of iconNames) {
        if (full.icons?.[name]) filtered[name] = full.icons[name]
      }
      if (Object.keys(filtered).length === 0) continue
      preloadData.push({
        prefix: full.prefix,
        icons: filtered,
        ...(full.width ? { width: full.width } : {}),
        ...(full.height ? { height: full.height } : {}),
      })
    } catch {
      console.warn(`  ⚠ Icon collection "@iconify-json/${prefix}" not found`)
    }
  }
  if (preloadData.length === 0) return
  const code = `window.IconifyPreload=${JSON.stringify(preloadData)};`
  writeFileSync(join(outDir, "icons-offline.js"), code, "utf-8")
}

function buildIconifyScript(iconsConfig?: IconsConfig): string {
  const webComponent = `    <script src="/.rat/iconify-icon.min.js"></script>`
  if (iconsConfig?.offline && iconsConfig.collections?.length) {
    const preload = `    <script src="/.rat/icons-offline.js"></script>`
    const blocker = iconsConfig.fallback === false
      ? `\n    <script>//__RAT_ICON__\nvar _fetch=window.fetch;window.fetch=function(u,i){if(typeof u==='string'&&/api\\.(iconify\\.design|simplesvg\\.com|unisvg\\.com)/.test(u))return Promise.reject();return _fetch(u,i)}</script>`
      : ``
    return `${preload}${blocker}\n${webComponent}`
  }
  return webComponent
}

function buildHTMLTemplate(hmrPort?: number, icons?: IconsConfig): string {
  const hmrScript = hmrPort
    ? `\n    <script>(function(){var c=function(){var w=new WebSocket("ws://"+location.host+"/__hmr");w.onmessage=function(e){if(e.data==="reload")location.reload()};w.onclose=function(){setTimeout(c,500)}};c()})()<\/script>`
    : ""
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>__TITLE__</title>
    __META__
    __STYLES__
    ${buildIconifyScript(icons)}
    <script type="importmap">
{
  "imports": {
    "rat": "/__rat__/client.js",
    "rat/jsx-runtime": "/__rat__/client.js",
    "rat/jsx-dev-runtime": "/__rat__/client.js"
  }
}
    </script>
    <script>window.__RAT_SERVER_PROPS__ = __SERVER_PROPS__;</script>
    <script>window.__RAT_PAGE__ = "__PAGE__";</script>
    <script>window.__RAT_MODULE__ = "__MODULE__";</script>
  </head>
  <body>
    <div id="rat-root">__HTML__</div>
    <script type="module" src="/__rat__/client.js"></script>
    <script>if(window.__RAT_MODULE__){import('/'+window.__RAT_MODULE__)}</script>${hmrScript}
__COMPANION_SCRIPTS__
  </body>
</html>`
}

export function findFiles(dir: string, pattern: RegExp): string[] {
  const files: string[] = []
  if (!existsSync(dir)) return files

  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) {
      files.push(...findFiles(full, pattern))
    } else if (pattern.test(entry)) {
      files.push(full)
    }
  }
  return files
}

// ── Companion Client Components (_*.tsx next to page.tsx) ───

function findCompanionFiles(pageFile: string): string[] {
  const dir = dirname(pageFile)
  if (!existsSync(dir)) return []
  const files: string[] = []
  for (const entry of readdirSync(dir)) {
    if (entry !== "page.tsx" && (entry.endsWith(".tsx") || entry.endsWith(".ts"))) {
      files.push(join(dir, entry))
    }
  }
  return files
}

// Companion manifest: persists across rebuilds (dev mode)
interface CompanionManifestEntry {
  randName: string
  ids: string[]
}
type CompanionManifest = Record<string, CompanionManifestEntry>

function readCompanionManifest(outDir: string): CompanionManifest {
  const manifestPath = join(outDir, "companion-manifest.json")
  try {
    return JSON.parse(readFileSync(manifestPath, "utf-8"))
  } catch {
    return {}
  }
}

function writeCompanionManifest(outDir: string, manifest: CompanionManifest): void {
  writeFileSync(join(outDir, "companion-manifest.json"), JSON.stringify(manifest, null, 2), "utf-8")
}

const csrFileMap = new WeakMap<Function, string>()
const csrComponentPaths = new Set<string>()

// Companion accumulator: filePath → { ids: Set<string>, randName: string }
const companionAccum = new Map<string, { ids: Set<string>, randName: string }>()

async function prescanAllCompanionFiles(pagesDir: string): Promise<void> {
  const allFiles = findFiles(pagesDir, /\.(ts|tsx)$/)
  for (const file of allFiles) {
    const base = basename(file)
    if (base === "page.tsx" || base === "app.tsx") continue
    try {
      const mod = await importFresh(file)
      if (mod.csr === true && typeof mod.default === "function") {
        mod.default.csr = true
        csrFileMap.set(mod.default, file)
        csrComponentPaths.add(file)
      }
    } catch {
      // skip failed imports
    }
  }
}

async function setupCSRComponents(pageFile: string): Promise<void> {
  const companions = findCompanionFiles(pageFile)
  for (const file of companions) {
    try {
      const mod = await importFresh(file)
      if (mod.csr === true && typeof mod.default === "function") {
        mod.default.csr = true
        csrFileMap.set(mod.default, file)
      }
    } catch {
      // skip failed imports
    }
  }
}

function collectCSRResults(
  results: import("../client/vdom").CSRResult[],
  outDir: string,
): string[] {
  const scriptUrls: string[] = []
  const manifest = readCompanionManifest(outDir)

  for (const { id, fn } of results) {
    const absPath = csrFileMap.get(fn)
    if (!absPath) continue

    const filePath = relative(process.cwd(), absPath).split(sep).join("/")

    if (!companionAccum.has(filePath)) {
      const existing = manifest[filePath]
      companionAccum.set(filePath, {
        ids: new Set(),
        randName: existing?.randName ?? Math.random().toString(36).slice(2, 10),
      })
    }
    companionAccum.get(filePath)!.ids.add(id)
    scriptUrls.push(`.rat/page/components/${companionAccum.get(filePath)!.randName}.js`)
  }

  return scriptUrls
}

async function flushCompanionBundles(
  outDir: string,
  minify: boolean,
  sourcemap: boolean,
): Promise<void> {
  const cacheDir = join(outDir, ".boot")
  mkdirSync(cacheDir, { recursive: true })
  const compDir = join(outDir, "page/components")
  mkdirSync(compDir, { recursive: true })

  const manifest = readCompanionManifest(outDir)
  let changed = false

  for (const [filePath, entry] of companionAccum) {
    const ids = [...entry.ids].sort()
    const existing = manifest[filePath]
    const idsSame = existing && JSON.stringify(existing.ids.sort()) === JSON.stringify(ids)

    if (idsSame && existsSync(join(compDir, `${entry.randName}.js`))) {
      // Already built with same IDs — skip
      continue
    }

    changed = true
    const randName = entry.randName
    const absPath = resolve(process.cwd(), filePath)
    // Strip CSS imports from companion source so Bun.build doesn't choke
    const compSource = readFileSync(absPath, "utf-8")
    const cleanCompSource = stripCSSImports(compSource)
    // Resolve relative imports to absolute paths so they work from .rat/.boot/
    const resolvedSource = resolveRelativeImports(cleanCompSource, absPath)
    const cleanedCompPath = join(cacheDir, `_clean_${randName}.tsx`)
    writeFileSync(cleanedCompPath, resolvedSource, "utf-8")
    const bootPath = join(cacheDir, `${randName}.boot.ts`)
    let fileRel = relative(cacheDir, cleanedCompPath).split(sep).join("/")
    if (!fileRel.startsWith(".")) fileRel = "./" + fileRel

    const bootCode = `
import widgetDefault from "${fileRel}";

if (typeof window !== 'undefined') {
  import("/__rat__/client.js").then(mod => {
    const root = document.getElementById('rat-root');
    if (!root) return;
    const walker = document.createTreeWalker(root, 128, null, false);
    while (walker.nextNode()) {
      const id = ${JSON.stringify(ids)}.find(id => walker.currentNode.nodeValue === '*'+id);
      if (id) {
        const start = walker.currentNode;
        let end = start.nextSibling;
        while (end && !(end.nodeType === 8 && end.nodeValue === '/*'+id)) {
          end = end.nextSibling;
        }
        if (!end) break;
        mod.hydrateComponentMarkers(widgetDefault, {}, start, end);
      }
    }
  });
}
`
    writeFileSync(bootPath, bootCode, "utf-8")
    const result = await Bun.build({
      entrypoints: [bootPath],
      outdir: compDir,
      naming: `${randName}.js`,
      target: "browser",
      format: "esm",
      minify,
      sourcemap: "none",
      external: ["/__rat__/*", "rat", "rat/jsx-runtime", "rat/jsx-dev-runtime"],
      plugins: [ratIconPlugin()],
    })
    if (!result.success) {
      for (const log of result.logs) console.error(log)
    }

    manifest[filePath] = { randName, ids }
  }

  if (changed) {
    writeCompanionManifest(outDir, manifest)
  }
}

// ============================================================
// Standalone Server Generator
// Builds .rat/server.js and node_modules/rat alias.
// Run: bun run .rat/server.js
// ============================================================

async function generateStandaloneServer(outDir: string, options: BuildOptions): Promise<void> {
  const standaloneEntry = join(process.cwd(), "packages/rat/src/server/standalone.ts")
  if (!existsSync(standaloneEntry)) {
    console.warn("  ⚠ standalone server entry not found, skipping")
    return
  }

  // ── Generate config.json ──────────────────────────────────
  const cfg: Record<string, any> = {
    port: options.port ?? 3000,
    host: options.host ?? "localhost",
    publicDir: "public",
    icons: options.icons,
  }
  writeFileSync(join(outDir, "config.json"), JSON.stringify(cfg, null, 2), "utf-8")

  // ── Build standalone server ───────────────────────────────
  const result = await Bun.build({
    entrypoints: [standaloneEntry],
    outdir: outDir,
    naming: "server.js",
    target: "bun",
    format: "esm",
    minify: options.minify ?? true,
    sourcemap: "none",
    plugins: [ratIconPlugin()],
  })
  if (!result.success) {
    console.error("  ✗ Failed to build standalone server:")
    for (const log of result.logs) console.error(log)
    return
  }

  // ── Create node_modules/rat alias ─────────────────────────
  // SSR island bundles import { h } from "rat" → resolves here.
  const aliasDir = join(outDir, "node_modules", "rat")
  mkdirSync(aliasDir, { recursive: true })
  writeFileSync(
    join(aliasDir, "package.json"),
    JSON.stringify({
      name: "rat",
      main: "../server.js",
      exports: {
        ".": "../server.js",
        "./jsx-runtime": "../server.js",
        "./jsx-dev-runtime": "../server.js",
      },
    }, null, 2),
    "utf-8",
  )

  logv(options.silent, `${C.gn}  ✓ ${C.re}server (standalone)`)
}
