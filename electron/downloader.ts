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
  private concurrentFragments: number
  private maxConcurrent = 1
  private activeCount = 0
  private queue: Array<{ task: ParsedTask; callback: (p: DownloadProgress) => void }> = []

  constructor(store: any) {
    this.store = store
    this.ytdlpPath = (store.get('ytdlpPath') as string) || 'yt-dlp'
    this.concurrentFragments = (store.get('concurrentFragments') as number) || 3
  }

  updateSettings(settings: {
    ytdlpPath: string
    concurrentFragments: number
  }): void {
    this.ytdlpPath = settings.ytdlpPath || 'yt-dlp'
    this.concurrentFragments = settings.concurrentFragments || 3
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

    // Output template - use .mp4 directly for m3u8 streams
    const savePath = task.savePath || (this.store.get('savePath') as string) || '.'
    let saveName = (task.saveName || '%(title)s').replace(/[<>|:"*?\/\s\(\)\[\]{}&;$@!`'\\]/g, '_')
    // Truncate to max 200 bytes (Linux limit is 255 bytes, leave room for .mp4.ytdl suffix)
    const encoder = new TextEncoder()
    let encoded = encoder.encode(saveName)
    if (encoded.length > 200) {
      // Find the byte index where we can cut (don't cut in middle of a multi-byte char)
      let cutAt = 200
      while (cutAt > 0 && (encoded[cutAt] & 0xC0) === 0x80) {
        cutAt-- // Skip continuation bytes
      }
      saveName = new TextDecoder().decode(encoded.slice(0, cutAt))
    }
    args.push('-o', `${savePath}/${saveName}.mp4`)

    // Headers
    if (task.headers) {
      for (const [key, val] of Object.entries(task.headers)) {
        args.push('--add-header', `${key}:${val}`)
      }
    }

    // Progress output for parsing
    args.push('--newline')
    args.push('--no-colors')

    // Concurrent fragment downloads for m3u8 streams
    args.push('-N', String(this.concurrentFragments))

    // Force mp4 output format for m3u8 streams
    args.push('--merge-output-format', 'mp4')

    // URL must be last
    args.push(task.url)

    console.log(`[yt-dlp] ${this.ytdlpPath} ${args.map(a => a.includes(' ') ? `"${a}"` : a).join(' ')}`)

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
