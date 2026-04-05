import { spawn, ChildProcess, execFile } from 'node:child_process'
import type { ParsedTask } from './protocol'
// electron-store instance passed via constructor

export interface DownloadProgress {
  taskId: string
  status: ParsedTask['status']
  progress: number
  speed: string
  eta: string
  fileSize: string
  error: string
  fragCurrent?: number
  fragTotal?: number
}

export class DownloadManager {
  private processes: Map<string, ChildProcess> = new Map()
  private store: any
  private ytdlpPath: string
  private maxConcurrent: number
  private extraArgs: string
  private activeCount = 0
  private queue: Array<{ task: ParsedTask; callback: (p: DownloadProgress) => void }> = []

  constructor(store: any) {
    this.store = store
    this.ytdlpPath = (store.get('ytdlpPath') as string) || 'yt-dlp'
    this.maxConcurrent = (store.get('maxConcurrent') as number) || 3
    this.extraArgs = (store.get('extraArgs') as string) || ''
  }

  updateSettings(settings: {
    ytdlpPath: string
    maxConcurrent: number
    extraArgs: string
  }): void {
    this.ytdlpPath = settings.ytdlpPath || 'yt-dlp'
    this.maxConcurrent = settings.maxConcurrent || 3
    this.extraArgs = settings.extraArgs || ''
  }

  startDownload(
    task: ParsedTask,
    callback: (progress: DownloadProgress) => void
  ): void {
    if (this.activeCount >= this.maxConcurrent) {
      this.queue.push({ task, callback })
      return
    }
    this._executeDownload(task, callback)
  }

  private _executeDownload(
    task: ParsedTask,
    callback: (progress: DownloadProgress) => void
  ): void {
    this.activeCount++

    const args: string[] = []

    // Output template
    const savePath = task.savePath || (this.store.get('savePath') as string) || '.'
    const saveName = task.saveName || '%(title)s'
    args.push('-o', `${savePath}/${saveName}.%(ext)s`)

    // Headers
    if (task.headers) {
      for (const [key, val] of Object.entries(task.headers)) {
        args.push('--add-header', `${key}:${val}`)
      }
    }

    // Progress output for parsing
    args.push('--newline')
    args.push('--no-colors')

    // Extra args from settings
    if (this.extraArgs) {
      const extra = this.extraArgs.trim().split(/\s+/)
      args.push(...extra)
    }

    // URL must be last
    args.push(task.url)

    console.log(`[yt-dlp] ${this.ytdlpPath} ${args.join(' ')}`)

    const proc = spawn(this.ytdlpPath, args, {
      stdio: ['ignore', 'pipe', 'pipe']
    })

    this.processes.set(task.id, proc)

    let lastProgress: DownloadProgress = {
      taskId: task.id,
      status: 'downloading',
      progress: 0,
      speed: '',
      eta: '',
      fileSize: '',
      error: ''
    }

    callback(lastProgress)

    const handleOutput = (data: Buffer): void => {
      const lines = data.toString().split('\n')
      for (const line of lines) {
        const trimmed = line.trim()
        if (!trimmed) continue

        // Parse yt-dlp progress lines like:
        // [download]  45.2% of ~50.00MiB at 2.50MiB/s ETA 00:11
        // [download]   3.1% of ~ 961.35MiB at    1.71MiB/s ETA 09:08 (frag 59/1865)
        const progressMatch = trimmed.match(
          /\[download\]\s+([\d.]+)%\s+of\s+~?\s*([\d.]+\S+)\s+at\s+([\d.]+\S+)\s+ETA\s+(\S+)\s*(?:\(frag\s+(\d+)\/(\d+)\))?/
        )
        if (progressMatch) {
          lastProgress = {
            ...lastProgress,
            progress: parseFloat(progressMatch[1]),
            fileSize: progressMatch[2],
            speed: progressMatch[3],
            eta: progressMatch[4],
            fragCurrent: progressMatch[5] ? parseInt(progressMatch[5]) : undefined,
            fragTotal: progressMatch[6] ? parseInt(progressMatch[6]) : undefined
          }
          callback(lastProgress)
          continue
        }

        // [download] 100% of 50.00MiB in 00:20
        const doneMatch = trimmed.match(
          /\[download\]\s+100%\s+of\s+~?([\d.]+\S+)/
        )
        if (doneMatch) {
          lastProgress = {
            ...lastProgress,
            progress: 100,
            fileSize: doneMatch[1],
            speed: '',
            eta: ''
          }
          callback(lastProgress)
          continue
        }

        // [Merger] or [FixupM3u8] lines indicate post-processing
        if (trimmed.startsWith('[Merger]') || trimmed.startsWith('[FixupM3u8]')) {
          lastProgress = { ...lastProgress, progress: 100, eta: '合并中...' }
          callback(lastProgress)
        }
      }
    }

    proc.stdout?.on('data', handleOutput)
    proc.stderr?.on('data', handleOutput)

    proc.on('close', (code) => {
      this.processes.delete(task.id)
      this.activeCount--

      if (code === 0) {
        callback({
          ...lastProgress,
          status: 'completed',
          progress: 100,
          speed: '',
          eta: ''
        })
      } else if (lastProgress.status !== 'cancelled') {
        callback({
          ...lastProgress,
          status: 'failed',
          error: `yt-dlp exited with code ${code}`
        })
      }

      this._processQueue()
    })

    proc.on('error', (err) => {
      this.processes.delete(task.id)
      this.activeCount--
      callback({
        ...lastProgress,
        status: 'failed',
        error: err.message
      })
      this._processQueue()
    })
  }

  private _processQueue(): void {
    while (this.activeCount < this.maxConcurrent && this.queue.length > 0) {
      const next = this.queue.shift()!
      this._executeDownload(next.task, next.callback)
    }
  }

  cancelDownload(taskId: string): void {
    const proc = this.processes.get(taskId)
    if (proc) {
      proc.kill('SIGTERM')
      this.processes.delete(taskId)
    }
  }

  async checkYtdlp(): Promise<{ available: boolean; version: string }> {
    return new Promise((resolve) => {
      execFile(this.ytdlpPath, ['--version'], (error, stdout) => {
        if (error) {
          resolve({ available: false, version: '' })
        } else {
          resolve({ available: true, version: stdout.trim() })
        }
      })
    })
  }
}
