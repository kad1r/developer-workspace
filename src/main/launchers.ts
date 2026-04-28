import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import path from 'node:path'
import type { ExternalBrowser } from '../shared/types'

const PROGRAM_FILES = process.env['ProgramFiles'] || 'C:\\Program Files'
const PROGRAM_FILES_X86 =
  process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)'
const LOCAL_APPDATA =
  process.env['LOCALAPPDATA'] ||
  path.join(process.env['USERPROFILE'] || 'C:\\Users\\Default', 'AppData', 'Local')

const candidates: Record<ExternalBrowser, string[]> = {
  chrome: [
    path.join(PROGRAM_FILES, 'Google\\Chrome\\Application\\chrome.exe'),
    path.join(PROGRAM_FILES_X86, 'Google\\Chrome\\Application\\chrome.exe'),
    path.join(LOCAL_APPDATA, 'Google\\Chrome\\Application\\chrome.exe')
  ],
  edge: [
    path.join(PROGRAM_FILES, 'Microsoft\\Edge\\Application\\msedge.exe'),
    path.join(PROGRAM_FILES_X86, 'Microsoft\\Edge\\Application\\msedge.exe')
  ],
  opera: [
    path.join(LOCAL_APPDATA, 'Programs\\Opera\\opera.exe'),
    path.join(LOCAL_APPDATA, 'Programs\\Opera GX\\opera.exe'),
    path.join(PROGRAM_FILES, 'Opera\\opera.exe')
  ],
  brave: [
    path.join(PROGRAM_FILES, 'BraveSoftware\\Brave-Browser\\Application\\brave.exe'),
    path.join(PROGRAM_FILES_X86, 'BraveSoftware\\Brave-Browser\\Application\\brave.exe'),
    path.join(LOCAL_APPDATA, 'BraveSoftware\\Brave-Browser\\Application\\brave.exe')
  ]
}

function findExe(b: ExternalBrowser): string | null {
  for (const p of candidates[b]) if (existsSync(p)) return p
  return null
}

export function launchBrowser(b: ExternalBrowser, url?: string): boolean {
  const exe = findExe(b)
  if (!exe) return false
  const args = url ? [url] : []
  const child = spawn(exe, args, { detached: true, stdio: 'ignore' })
  child.unref()
  return true
}

export function detectBrowsers(): Record<ExternalBrowser, boolean> {
  return {
    chrome: !!findExe('chrome'),
    edge: !!findExe('edge'),
    opera: !!findExe('opera'),
    brave: !!findExe('brave')
  }
}

export function launchWindowsTerminal(cwd?: string): boolean {
  // wt.exe on PATH for installed Windows Terminal
  try {
    const args = cwd ? ['-d', cwd] : []
    const child = spawn('wt.exe', args, { detached: true, stdio: 'ignore', shell: false })
    child.unref()
    return true
  } catch {
    return false
  }
}
