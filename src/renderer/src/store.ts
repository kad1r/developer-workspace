import { create } from 'zustand'
import {
  APP_STATE_VERSION,
  DEFAULT_SETTINGS,
  type AppState,
  type BrowserPane,
  type DockSide,
  type FilesPane,
  type Pane,
  type Settings,
  type ShellKind,
  type TerminalPane,
  type Workspace
} from '../../shared/types'

const uid = (): string =>
  Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

function nextWorkspaceName(existing: Workspace[]): string {
  const used = new Set<number>()
  for (const w of existing) {
    const m = /^Workspace\s+(\d+)$/i.exec(w.name)
    if (m) used.add(parseInt(m[1], 10))
  }
  let n = 1
  while (used.has(n)) n++
  return `Workspace ${n}`
}

interface Store extends AppState {
  hydrated: boolean
  hydrate: () => Promise<void>

  addWorkspace: (name?: string) => string
  removeWorkspace: (id: string) => void
  renameWorkspace: (id: string, name: string) => void
  setActiveWorkspace: (id: string) => void
  setColumns: (workspaceId: string, columns: number | undefined) => void

  addPane: (workspaceId: string, pane: Pane) => string
  removePane: (workspaceId: string, paneId: string) => void
  updatePane: (workspaceId: string, paneId: string, patch: Partial<Pane>) => void
  setActivePane: (workspaceId: string, paneId: string) => void
  /** Move pane `srcId` to the position currently occupied by `targetId`. */
  movePaneToTargetPos: (workspaceId: string, srcId: string, targetId: string) => void

  addTerminal: (workspaceId: string, shell?: ShellKind, cwd?: string) => string
  addBrowser: (workspaceId: string, url?: string) => string
  addFiles: (workspaceId: string, path?: string) => string

  setDock: (workspaceId: string, paneId: string, side: DockSide) => void
  setDockWidth: (workspaceId: string, width: number) => void
  clearDock: (workspaceId: string) => void

  updateSettings: (patch: Partial<Settings>) => void
}

const defaultState = (): AppState => {
  const ws: Workspace = {
    id: uid(),
    name: 'Workspace 1',
    panes: [],
    activePaneId: undefined,
    dock: null,
    columns: undefined
  }
  return {
    version: APP_STATE_VERSION,
    workspaces: [ws],
    activeWorkspaceId: ws.id,
    settings: { ...DEFAULT_SETTINGS }
  }
}

export const useStore = create<Store>((set, get) => {
  const persist = (): void => {
    const { workspaces, activeWorkspaceId, settings } = get()
    window.api.state.save({
      version: APP_STATE_VERSION,
      workspaces,
      activeWorkspaceId,
      settings
    })
  }

  return {
    ...defaultState(),
    hydrated: false,

    hydrate: async () => {
      const loaded = await window.api.state.load()
      if (loaded && loaded.workspaces?.length) {
        set({
          workspaces: loaded.workspaces.map((w) => ({ dock: null, ...w })),
          activeWorkspaceId: loaded.activeWorkspaceId ?? loaded.workspaces[0].id,
          settings: { ...DEFAULT_SETTINGS, ...(loaded.settings || {}) },
          hydrated: true
        })
      } else {
        set({ ...defaultState(), hydrated: true })
      }
    },

    addWorkspace: (name) => {
      const id = uid()
      const ws: Workspace = {
        id,
        name: name || nextWorkspaceName(get().workspaces),
        panes: [],
        activePaneId: undefined,
        dock: null
      }
      set((s) => ({ workspaces: [...s.workspaces, ws], activeWorkspaceId: id }))
      persist()
      return id
    },

    removeWorkspace: (id) => {
      set((s) => {
        const workspaces = s.workspaces.filter((w) => w.id !== id)
        let active = s.activeWorkspaceId
        if (active === id) active = workspaces[0]?.id
        return { workspaces, activeWorkspaceId: active }
      })
      persist()
    },

    renameWorkspace: (id, name) => {
      set((s) => ({
        workspaces: s.workspaces.map((w) => (w.id === id ? { ...w, name } : w))
      }))
      persist()
    },

    setActiveWorkspace: (id) => {
      set({ activeWorkspaceId: id })
      persist()
    },

    setColumns: (workspaceId, columns) => {
      set((s) => ({
        workspaces: s.workspaces.map((w) =>
          w.id === workspaceId ? { ...w, columns } : w
        )
      }))
      persist()
    },

    movePaneToTargetPos: (workspaceId, srcId, targetId) => {
      if (srcId === targetId) return
      set((s) => ({
        workspaces: s.workspaces.map((w) => {
          if (w.id !== workspaceId) return w
          const srcIdx = w.panes.findIndex((p) => p.id === srcId)
          const tgtIdx = w.panes.findIndex((p) => p.id === targetId)
          if (srcIdx < 0 || tgtIdx < 0) return w
          const next = w.panes.slice()
          const [moved] = next.splice(srcIdx, 1)
          next.splice(tgtIdx, 0, moved)
          return { ...w, panes: next }
        })
      }))
      persist()
    },

    addPane: (workspaceId, pane) => {
      set((s) => ({
        workspaces: s.workspaces.map((w) =>
          w.id === workspaceId
            ? { ...w, panes: [...w.panes, pane], activePaneId: pane.id }
            : w
        )
      }))
      persist()
      return pane.id
    },

    removePane: (workspaceId, paneId) => {
      set((s) => ({
        workspaces: s.workspaces.map((w) => {
          if (w.id !== workspaceId) return w
          const panes = w.panes.filter((p) => p.id !== paneId)
          const activePaneId =
            w.activePaneId === paneId
              ? panes[panes.length - 1]?.id
              : w.activePaneId
          // if docked pane removed, clear dock
          const dock = w.dock?.paneId === paneId ? null : w.dock
          return { ...w, panes, activePaneId, dock }
        })
      }))
      persist()
    },

    updatePane: (workspaceId, paneId, patch) => {
      set((s) => ({
        workspaces: s.workspaces.map((w) =>
          w.id !== workspaceId
            ? w
            : {
                ...w,
                panes: w.panes.map((p) =>
                  p.id === paneId ? ({ ...p, ...patch } as Pane) : p
                )
              }
        )
      }))
      persist()
    },

    setActivePane: (workspaceId, paneId) => {
      set((s) => ({
        workspaces: s.workspaces.map((w) =>
          w.id === workspaceId ? { ...w, activePaneId: paneId } : w
        )
      }))
    },

    addTerminal: (workspaceId, shell, cwd) => {
      const useShell = shell ?? get().settings.defaultShell
      const pane: TerminalPane = {
        id: uid(),
        kind: 'terminal',
        shell: useShell,
        cwd
      }
      return get().addPane(workspaceId, pane)
    },

    addBrowser: (workspaceId, url = 'https://www.google.com') => {
      const pane: BrowserPane = { id: uid(), kind: 'browser', url }
      return get().addPane(workspaceId, pane)
    },

    addFiles: (workspaceId, path = '') => {
      const pane: FilesPane = { id: uid(), kind: 'files', path }
      return get().addPane(workspaceId, pane)
    },

    setDock: (workspaceId, paneId, side) => {
      set((s) => ({
        workspaces: s.workspaces.map((w) =>
          w.id !== workspaceId
            ? w
            : { ...w, dock: { paneId, side, width: w.dock?.width ?? 420 } }
        )
      }))
      persist()
    },

    setDockWidth: (workspaceId, width) => {
      set((s) => ({
        workspaces: s.workspaces.map((w) =>
          w.id !== workspaceId || !w.dock
            ? w
            : { ...w, dock: { ...w.dock, width } }
        )
      }))
      persist()
    },

    clearDock: (workspaceId) => {
      set((s) => ({
        workspaces: s.workspaces.map((w) =>
          w.id === workspaceId ? { ...w, dock: null } : w
        )
      }))
      persist()
    },

    updateSettings: (patch) => {
      set((s) => ({ settings: { ...s.settings, ...patch } }))
      persist()
    }
  }
})
