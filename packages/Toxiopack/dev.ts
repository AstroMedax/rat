// ============================================================
// RAT FRAMEWORK - Toxiopack Dev Bundler
// Central build orchestrator: dev server, file watcher,
// partial rebuild, build cache, HMR, production build
// ============================================================

import { watch, existsSync, statSync } from "fs"
import { resolve, join, relative } from "path"
import type { BuildOptions } from "./build"
import { build } from "./build"

// ============================================================
// Types
// ============================================================

import type { IconsConfig } from "../typescript/types"

export interface ToxiopackOptions {
  pagesDir: string
  apiDir: string
  outDir?: string
  minify?: boolean
  sourcemap?: boolean
  dev?: boolean
  port?: number
  host?: string
  transformCSS?: (css: string, filePath: string) => string | Promise<string>
  icons?: IconsConfig
}

interface CacheEntry {
  mtimeMs: number
  outName: string
  type: string
}

// ============================================================
// Build Cache (mtime-based)
// ============================================================

const buildCache = new Map<string, CacheEntry>()

function getMtime(file: string): number | null {
  try {
    return statSync(file).mtimeMs
  } catch {
    return null
  }
}

/**
 * Populate cache from disk after initial build.
 */
async function populateCache(opts: ToxiopackOptions): Promise<void> {
  const pagesDir = resolve(process.cwd(), opts.pagesDir)
  const apiDir = resolve(process.cwd(), opts.apiDir)
  buildCache.clear()

  const { findFiles } = await import("./build")
  if (!findFiles) return

  const pageFiles = findFiles(pagesDir, /\.(ts|tsx|js|jsx|css)$/)
  for (const file of pageFiles) {
    const mtimeMs = getMtime(file) ?? 0
    let relPath = relative(pagesDir, file).replace(/\.(ts|tsx|js|jsx|css)$/, "").split("\\").join("/")
    buildCache.set(file, {
      mtimeMs,
      outName: relPath || "index",
      type: "page",
    })
  }

  const apiFiles = findFiles(apiDir, /\.(ts|js)$/)
  for (const file of apiFiles) {
    const mtimeMs = getMtime(file) ?? 0
    buildCache.set(file, {
      mtimeMs,
      outName: relative(apiDir, file).replace(/\.(ts|js)$/, "").split("\\").join("/"),
      type: "api",
    })
  }
}

/**
 * Find files whose mtime changed from cache.
 */
function findChangedFiles(): string[] {
  const changed: string[] = []
  for (const [file, entry] of buildCache) {
    const mtimeMs = getMtime(file)
    if (mtimeMs === null || mtimeMs !== entry.mtimeMs) {
      changed.push(file)
    }
  }
  return changed
}

// ============================================================
// Debounce
// ============================================================

function debounce<T extends (...args: any[]) => any>(fn: T, ms: number): T {
  let timer: Timer | null = null
  const debounced = (...args: any[]) => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      timer = null
      fn(...args)
    }, ms)
  }
  return debounced as T
}

// ============================================================
// HMR Broadcast (shared with server)
// ============================================================

let _broadcast: ((msg: string) => void) | null = null

export function setHmrBroadcast(fn: (msg: string) => void): void {
  _broadcast = fn
}

// ============================================================
// Build with timing
// ============================================================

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

function log(...args: any[]) { console.log(...args) }

async function buildWithTiming(
  opts: BuildOptions,
  silent: boolean = false,
): Promise<number> {
  const start = performance.now()
  await build({ ...opts, silent })
  const elapsed = performance.now() - start
  if (!silent) {
    log(`  ${C.b}Compile time${C.re}${C.gr} : ${Math.round(elapsed)}ms${C.re}`)
  }
  return elapsed
}

// ============================================================
// ToxioBuild — Production build
// ============================================================

export async function toxioBuild(opts: ToxiopackOptions): Promise<void> {
  log(`${C.b}Toxiopack build\n${C.re}`)

  const buildOpts: BuildOptions = {
    pagesDir: opts.pagesDir,
    apiDir: opts.apiDir,
    outDir: opts.outDir,
    minify: opts.minify ?? true,
    sourcemap: opts.sourcemap ?? false,
    transformCSS: opts.transformCSS,
    icons: opts.icons,
    port: opts.port,
    host: opts.host,
  }

  await buildWithTiming(buildOpts)
}

// ============================================================
// ToxioDev — Dev build + watch + HMR
// ============================================================

export async function toxioDev(
  opts: ToxiopackOptions,
): Promise<{ stop: () => void }> {
  const pagesDir = resolve(process.cwd(), opts.pagesDir)
  const apiDir = resolve(process.cwd(), opts.apiDir)

  // Initial build
  const buildOpts: BuildOptions = {
    pagesDir: opts.pagesDir,
    apiDir: opts.apiDir,
    outDir: opts.outDir,
    minify: false,
    sourcemap: true,
    hmrPort: opts.port ?? 1,
    transformCSS: opts.transformCSS,
    icons: opts.icons,
  }

  log(`${C.b}Toxiopack dev${C.re}`)

  await buildWithTiming(buildOpts)

  // Tunggu sebentar biar build output settle sebelum server jalan
  await new Promise(r => setTimeout(r, 500))

  // Populate cache
  await populateCache(opts)

  // File watchers

  const watchedDirs: string[] = []
  if (existsSync(pagesDir)) watchedDirs.push(pagesDir)
  if (existsSync(apiDir)) watchedDirs.push(apiDir)

  const watchers: ReturnType<typeof watch>[] = []
  let isBuilding = false

  const triggerRebuild = async (changedFiles: string[] | undefined, label: string) => {
    if (isBuilding) return
    isBuilding = true
    try {
      const buildParams: BuildOptions = {
        pagesDir: opts.pagesDir,
        apiDir: opts.apiDir,
        outDir: opts.outDir,
        minify: false,
        sourcemap: true,
        hmrPort: opts.port ?? 1,
        transformCSS: opts.transformCSS,
        icons: opts.icons,
      }
      if (changedFiles !== undefined) buildParams.changedFiles = changedFiles

      const fileLabel = changedFiles?.length
        ? changedFiles.map(f => `"${relative(process.cwd(), f).replace(/\\/g, "/")}"`).join(", ")
        : "all"
      const start = performance.now()
      await build({ ...buildParams, silent: true })
      const elapsed = performance.now() - start
      _broadcast?.("reload")
      log(`  ${C.gr}compile${C.re} ${C.gr}${fileLabel}${C.re} ${C.gr}${Math.round(elapsed)}ms${C.re}`)
    } catch (err) {
      console.error(`  ${C.rd}Rebuild failed:${C.re}`, err)
    }
    isBuilding = false
  }

  const handleChange = debounce(async (changedFile: string) => {
    const relPath = relative(process.cwd(), changedFile)
    const ext = changedFile.match(/\.(ts|tsx|js|jsx)$/)?.[0] ?? changedFile.match(/\.css$/)?.[0]

    if (!ext) return

    // CSS change: trigger full rebuild (handles app/css/*.css too)
    if (ext === ".css") {
      console.log(`\n  CSS change: ${relPath}`)
      await triggerRebuild(undefined, "Full rebuild")
      return
    }

    // For new files: add to cache with mtime=0 so findChangedFiles detects it
    const mtimeMs = getMtime(changedFile) ?? Date.now()
    const existing = buildCache.get(changedFile)
    if (!existing) {
      const isAPI = changedFile.startsWith(apiDir)
      const baseDir = isAPI ? apiDir : pagesDir
      let outName = relative(baseDir, changedFile).replace(/\.(ts|tsx|js|jsx)$/, "").split("\\").join("/")
      buildCache.set(changedFile, { mtimeMs: 0, outName: outName || "index", type: isAPI ? "api" : "page" })
      console.log(`\n  New file: ${relPath}`)
    }

    // Find what changed (existing files: old mtime in cache vs current mtime)
    // New files: mtime=0 in cache vs current mtime
    const changedFiles = findChangedFiles()
    if (changedFiles.length === 0) return

    // Update mtime in cache after detection
    if (existing) {
      existing.mtimeMs = mtimeMs
    } else {
      const entry = buildCache.get(changedFile)
      if (entry) entry.mtimeMs = mtimeMs
    }

    console.log(`\n  Change: ${relPath}`)
    await triggerRebuild(changedFiles, "Rebuild")
  }, 150)

  // fs.watch for existing file changes
  for (const dir of watchedDirs) {
    const w = watch(dir, { recursive: true }, (_event, filename) => {
      if (filename && /\.(ts|tsx|js|jsx|css)$/.test(filename)) {
        handleChange(join(dir, filename))
      }
    })
    watchers.push(w)
  }

  // Periodic polling: detect new/deleted files that fs.watch misses
  const { findFiles } = await import("./build")
  const pollTimer = setInterval(async () => {
    if (isBuilding) return
    const rebuildCandidates: string[] = []

    for (const dir of [pagesDir, apiDir]) {
      if (!existsSync(dir)) continue
      const currentFiles = findFiles(dir, /\.(ts|tsx|js|jsx|css)$/)
      for (const file of currentFiles) {
        if (!buildCache.has(file)) {
          const isAPI = file.startsWith(apiDir)
          const baseDir = isAPI ? apiDir : pagesDir
          const outName = relative(baseDir, file).replace(/\.(ts|tsx|js|jsx|css)$/, "").split("\\").join("/")
          buildCache.set(file, { mtimeMs: getMtime(file) ?? Date.now(), outName: outName || "index", type: isAPI ? "api" : "page" })
          if (file.endsWith('.css')) continue // CSS handled by fs.watch
          rebuildCandidates.push(file)
          console.log(`\n  New file: ${relative(process.cwd(), file)}`)
        }
      }
      // Clean up deleted files from cache
      for (const [cachedFile] of buildCache) {
        if (!existsSync(cachedFile)) {
          buildCache.delete(cachedFile)
          console.log(`\n  Deleted: ${relative(process.cwd(), cachedFile)}`)
        }
      }
    }

    // Also pick up any mtime changes fs.watch might have missed
    const mtimeChanged = findChangedFiles()
    for (const f of mtimeChanged) {
      if (!rebuildCandidates.includes(f) && !f.endsWith('.css')) {
        rebuildCandidates.push(f)
      }
    }

    if (rebuildCandidates.length === 0) return

    for (const f of rebuildCandidates) {
      const entry = buildCache.get(f)
      if (entry) entry.mtimeMs = getMtime(f) ?? Date.now()
    }

    console.log(`\n  Change detected (poll)`)
    await triggerRebuild(rebuildCandidates, "Rebuild")
  }, 2000)

  return {
    stop: () => {
      clearInterval(pollTimer)
      for (const w of watchers) w.close()
    },
  }
}
