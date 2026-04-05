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
    // Strip surrounding quotes (browser/OS may wrap the URL in quotes)
    protocolUrl = protocolUrl.replace(/^['"]|['"]$/g, '')

    // Support multiple URL formats:
    // 1. m3u8dl://... (normal)
    // 2. m3u8dl:%2F%2F... (URL-encoded from command line)
    // 3. m3u8dl:... (short form)
    let prefix = 'm3u8dl://'
    let argsStr = protocolUrl

    if (protocolUrl.startsWith(prefix)) {
      argsStr = protocolUrl.slice(prefix.length)
    } else if (protocolUrl.startsWith('m3u8dl:%2F%2F')) {
      // URL-encoded ://
      prefix = 'm3u8dl:%2F%2F'
      argsStr = protocolUrl.slice(prefix.length)
    } else if (protocolUrl.startsWith('m3u8dl:')) {
      prefix = 'm3u8dl:'
      argsStr = protocolUrl.slice(prefix.length)
    } else {
      console.log('[Protocol] URL does not start with m3u8dl prefix, got:', protocolUrl.slice(0, 50))
      return null
    }

    console.log('[Protocol] Raw args string:', argsStr.slice(0, 200))

    // URL decode (处理 %XX 编码)
    const decoded = decodeURIComponent(argsStr)
    console.log('[Protocol] Decoded:', decoded.slice(0, 200))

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
  console.log('[Protocol] Tokens:', tokens)

  let i = 0
  while (i < tokens.length) {
    const token = tokens[i]

    if (token === '--save-name' || token === '--saveName') {
      task.saveName = tokens[++i] || ''
    } else if (token === '--save-dir' || token === '--workDir') {
      task.savePath = tokens[++i] || ''
    } else if (token === '--headers' || token === '--header' || token === '-H') {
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

  // 检查是否解析到 URL
  if (!task.url) {
    console.log('[Protocol] Warning: No URL found in tokens')
    // 如果没有找到 URL，把整个字符串当作 URL（用于调试）
    if (tokens.length > 0) {
      task.url = tokens[0].replace(/^["']|["']$/g, '')
      console.log('[Protocol] Using first token as URL:', task.url.slice(0, 100))
    }
  }

  console.log('[Protocol] Parsed task:', JSON.stringify(task, null, 2).slice(0, 500))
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
