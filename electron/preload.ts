import { ipcRenderer, contextBridge } from 'electron'

contextBridge.exposeInMainWorld('api', {
  // Settings
  getSettings: () => ipcRenderer.invoke('get-settings'),
  saveSettings: (settings: any) => ipcRenderer.invoke('save-settings', settings),

  // Tasks persistence
  getTasks: () => ipcRenderer.invoke('get-tasks'),
  saveTasks: (tasks: any) => ipcRenderer.invoke('save-tasks', tasks),

  // Download control
  startDownload: (task: any) => ipcRenderer.invoke('start-download', task),
  cancelDownload: (taskId: string) => ipcRenderer.invoke('cancel-download', taskId),

  // Protocol
  registerProtocol: () => ipcRenderer.invoke('register-protocol'),
  unregisterProtocol: () => ipcRenderer.invoke('unregister-protocol'),

  // File operations
  openFolder: (path: string) => ipcRenderer.invoke('open-folder', path),
  openFile: (path: string) => ipcRenderer.invoke('open-file', path),
  openExternal: (url: string) => ipcRenderer.invoke('open-external', url),
  selectDirectory: () => ipcRenderer.invoke('select-directory'),
  selectFile: () => ipcRenderer.invoke('select-file'),

  // yt-dlp check
  checkYtdlp: () => ipcRenderer.invoke('check-ytdlp'),

  // Events from main process
  onAddTask: (callback: (task: any) => void) => {
    ipcRenderer.on('add-task', (_event, task) => callback(task))
  },
  onLaunchInfo: (callback: (info: any) => void) => {
    ipcRenderer.on('launch-info', (_event, info) => callback(info))
  },
  onDownloadProgress: (callback: (progress: any) => void) => {
    ipcRenderer.on('download-progress', (_event, progress) => callback(progress))
  },
  removeAllListeners: (channel: string) => {
    ipcRenderer.removeAllListeners(channel)
  }
})
