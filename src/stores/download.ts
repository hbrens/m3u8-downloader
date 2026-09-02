import { defineStore } from 'pinia'
import { ref, computed, toRaw } from 'vue'

export interface Task {
  id: string
  url: string
  saveName: string
  savePath: string
  headers: Record<string, string>
  /** Source page the stream was sent from; absent for manually added and older tasks */
  webpageUrl?: string
  rawArgs: string
  status: 'pending' | 'downloading' | 'completed' | 'failed' | 'cancelled'
  progress: number
  speed: string
  eta: string
  fileSize: string
  error: string
  createdAt: number
  fragCurrent?: number
  fragTotal?: number
}

export const useDownloadStore = defineStore('download', () => {
  const tasks = ref<Task[]>([])
  // FIFO queue for tasks waiting to be submitted to the main process
  const startAllQueue = ref<string[]>([])

  const pendingTasks = computed(() => tasks.value.filter(t => t.status === 'pending'))
  const downloadingTasks = computed(() => tasks.value.filter(t => t.status === 'downloading'))
  const completedTasks = computed(() => tasks.value.filter(t => t.status === 'completed'))
  const failedTasks = computed(() => tasks.value.filter(t => t.status === 'failed'))

  async function loadTasks(): Promise<void> {
    const saved = await window.api.getTasks()
    if (Array.isArray(saved) && saved.length > 0) {
      // Reset downloading/pending tasks to pending on reload
      tasks.value = saved.map(t => ({
        ...t,
        status: t.status === 'downloading' ? 'pending' : t.status,
        progress: t.status === 'downloading' ? 0 : t.progress,
        speed: '',
        eta: ''
      }))
    }
  }

  async function persistTasks(): Promise<void> {
    await window.api.saveTasks(tasks.value)
  }

  function isStartableStatus(status: Task['status']): boolean {
    return status === 'pending' || status === 'failed' || status === 'cancelled'
  }

  function removeFromQueue(taskId: string): void {
    startAllQueue.value = startAllQueue.value.filter(id => id !== taskId)
  }

  function enqueueTask(taskId: string): void {
    if (!startAllQueue.value.includes(taskId)) {
      startAllQueue.value.push(taskId)
    }
  }

  function addTask(task: Task): void {
    // Check for duplicate URL
    const existing = tasks.value.find(t => t.url === task.url && t.status !== 'completed')
    if (existing) {
      return
    }
    tasks.value.push(task)
    persistTasks()
    // Only auto-queue if there's an active download
    if (downloadingTasks.value.length > 0) {
      enqueueTask(task.id)
      persistTasks()
    }
  }

  function removeTask(taskId: string): void {
    const idx = tasks.value.findIndex(t => t.id === taskId)
    if (idx !== -1) {
      const task = tasks.value[idx]
      removeFromQueue(taskId)
      if (task.status === 'downloading') {
        window.api.cancelDownload(taskId)
      }
      tasks.value.splice(idx, 1)
      persistTasks()
    }
  }

  async function startTask(taskId: string): Promise<void> {
    const task = tasks.value.find(t => t.id === taskId)
    if (!task || !isStartableStatus(task.status)) {
      return
    }

    if (downloadingTasks.value.length > 0) {
      enqueueTask(taskId)
      persistTasks()
      return
    }

    removeFromQueue(taskId)
    task.status = 'downloading'
    task.progress = 0
    task.error = ''
    task.speed = ''
    task.eta = ''
    // Must convert reactive proxy to plain object for IPC serialization
    const plainTask = JSON.parse(JSON.stringify(toRaw(task)))
    await window.api.startDownload(plainTask)
    persistTasks()
  }

  async function cancelTask(taskId: string): Promise<void> {
    const task = tasks.value.find(t => t.id === taskId)
    if (!task) {
      return
    }

    removeFromQueue(taskId)

    if (task.status === 'downloading') {
      await window.api.cancelDownload(taskId)
      task.status = 'cancelled'
      task.speed = ''
      task.eta = ''
      persistTasks()
      return
    }

    if (isStartableStatus(task.status)) {
      task.status = 'cancelled'
      task.speed = ''
      task.eta = ''
      persistTasks()
    }
  }

  function updateProgress(progress: {
    taskId: string
    status: Task['status']
    progress: number
    speed: string
    eta: string
    fileSize: string
    error: string
    fragCurrent?: number
    fragTotal?: number
  }): void {
    const task = tasks.value.find(t => t.id === progress.taskId)
    if (task) {
      task.status = progress.status
      task.progress = progress.progress
      task.speed = progress.speed
      task.eta = progress.eta
      task.fileSize = progress.fileSize
      if (progress.fragCurrent !== undefined) task.fragCurrent = progress.fragCurrent
      if (progress.fragTotal !== undefined) task.fragTotal = progress.fragTotal
      if (progress.error) {
        task.error = progress.error
      }
      if (progress.status === 'completed' || progress.status === 'failed') {
        persistTasks()
        // Auto-start next in startAll queue (FIFO)
        _startNextInQueue()
      }
    }
  }

  function startAll(): void {
    const toStart = tasks.value.filter(t => t.status === 'pending' || t.status === 'failed' || t.status === 'cancelled')
    if (toStart.length === 0) return

    for (const task of toStart) {
      enqueueTask(task.id)
    }

    const activeTask = tasks.value.find(t => t.status === 'downloading')
    if (!activeTask) {
      void _startNextInQueue()
    } else {
      persistTasks()
    }
  }

  async function _startNextInQueue(): Promise<void> {
    if (startAllQueue.value.length === 0) return
    const nextId = startAllQueue.value.shift()!
    const task = tasks.value.find(t => t.id === nextId)
    if (task && isStartableStatus(task.status)) {
      await startTask(nextId)
    } else {
      await _startNextInQueue()
    }
  }

  function cancelAll(): void {
    const queuedIds = [...startAllQueue.value]
    startAllQueue.value = []

    queuedIds.forEach((taskId) => {
      const task = tasks.value.find(t => t.id === taskId)
      if (task && isStartableStatus(task.status)) {
        task.status = 'cancelled'
        task.speed = ''
        task.eta = ''
      }
    })

    tasks.value
      .filter(t => t.status === 'downloading')
      .forEach(t => cancelTask(t.id))

    persistTasks()
  }

  function clearCompleted(): void {
    tasks.value = tasks.value.filter(t => t.status !== 'completed')
    persistTasks()
  }

  function clearAll(): void {
    startAllQueue.value = []
    tasks.value
      .filter(t => t.status === 'downloading')
      .forEach(t => window.api.cancelDownload(t.id))
    tasks.value = []
    persistTasks()
  }

  return {
    tasks,
    pendingTasks,
    downloadingTasks,
    completedTasks,
    failedTasks,
    loadTasks,
    persistTasks,
    addTask,
    removeTask,
    startTask,
    cancelTask,
    updateProgress,
    startAll,
    cancelAll,
    clearCompleted,
    clearAll
  }
})
