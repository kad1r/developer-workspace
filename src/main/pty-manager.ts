import * as pty from 'node-pty'
import { BrowserWindow } from 'electron'
import os from 'node:os'
import { existsSync } from 'node:fs'
import path from 'node:path'
import type { PtySpawnOptions, ShellKind } from '../shared/types'

let pwshAvailableCache: boolean | null = null
function pwshAvailable(): boolean {
  if (pwshAvailableCache !== null) return pwshAvailableCache
  const pf = process.env['ProgramFiles'] || 'C:\\Program Files'
  const candidates = [
    path.join(pf, 'PowerShell\\7\\pwsh.exe'),
    path.join(pf, 'PowerShell\\7-preview\\pwsh.exe')
  ]
  pwshAvailableCache = candidates.some(existsSync)
  return pwshAvailableCache
}

interface PtyEntry {
  proc: pty.IPty
  shell: ShellKind
}

const ptys = new Map<string, PtyEntry>()

function shellExecutable(kind: ShellKind): { file: string; args: string[] } {
  if (kind === 'cmd') return { file: 'cmd.exe', args: [] }
  if (kind === 'powershell') return { file: 'powershell.exe', args: ['-NoLogo'] }
  // 'wt' and 'pwsh' both run pwsh in-process (Windows Terminal hosts pwsh).
  // wt.exe itself spawns its own window and cannot be embedded into a pty.
  if (pwshAvailable()) return { file: 'pwsh.exe', args: ['-NoLogo'] }
  return { file: 'powershell.exe', args: ['-NoLogo'] }
}

export function spawnPty(opts: PtySpawnOptions, win: BrowserWindow): void {
  if (ptys.has(opts.id)) return
  const { file, args } = shellExecutable(opts.shell)
  const proc = pty.spawn(file, args, {
    name: 'xterm-256color',
    cols: Math.max(opts.cols, 1),
    rows: Math.max(opts.rows, 1),
    cwd: opts.cwd || os.homedir(),
    env: process.env as Record<string, string>,
    useConpty: true
  })
  ptys.set(opts.id, { proc, shell: opts.shell })

  proc.onData((data) => {
    if (!win.isDestroyed()) win.webContents.send('pty:data', { id: opts.id, data })
  })
  proc.onExit(({ exitCode, signal }) => {
    if (!win.isDestroyed())
      win.webContents.send('pty:exit', { id: opts.id, exitCode, signal })
    ptys.delete(opts.id)
  })
}

export function writePty(id: string, data: string): void {
  const e = ptys.get(id)
  if (e) e.proc.write(data)
}

export function resizePty(id: string, cols: number, rows: number): void {
  const e = ptys.get(id)
  if (!e) return
  try {
    e.proc.resize(Math.max(cols, 1), Math.max(rows, 1))
  } catch (err) {
    console.error('[pty] resize failed', id, err)
  }
}

export function killPty(id: string): void {
  const e = ptys.get(id)
  if (!e) return
  try {
    e.proc.kill()
  } catch {
    /* ignore */
  }
  ptys.delete(id)
}

export function aliveCount(): number {
  return ptys.size
}

export function killAll(): void {
  for (const id of [...ptys.keys()]) killPty(id)
}
