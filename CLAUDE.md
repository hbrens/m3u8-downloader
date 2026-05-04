# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**HT-DLP UI** - Linux desktop download manager for yt-dlp with `m3u8dl://` protocol integration for the CatCatch (猫抓) browser extension. Despite the "m3u8" naming, the actual download engine is **yt-dlp**.

**Tech stack**: Electron 30, Vue 3.4, TypeScript 5.2, Pinia 3.0, Vue Router 5.0, Vite 5.1

**Package manager**: pnpm (not npm)

## Developer Commands

```bash
pnpm install        # Install dependencies
pnpm run dev        # Start Vite dev server (renderer only, Electron not launched)
pnpm run build      # Full production build: vue-tsc && vite build && electron-builder
pnpm run preview    # Vite preview (renderer only)
```

**Build order matters**: `vue-tsc` (typecheck) → `vite build` (renderer + main) → `electron-builder` (package). The build fails if typecheck fails.

**No `pnpm run dev` for Electron**: The dev script only starts Vite dev server (renderer only). Electron is not launched. To develop with Electron:
1. Run `pnpm run dev` to start Vite dev server
2. In another terminal, run the built Electron app or use the `run-with-log.sh` script in the project root

## Architecture

**Dual-process Electron app** with clear separation:

- **Main process** (`electron/`): Node.js runtime, owns BrowserWindow, spawns yt-dlp, manages system tray and protocol handling
  - `electron/main.ts` - Entry point, window + IPC + tray + single instance setup
  - `electron/preload.ts` - Context bridge, exposes `window.api` to renderer
  - `electron/downloader.ts` - DownloadManager class, spawns yt-dlp processes with progress parsing
  - `electron/protocol.ts` - Parses `m3u8dl://` URLs (supports quoted args, URL-encoded variants)
  - `electron/register.ts` - Linux desktop protocol registration via xdg-mime

- **Renderer process** (`src/`): Vue 3 SPA, runs in Chromium
  - `src/main.ts` - Vue app bootstrap with Pinia + Vue Router (MemoryHistory)
  - `src/App.vue` - Root layout (sidebar + `<router-view>`)
  - `src/router/index.ts` - 2 routes: `/` (DownloadList), `/settings` (Settings)
  - `src/stores/download.ts` - Pinia store: task state, FIFO queue, persistence
  - `src/composables/useToast.ts` - Toast notification composable

**IPC pattern**: Preload script (`electron/preload.ts`) exposes `window.api` object via `contextBridge.exposeInMainWorld`. Renderer calls `ipcRenderer.invoke()` → main handles via `ipcMain.handle()`. Main pushes progress via `win.webContents.send('download-progress')`.

**State flow**: Pinia store in renderer ↔ `window.api.saveTasks()`/`loadTasks()` ↔ electron-store (JSON file in userData). Tasks persist across restarts. Download state resets from 'downloading' to 'pending' on reload.

**Vue Router**: Uses `createMemoryHistory()` (not HTML5 history) - appropriate for Electron apps.

## Key Constraints

- **yt-dlp required**: Must be installed and in PATH. App will fail to download without it.
- **Linux-focused**: Protocol registration uses Linux-only xdg-mime. AppImage is the target Linux package format.
- **No test framework**: No Vitest, Jest, or any test tooling configured.
- **No linter/formatter**: No ESLint, no Prettier. TypeScript strict mode is the only enforcement.
- **Sequential downloads**: DownloadManager enforces max 1 concurrent download (FIFO queue).
- **Single instance lock**: Second app launch forwards `m3u8dl://` URL to existing instance, then quits.

## CatCatch Extension Integration

The app registers as handler for `m3u8dl://` protocol. Extension config:
- Protocol: `m3u8dl`
- Template: `"${url}" --save-name "${title}" ${referer|exists:--headers "Referer:*"}`

**URL format**: `m3u8dl://` followed by command-line style arguments (NOT base64-encoded JSON). The `electron/protocol.ts` parser handles:
- Normal format: `m3u8dl://"url" --save-name "title" --headers "Referer:..."`
- URL-encoded format: `m3u8dl:%2F%2F...` (from command line)
- Short format: `m3u8dl:...`

## What to Watch For

- **electron-builder config** (`electron-builder.json5`): Contains placeholder values (`YourAppID`, `YourAppName`). Update before releasing.
- **Progress parsing**: `electron/downloader.ts` uses regex on yt-dlp stdout. Fragile to yt-dlp output format changes.
- **IPC type safety**: `electron/preload.ts` defines the `window.api` contract. Keep it in sync with main process handlers in `electron/main.ts`.

## Prerequisites for Development

1. **yt-dlp must be in PATH**: The app calls `yt-dlp` directly. Verify with `which yt-dlp`.
2. **Node.js 18+**: Check with `node --version`.
3. **Linux for protocol features**: Protocol registration scripts target Linux desktop environments.
