export interface ParsedTask {
  id: string
  url: string
  saveName: string
  savePath: string
  headers: Record<string, string>
  rawArgs: string
  status: 'pending' | 'downloading' | 'completed' | 'failed' | 'cancelled'
  progress: number
  speed: string
  eta: string
  fileSize: string
  error: string
  createdAt: number
}

export function parseProtocolUrl(protocolUrl: string): ParsedTask | null {
  try {
    const prefix = 'ytdlp://'
    if (!protocolUrl.startsWith(prefix)) return null

    const base64Part = protocolUrl.slice(prefix.length)
    const decoded = Buffer.from(base64Part, 'base64').toString('utf-8')

    return parseArgs(decoded)
  } catch (err) {
    console.error('Failed to parse protocol URL:', err)
    return null
  }
}

function parseArgs(argsStr: string): ParsedTask {
  const task: ParsedTask = {
    id: generateId(),
    url: '',
    saveName: '',
    savePath: '',
    headers: {},
    rawArgs: argsStr,
    status: 'pending',
    progress: 0,
    speed: '',
    eta: '',
    fileSize: '',
    error: '',
    createdAt: Date.now()
  }

  const tokens = tokenize(argsStr)

  let i = 0
  while (i < tokens.length) {
    const token = tokens[i]

    if (token === '--save-name' || token === '--saveName') {
      task.saveName = tokens[++i] || ''
    } else if (token === '--save-dir' || token === '--workDir') {
      task.savePath = tokens[++i] || ''
    } else if (token === '--headers' || token === '--header') {
      const headerVal = tokens[++i] || ''
      const colonIdx = headerVal.indexOf(':')
      if (colonIdx > 0) {
        const key = headerVal.substring(0, colonIdx).trim()
        const val = headerVal.substring(colonIdx + 1).trim()
        task.headers[key] = val
      }
    } else if (!token.startsWith('-') && !task.url) {
      task.url = token
    }
    i++
  }

  if (!task.saveName && task.url) {
    try {
      const urlObj = new URL(task.url)
      const pathParts = urlObj.pathname.split('/')
      const last = pathParts[pathParts.length - 1]
      task.saveName = last ? last.replace(/\.[^.]+$/, '') : 'video'
    } catch {
      task.saveName = 'video_' + task.id.slice(0, 6)
    }
  }

  return task
}

function tokenize(input: string): string[] {
  const tokens: string[] = []
  let current = ''
  let inQuote = false
  let quoteChar = ''

  for (let i = 0; i < input.length; i++) {
    const ch = input[i]

    if (inQuote) {
      if (ch === quoteChar) {
        inQuote = false
      } else {
        current += ch
      }
    } else if (ch === '"' || ch === "'") {
      inQuote = true
      quoteChar = ch
    } else if (ch === ' ' || ch === '\t') {
      if (current.length > 0) {
        tokens.push(current)
        current = ''
      }
    } else {
      current += ch
    }
  }

  if (current.length > 0) {
    tokens.push(current)
  }

  return tokens
}

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 8)
}
