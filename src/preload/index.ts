import { contextBridge, ipcRenderer, IpcRendererEvent } from 'electron'
import type { AppState, ExternalBrowser, PtySpawnOptions } from '../shared/types'

type DataHandler = (payload: { id: string; data: string }) => void
type ExitHandler = (payload: {
  id: string
  exitCode: number
  signal?: number
}) => void

const api = {
  state: {
    load: (): Promise<AppState | null> => ipcRenderer.invoke('state:load'),
    save: (s: AppState): void => ipcRenderer.send('state:save', s),
    flush: (): Promise<void> => ipcRenderer.invoke('state:flush')
  },
  pty: {
    spawn: (opts: PtySpawnOptions): Promise<boolean> =>
      ipcRenderer.invoke('pty:spawn', opts),
    write: (id: string, data: string): void =>
      ipcRenderer.send('pty:write', id, data),
    resize: (id: string, cols: number, rows: number): void =>
      ipcRenderer.send('pty:resize', id, cols, rows),
    kill: (id: string): void => ipcRenderer.send('pty:kill', id),
    onData: (h: DataHandler): (() => void) => {
      const wrap = (_: IpcRendererEvent, p: Parameters<DataHandler>[0]): void =>
        h(p)
      ipcRenderer.on('pty:data', wrap)
      return () => ipcRenderer.removeListener('pty:data', wrap)
    },
    onExit: (h: ExitHandler): (() => void) => {
      const wrap = (_: IpcRendererEvent, p: Parameters<ExitHandler>[0]): void =>
        h(p)
      ipcRenderer.on('pty:exit', wrap)
      return () => ipcRenderer.removeListener('pty:exit', wrap)
    }
  },
  dialog: {
    confirmCloseWorkspace: (args: {
      name: string
      terminalCount: number
      title: string
      message: string
      detail: string
      confirm: string
      cancel: string
    }): Promise<boolean> =>
      ipcRenderer.invoke('dialog:confirmCloseWorkspace', args)
  },
  launch: {
    browser: (b: ExternalBrowser, url?: string): Promise<boolean> =>
      ipcRenderer.invoke('launch:browser', b, url),
    windowsTerminal: (cwd?: string): Promise<boolean> =>
      ipcRenderer.invoke('launch:wt', cwd),
    detect: (): Promise<Record<ExternalBrowser, boolean>> =>
      ipcRenderer.invoke('launch:detect')
  },
  fs: {
    list: (
      dir: string
    ): Promise<{
      cwd: string
      parent: string
      entries: { name: string; isDir: boolean; path: string }[]
    }> => ipcRenderer.invoke('fs:list', dir),
    home: (): Promise<string> => ipcRenderer.invoke('fs:home')
  },
  shellOps: {
    openPath: (p: string): Promise<string> =>
      ipcRenderer.invoke('shell:openPath', p),
    showItemInFolder: (p: string): Promise<boolean> =>
      ipcRenderer.invoke('shell:showItemInFolder', p)
  }
}

contextBridge.exposeInMainWorld('api', api)

export type Api = typeof api
