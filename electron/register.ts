import { app } from 'electron'
import { execSync } from 'node:child_process'
import { writeFileSync, unlinkSync, existsSync } from 'node:fs'
import path from 'node:path'
import { homedir } from 'node:os'

const PROTOCOL = 'm3u8dl'
const DESKTOP_FILENAME = 'ht-dlp-ui-m3u8dl.desktop'

function getDesktopFilePath(): string {
  return path.join(homedir(), '.local', 'share', 'applications', DESKTOP_FILENAME)
}

function getExecPath(): string {
  if (app.isPackaged) {
    return process.execPath
  }
  // In dev mode, use a wrapper script approach
  const projectRoot = path.join(__dirname, '..')
  return `bash -c "cd '${projectRoot}' && npx electron . %u"`
}

export function registerProtocol(): { success: boolean; message: string } {
  try {
    const execPath = app.isPackaged
      ? `"${process.execPath}" "%u"`
      : getExecPath() + ' %u'

    const desktopEntry = `[Desktop Entry]
Name=HT-DLP-UI m3u8dl Handler
Comment=m3u8dl Download Handler
Exec=${app.isPackaged ? `"${process.execPath}" "%u"` : execPath}
Terminal=false
Type=Application
MimeType=x-scheme-handler/${PROTOCOL};
NoDisplay=true
Categories=Network;
StartupNotify=false
`

    const desktopPath = getDesktopFilePath()
    const dir = path.dirname(desktopPath)

    // Ensure directory exists
    if (!existsSync(dir)) {
      execSync(`mkdir -p "${dir}"`)
    }

    writeFileSync(desktopPath, desktopEntry, 'utf-8')

    // Register the protocol handler
    execSync(`xdg-mime default ${DESKTOP_FILENAME} x-scheme-handler/${PROTOCOL}`)

    // Update desktop database
    try {
      execSync(`update-desktop-database "${dir}"`)
    } catch {
      // Not critical if this fails
    }

    console.log(`[register] Protocol ${PROTOCOL}:// registered successfully`)
    return { success: true, message: `协议 ${PROTOCOL}:// 注册成功` }
  } catch (err: any) {
    console.error('[register] Failed to register protocol:', err)
    return { success: false, message: `注册失败: ${err.message}` }
  }
}

export function unregisterProtocol(): { success: boolean; message: string } {
  try {
    const desktopPath = getDesktopFilePath()

    if (existsSync(desktopPath)) {
      unlinkSync(desktopPath)
    }

    // Update desktop database
    const dir = path.dirname(desktopPath)
    try {
      execSync(`update-desktop-database "${dir}"`)
    } catch {
      // Not critical
    }

    console.log(`[register] Protocol ${PROTOCOL}:// unregistered`)
    return { success: true, message: `协议 ${PROTOCOL}:// 已取消注册` }
  } catch (err: any) {
    console.error('[register] Failed to unregister protocol:', err)
    return { success: false, message: `取消注册失败: ${err.message}` }
  }
}
