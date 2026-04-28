export type ShellKind = 'wt' | 'powershell' | 'pwsh' | 'cmd'

export interface TerminalState {
  id: string
  shell: ShellKind
  cwd?: string
  title?: string
}

export type PaneKind = 'terminal' | 'browser' | 'files'

export interface BrowserPane {
  id: string
  kind: 'browser'
  url: string
  title?: string
}

export interface FilesPane {
  id: string
  kind: 'files'
  path: string
}

export interface TerminalPane extends TerminalState {
  kind: 'terminal'
}

export type Pane = TerminalPane | BrowserPane | FilesPane

export type DockSide = 'left' | 'right'

export interface Dock {
  paneId: string
  side: DockSide
  width: number
}

export interface Workspace {
  id: string
  name: string
  panes: Pane[]
  activePaneId?: string
  dock?: Dock | null
  /** number of columns; undefined = auto (sqrt) */
  columns?: number
}

export type Lang =
  | 'en' | 'tr' | 'es' | 'fr' | 'de' | 'it' | 'pt' | 'ru' | 'ja' | 'zh' | 'ar' | 'ko'

export type ExternalBrowser = 'chrome' | 'edge' | 'opera' | 'brave'

export interface Settings {
  uiFont: string
  terminalFont: string
  uiFontSize: number
  terminalFontSize: number
  language: Lang
  defaultShell: ShellKind
}

export const APP_STATE_VERSION = 2

export interface AppState {
  version: number
  workspaces: Workspace[]
  activeWorkspaceId?: string
  settings: Settings
}

export interface PtySpawnOptions {
  id: string
  shell: ShellKind
  cwd?: string
  cols: number
  rows: number
}

export const DEFAULT_SETTINGS: Settings = {
  uiFont: 'Inter',
  terminalFont: 'JetBrains Mono',
  uiFontSize: 13,
  terminalFontSize: 13,
  language: 'en',
  defaultShell: 'wt'
}

/**
 * Bundled UI fonts (loaded via @fontsource/*).
 * Object Sans / Datatype / Google Sans Code are not freely distributable on
 * fontsource so they are omitted from the bundle. If users have them installed
 * locally they can manually edit settings.json.
 */
export const UI_FONTS = [
  'Inter', 'Roboto', 'Open Sans', 'Rubik', 'DM Sans',
  'Poppins', 'Nunito', 'Ubuntu', 'Manrope', 'Geist'
]

export const MONO_FONTS = [
  'JetBrains Mono', 'Roboto Mono', 'Source Code Pro', 'IBM Plex Mono',
  'Geist Mono', 'Fira Code', 'Red Hat Mono', 'Cascadia Code'
]
