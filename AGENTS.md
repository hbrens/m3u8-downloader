# AGENTS.md

This file provides guidance to Qoder (qoder.com) when working with code in this repository.

High-signal guidance for agents working in this repository. Only includes facts that would be hard to discover.

## Project Overview

**HT-DLP UI** - Linux desktop download manager for yt-dlp with `m3u8dl://` protocol integration for the CatCatch (猫抓) browser extension. Despite the "m3u8" naming, the actual download engine is **yt-dlp**.

**Tech stack**: Electron 30, Vue 3.4, TypeScript 5.2, Pinia 3.0, Vue Router 5.0, Vite 5.1

**Important naming note**: The protocol is `m3u8dl://` for CatCatch extension compatibility, but the app uses yt-dlp (not m3u8DL-RE) for downloads.

## Developer Commands

```bash
npm install        # Install dependencies (lock files are gitignored on purpose)
npm run dev        # Start Vite dev server (renderer only, Electron not launched)
npm run build      # Full production build: vue-tsc && vite build && electron-builder
npm run preview    # Vite preview (renderer only)
```

**Build order matters**: `vue-tsc` (typecheck) → `vite build` (renderer + main) → `electron-builder` (package). The build fails if typecheck fails.

**No `npm run dev` for Electron**: The dev script only starts Vite dev server (renderer only). Electron is not launched. To develop with Electron:
1. Run `npm run dev` to start Vite dev server
2. In another terminal, run the built Electron app or use the `run-with-log.sh` script in the project root (runs `release/0.0.0/linux-unpacked/ht-dlp-ui` with console output)

**Main process logging**: `electron/main.ts` has a `log()` helper that appends to `app.log` in userData (`~/.config/ht-dlp-ui/app.log`) in addition to console. Use it (not bare `console.log`) for anything that needs to be debuggable in packaged builds.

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

**Settings storage**: electron-store keys with defaults in `electron/main.ts`: `savePath` (default `~/Downloads/ht-dlp`), `ytdlpPath` (default `yt-dlp`), `concurrentFragments` (default 3), `tasks`. The concurrent-fragments selector (1–3) lives in the DownloadList toolbar, not the Settings page; both views call the same `save-settings` IPC handler, and `Settings.vue` spreads `getSettings()` into its local state so a save from either view carries all keys.

**Vue Router**: Uses `createMemoryHistory()` (not HTML5 history) - appropriate for Electron apps.

## Key Constraints

- **Single package, not monorepo**: Flat structure with `src/` (renderer) and `electron/` (main) side-by-side
- **yt-dlp required**: Must be installed and in PATH. App will fail to download without it.
- **Linux-focused**: Protocol registration uses Linux-only xdg-mime. AppImage is the target Linux package format.
- **No test framework**: No Vitest, Jest, or any test tooling configured. No test files exist.
- **No linter/formatter**: No ESLint, no Prettier. TypeScript strict mode is the only enforcement.
- **Dark theme only**: UI uses CSS custom properties in `src/style.css`. No theme toggle.
- **Sequential downloads**: DownloadManager enforces max 1 concurrent download (FIFO queue). Fragment-level concurrency within a task is separate (yt-dlp `-N`, configurable 1–3).
- **Single instance lock**: Second app launch forwards `m3u8dl://` URL to existing instance, then quits.
- **Forced MP4 output**: `electron/downloader.ts` sanitizes save names (illegal chars → `_`, truncated to 200 bytes UTF-8-safely) and always passes `-o ….mp4` + `--merge-output-format mp4`.

## Build Configuration

- **Vite config** (`vite.config.ts`): Uses `vite-plugin-electron/simple` to build both main and preload from `electron/` directory
- **TypeScript**: ES2020 target, bundler module resolution, strict mode with `noUnusedLocals` and `noUnusedParameters` enabled
- **electron-builder**: Outputs to `release/${version}/`. Linux: AppImage, Windows: NSIS, macOS: DMG. Product name is still "YourAppName" - needs updating before distribution.
- **Entry point**: `dist-electron/main.js` (compiled from `electron/main.ts`)

## CatCatch Extension Integration

The app registers as handler for `m3u8dl://` protocol. Extension config:
- Protocol: `m3u8dl`
- Template: `"${url}" --save-name "${title}" ${referer|exists:--headers "Referer:*"}`

**URL format**: `m3u8dl://` followed by command-line style arguments (NOT base64-encoded JSON). The `electron/protocol.ts` parser handles:
- Normal format: `m3u8dl://"url" --save-name "title" --headers "Referer:..."`
- URL-encoded format: `m3u8dl:%2F%2F...` (from command line)
- Short format: `m3u8dl:...`

**Linux protocol registration**: Uses `xdg-mime` to register `.desktop` file at `~/.local/share/applications/ht-dlp-ui-m3u8dl.desktop` with `MimeType=x-scheme-handler/m3u8dl`.

## What to Watch For

- **electron-builder config** (`electron-builder.json5`): Contains placeholder values (`YourAppID`, `YourAppName`). Update before releasing.
- **No `.env` files**: Config stored via electron-store with defaults in `electron/main.ts` (not in renderer store)
- **Progress parsing**: `electron/downloader.ts` uses regex on yt-dlp stdout. Fragile to yt-dlp output format changes.
- **IPC type safety**: `electron/preload.ts` defines the `window.api` contract. Keep it in sync with main process handlers in `electron/main.ts`.

## Prerequisites for Development

1. **yt-dlp must be in PATH**: The app calls `yt-dlp` directly. Verify with `which yt-dlp`.
2. **Node.js 18+**: Check with `node --version`.
3. **Linux for protocol features**: Protocol registration scripts target Linux desktop environments.

## Operational Notes

**App version**: Set to `0.0.0` in `package.json`. The `release/` directory uses this version.

**Vite config**: Uses `vite-plugin-electron/simple` which compiles `electron/main.ts` to `dist-electron/main.js` and `electron/preload.ts` to `dist-electron/preload.mjs`.

**App behavior**: Closing window minimizes to tray (not quit). Use tray menu "退出" to exit. `isQuitting` flag controls actual quit. Window uses `autoHideMenuBar`; tray icon prefers `public/icon.png` (Linux tray doesn't render SVG).

## References

- **README.md** - User-facing documentation (features, cat-catch config, build instructions)
- **electron-builder.json5** - Packaging configuration (update `appId` and `productName` before distribution)
- **vite.config.ts** - Vite + Electron plugin configuration
- **tsconfig.json** - TypeScript config for src/ and electron/ (references tsconfig.node.json)
- **run-with-log.sh** - Helper script to run built app with console output
- **register-protocol.sh** - Manual protocol registration script for Linux
