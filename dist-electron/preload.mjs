"use strict";
const electron = require("electron");
electron.contextBridge.exposeInMainWorld("api", {
  // Settings
  getSettings: () => electron.ipcRenderer.invoke("get-settings"),
  saveSettings: (settings) => electron.ipcRenderer.invoke("save-settings", settings),
  // Tasks persistence
  getTasks: () => electron.ipcRenderer.invoke("get-tasks"),
  saveTasks: (tasks) => electron.ipcRenderer.invoke("save-tasks", tasks),
  // Download control
  startDownload: (task) => electron.ipcRenderer.invoke("start-download", task),
  cancelDownload: (taskId) => electron.ipcRenderer.invoke("cancel-download", taskId),
  // Protocol
  registerProtocol: () => electron.ipcRenderer.invoke("register-protocol"),
  unregisterProtocol: () => electron.ipcRenderer.invoke("unregister-protocol"),
  // File operations
  openFolder: (path) => electron.ipcRenderer.invoke("open-folder", path),
  openFile: (path) => electron.ipcRenderer.invoke("open-file", path),
  selectDirectory: () => electron.ipcRenderer.invoke("select-directory"),
  selectFile: () => electron.ipcRenderer.invoke("select-file"),
  // yt-dlp check
  checkYtdlp: () => electron.ipcRenderer.invoke("check-ytdlp"),
  // Events from main process
  onAddTask: (callback) => {
    electron.ipcRenderer.on("add-task", (_event, task) => callback(task));
  },
  onDownloadProgress: (callback) => {
    electron.ipcRenderer.on("download-progress", (_event, progress) => callback(progress));
  },
  removeAllListeners: (channel) => {
    electron.ipcRenderer.removeAllListeners(channel);
  }
});
