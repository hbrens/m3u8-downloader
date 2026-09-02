/// <reference types="vite-plugin-electron/electron-env" />

declare namespace NodeJS {
  interface ProcessEnv {
    /**
     * The built directory structure
     *
     * ```tree
     * ├─┬─┬ dist
     * │ │ └── index.html
     * │ │
     * │ ├─┬ dist-electron
     * │ │ ├── main.js
     * │ │ └── preload.js
     * │
     * ```
     */
    APP_ROOT: string
    /** /dist/ or /public/ */
    VITE_PUBLIC: string
  }
}

// Used in Renderer process, expose in `preload.ts`
interface Window {
  api: {
    getSettings: () => Promise<any>
    saveSettings: (settings: any) => Promise<boolean>
    getTasks: () => Promise<any[]>
    saveTasks: (tasks: any) => Promise<boolean>
    startDownload: (task: any) => Promise<boolean>
    cancelDownload: (taskId: string) => Promise<boolean>
    registerProtocol: () => Promise<{ success: boolean; message: string }>
    unregisterProtocol: () => Promise<{ success: boolean; message: string }>
    openFolder: (path: string) => Promise<void>
    openFile: (path: string) => Promise<void>
    openExternal: (url: string) => Promise<boolean>
    selectDirectory: () => Promise<string | null>
    selectFile: () => Promise<string | null>
    checkYtdlp: () => Promise<{ available: boolean; version: string }>
    onAddTask: (callback: (task: any) => void) => void
    onDownloadProgress: (callback: (progress: any) => void) => void
    removeAllListeners: (channel: string) => void
  }
}
