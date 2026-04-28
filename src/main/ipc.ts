import { ipcMain, BrowserWindow, dialog, shell } from 'electron'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { spawnPty, writePty, resizePty, killPty } from './pty-manager'
import { loadState, saveStateDebounced, flushState } from './state'
import { detectBrowsers, launchBrowser, launchWindowsTerminal } from './launchers'
import type { AppState, ExternalBrowser, PtySpawnOptions } from '../shared/types'

export function registerIpc(win: BrowserWindow): void {
  ipcMain.handle('state:load', async () => loadState())
  ipcMain.on('state:save', (_e, state: AppState) => saveStateDebounced(state))
  ipcMain.handle('state:flush', async () => flushState())

  ipcMain.handle('pty:spawn', (_e, opts: PtySpawnOptions) => {
    spawnPty(opts, win)
    return true
  })
  ipcMain.on('pty:write', (_e, id: string, data: string) => writePty(id, data))
  ipcMain.on('pty:resize', (_e, id: string, cols: number, rows: number) =>
    resizePty(id, cols, rows)
  )
  ipcMain.on('pty:kill', (_e, id: string) => killPty(id))

  ipcMain.handle(
    'dialog:confirmCloseWorkspace',
    async (
      _e,
      args: {
        name: string
        terminalCount: number
        title: string
        message: string
        detail: string
        confirm: string
        cancel: string
      }
    ) => {
      const res = await dialog.showMessageBox(win, {
        type: 'warning',
        buttons: [args.confirm, args.cancel],
        defaultId: 1,
        cancelId: 1,
        title: args.title,
        message: args.message,
        detail: args.detail
      })
      return res.response === 0
    }
  )

  ipcMain.handle('fs:list', async (_e, dir: string) => {
    const target = dir || os.homedir()
    const items = await fs.readdir(target, { withFileTypes: true })
    return {
      cwd: path.resolve(target),
      parent: path.dirname(path.resolve(target)),
      entries: items.map((d) => ({
        name: d.name,
        isDir: d.isDirectory(),
        path: path.join(target, d.name)
      }))
    }
  })

  ipcMain.handle('fs:home', () => os.homedir())

  ipcMain.handle('shell:openPath', async (_e, p: string) => shell.openPath(p))
  ipcMain.handle('shell:showItemInFolder', (_e, p: string) => {
    shell.showItemInFolder(p)
    return true
  })

  ipcMain.handle('launch:browser', (_e, b: ExternalBrowser, url?: string) =>
    launchBrowser(b, url)
  )
  ipcMain.handle('launch:wt', (_e, cwd?: string) => launchWindowsTerminal(cwd))
  ipcMain.handle('launch:detect', () => detectBrowsers())
}
