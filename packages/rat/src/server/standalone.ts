// ============================================================
// RAT FRAMEWORK - Standalone Server Entry
// Bundled into .rat/server.js at build time.
// Run: bun run .rat/server.js (from project root)
// No Rat framework source needed — fully self-contained.
// ============================================================

import { RatServer } from "./index"
import { h, renderToString, Fragment } from "../../../client/vdom"
import { jsx, jsxs, jsxDEV } from "../jsx-runtime"

// Re-export Rat runtime — SSR island bundles import "rat"
export { h, renderToString, jsx, jsxs, jsxDEV, Fragment }

import { join, resolve } from "path"
import { readFileSync, existsSync } from "fs"

// Find .rat/ directory (our own location)
const __dir = resolve(
  decodeURIComponent(new URL(".", import.meta.url).pathname)
    .replace(/^\/(\w:\/)/, "$1"),
)
const projectRoot = join(__dir, "..")

// Read build config
const configPath = join(__dir, "config.json")
let cfg: Record<string, any> = {}
if (existsSync(configPath)) {
  try { cfg = JSON.parse(readFileSync(configPath, "utf-8")) } catch {}
}

const server = new RatServer({
  port: cfg.port ?? 3000,
  host: cfg.host ?? "localhost",
  buildDir: __dir,
  publicDir: join(projectRoot, cfg.publicDir ?? "public"),
  dev: false,
  icons: cfg.icons,
})

server.start()
