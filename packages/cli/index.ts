#!/usr/bin/env bun
// ============================================================
// RAT CLI (internal)
// Usage: bun run packages/cli/index.ts dev
// Reads config from rat.config.ts in project root
// ============================================================

export {};

import { resolve, join } from "path";
import { existsSync, rmSync, watch } from "fs";
import { createRequire } from "module";
import type { RatConfig } from "../typescript/types";

const cwd = process.cwd();
const req = createRequire(import.meta.url);

async function loadConfig(clearCache: boolean = false): Promise<RatConfig> {
  const configPath = resolve(cwd, "rat.config.ts");
  if (clearCache) {
    for (const key of Object.keys(req.cache)) {
      if (key.includes("rat.config")) delete req.cache[key];
    }
  }
  try {
    const mod = await import(
      configPath + (clearCache ? `?t=${Date.now()}` : "")
    );
    return mod.default ?? {};
  } catch {
    return {};
  }
}

function clearOutput(): void {
  const outDir = resolve(cwd, ".rat");
  if (existsSync(outDir)) {
    try {
      rmSync(outDir, { recursive: true, force: true });
    } catch {}
  }
}

function clearModuleCache(): void {
  for (const key of Object.keys(req.cache)) {
    if (
      key.includes("Toxiopack") ||
      key.includes("rat/src/server") ||
      key.includes("rat/src/index")
    ) {
      delete req.cache[key];
    }
  }
}

const args = process.argv.slice(2);
const command = args[0];

switch (command) {
  case "dev": {
    let server: any;
    let stopToxio: () => void;
    let isRestarting = false;
    let restartTimer: Timer | null = null;

    async function startDev(cfg: any) {
      clearModuleCache();
      const { toxioDev, setHmrBroadcast } = await import(
        `../Toxiopack/dev?t=${Date.now()}`
      );
      const { createServer } = await import(
        `../rat/src/server/index?t=${Date.now()}`
      );

      const toxio = await toxioDev({
        pagesDir: cfg.pagesDir,
        apiDir: cfg.apiDir,
        port: cfg.port,
        transformCSS: cfg.transformCSS,
        icons: cfg.icons,
      });
      stopToxio = toxio.stop;

      server = createServer({
        dev: true,
        pagesDir: cfg.pagesDir,
        apiDir: cfg.apiDir,
        publicDir: cfg.publicDir,
        buildDir: cfg.buildDir,
        port: cfg.port,
        host: cfg.host,
        transformCSS: cfg.transformCSS,
        icons: cfg.icons,
      });
      await server.start();
      setHmrBroadcast(server.getHmrBroadcast());
    }

    // First load
    const userConfig = await loadConfig();
    await startDev({
      port: userConfig.port ?? 3000,
      host: userConfig.host ?? "localhost",
      pagesDir: userConfig.pagesDir ?? "app/pages",
      apiDir: userConfig.apiDir ?? "app/api",
      publicDir: userConfig.publicDir ?? "public",
      buildDir: userConfig.buildDir ?? ".rat",
      transformCSS: userConfig.transformCSS,
      icons: userConfig.icons,
    });

    // Watch config file → full restart (debounced)
    const configPath = join(cwd, "rat.config.ts");
    if (existsSync(configPath)) {
      watch(configPath, () => {
        if (isRestarting) return;
        if (restartTimer) clearTimeout(restartTimer);
        restartTimer = setTimeout(async () => {
          if (isRestarting) return;
          isRestarting = true;
          console.clear();
          console.log(`\n  ⚡ Config changed — restarting...`);
          if (server) server.stop();
          if (stopToxio) stopToxio();
          clearOutput();
          const cfg = await loadConfig(true);
          await startDev({
            port: cfg.port ?? 3000,
            host: cfg.host ?? "localhost",
            pagesDir: cfg.pagesDir ?? "app/pages",
            apiDir: cfg.apiDir ?? "app/api",
            publicDir: cfg.publicDir ?? "public",
            buildDir: cfg.buildDir ?? ".rat",
            transformCSS: cfg.transformCSS,
            icons: cfg.icons,
          });
          isRestarting = false;
        }, 300);
      });
    }

    break;
  }

  case "build": {
    const userConfig = await loadConfig();
    const { toxioBuild } = await import("../Toxiopack/dev");
    await toxioBuild({
      pagesDir: userConfig.pagesDir ?? "app/pages",
      apiDir: userConfig.apiDir ?? "app/api",
      minify: true,
      transformCSS: userConfig.transformCSS,
      icons: userConfig.icons,
      port: userConfig.port,
      host: userConfig.host,
    });
    break;
  }

  case "start": {
    console.log("Rat production server\n");
    const userConfig = await loadConfig();
    const { createServer } = await import("../rat/src/server/index");
    const server = createServer({
      dev: false,
      pagesDir: userConfig.pagesDir ?? "app/pages",
      apiDir: userConfig.apiDir ?? "app/api",
      publicDir: userConfig.publicDir ?? "public",
      buildDir: userConfig.buildDir ?? ".rat",
      port: userConfig.port ?? 3000,
      host: userConfig.host ?? "localhost",
      transformCSS: userConfig.transformCSS,
      icons: userConfig.icons,
    });
    await server.start();
    break;
  }

  default: {
    console.log(`
Rat Framework CLI

Commands:
  dev     Start development server
  build   Build for production
  start   Start production server

Usage:
  bun run dev
  bun run build
  bun run start
    `);
  }
}
