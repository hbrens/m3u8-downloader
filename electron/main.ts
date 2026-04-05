import { app, BrowserWindow, ipcMain, shell, Tray, Menu, nativeImage, dialog, Notification } from 'electron'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

import { parseProtocolUrl } from './protocol'
import { DownloadManager } from './downloader'
import { registerProtocol, unregisterProtocol } from './register'
import Store from 'electron-store'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

let isQuitting = false

process.env.APP_ROOT = path.join(__dirname, '..')

export const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL']
export const MAIN_DIST = path.join(process.env.APP_ROOT, 'dist-electron')
export const RENDERER_DIST = path.join(process.env.APP_ROOT, 'dist')

process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL ? path.join(process.env.APP_ROOT, 'public') : RENDERER_DIST

// --- Store ---
const store = new Store({
  defaults: {
    savePath: path.join(app.getPath('downloads'), 'ht-dlp'),
    ytdlpPath: 'yt-dlp',
    maxConcurrent: 3,
    extraArgs: '',
    tasks: [] as any[]
  }
})

let win: BrowserWindow | null = null
let tray: Tray | null = null
let downloadManager: DownloadManager

// --- Window ---
function createWindow(): void {
  win = new BrowserWindow({
    width: 960,
    height: 680,
    minWidth: 800,
    minHeight: 500,
    title: 'HT-DLP UI',
    icon: path.join(process.env.VITE_PUBLIC, 'electron-vite.svg'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.mjs'),
    },
  })

  // Hide instead of close
  win.on('close', (e) => {
    if (!isQuitting) {
      e.preventDefault()
      win?.hide()
    }
  })

  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL)
  } else {
    win.loadFile(path.join(RENDERER_DIST, 'index.html'))
  }
}

// --- Tray ---
function createTray(): void {
  const icon = nativeImage.createFromPath(
    path.join(process.env.VITE_PUBLIC, 'electron-vite.svg')
  )
  tray = new Tray(icon.resize({ width: 16, height: 16 }))
  const contextMenu = Menu.buildFromTemplate([
    {
      label: '显示主窗口',
      click: () => { win?.show(); win?.focus() }
    },
    { type: 'separator' },
    {
      label: '退出',
      click: () => {
        isQuitting = true
        app.quit()
      }
    }
  ])
  tray.setToolTip('HT-DLP UI')
  tray.setContextMenu(contextMenu)
  tray.on('double-click', () => { win?.show(); win?.focus() })
}

// --- Protocol ---
function handleProtocolUrl(url: string): void {
  const task = parseProtocolUrl(url)
  if (task) {
    if (!task.savePath) {
      task.savePath = store.get('savePath') as string
    }
    win?.webContents.send('add-task', task)
    win?.show()
    win?.focus()
  }
}

// --- IPC ---
function setupIpc(): void {
  downloadManager = new DownloadManager(store)

  ipcMain.handle('get-settings', () => ({
    savePath: store.get('savePath'),
    ytdlpPath: store.get('ytdlpPath'),
    maxConcurrent: store.get('maxConcurrent'),
    extraArgs: store.get('extraArgs')
  }))

  ipcMain.handle('save-settings', (_e, settings) => {
    store.set('savePath', settings.savePath)
    store.set('ytdlpPath', settings.ytdlpPath)
    store.set('maxConcurrent', settings.maxConcurrent)
    store.set('extraArgs', settings.extraArgs)
    downloadManager.updateSettings(settings)
    return true
  })

  ipcMain.handle('get-tasks', () => store.get('tasks'))

  ipcMain.handle('save-tasks', (_e, tasks) => {
    store.set('tasks', tasks)
    return true
  })

  ipcMain.handle('start-download', (_e, task) => {
    console.log('[IPC] start-download received:', task.id, task.url)
    downloadManager.startDownload(task, (progress) => {
      win?.webContents.send('download-progress', progress)
      // Desktop notification on complete
      if (progress.status === 'completed') {
        new Notification({
          title: '下载完成',
          body: task.saveName || task.url
        }).show()
      }
    })
    return true
  })

  ipcMain.handle('cancel-download', (_e, taskId: string) => {
    downloadManager.cancelDownload(taskId)
    return true
  })

  ipcMain.handle('register-protocol', () => registerProtocol())
  ipcMain.handle('unregister-protocol', () => unregisterProtocol())

  ipcMain.handle('open-folder', async (_e, folderPath: string) => {
    shell.openPath(folderPath)
  })

  ipcMain.handle('open-file', async (_e, filePath: string) => {
    shell.openPath(filePath)
  })

  ipcMain.handle('select-directory', async () => {
    const result = await dialog.showOpenDialog(win!, {
      properties: ['openDirectory']
    })
    return result.canceled ? null : result.filePaths[0] || null
  })

  ipcMain.handle('select-file', async () => {
    const result = await dialog.showOpenDialog(win!, {
      properties: ['openFile']
    })
    return result.canceled ? null : result.filePaths[0] || null
  })

  ipcMain.handle('check-ytdlp', () => downloadManager.checkYtdlp())
}

// --- Single Instance ---
const gotTheLock = app.requestSingleInstanceLock()

if (!gotTheLock) {
  app.quit()
} else {
  app.on('second-instance', (_event, commandLine) => {
    if (win) {
      if (win.isMinimized()) win.restore()
      win.show()
      win.focus()
    }
    const protocolUrl = commandLine.find((arg) => arg.startsWith('ytdlp://'))
    if (protocolUrl) {
      handleProtocolUrl(protocolUrl)
    }
  })

  app.whenReady().then(() => {
    setupIpc()
    createWindow()
    createTray()

    // Handle protocol URL from launch args
    const protocolUrl = process.argv.find((arg) => arg.startsWith('ytdlp://'))
    if (protocolUrl) {
      setTimeout(() => handleProtocolUrl(protocolUrl), 1500)
    }
  })

  app.on('open-url', (_event, url) => {
    handleProtocolUrl(url)
  })

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit()
      win = null
    }
  })
}
