import { useEffect, useState } from 'react'
import { useStore } from '../store'
import { useT } from '../useT'
import PaneGrid from './PaneGrid'
import type {
  ExternalBrowser,
  ShellKind,
  Workspace
} from '../../../shared/types'

interface Props { workspace: Workspace }

export default function WorkspaceView({ workspace }: Props): JSX.Element {
  const t = useT()
  const addTerminal = useStore((s) => s.addTerminal)
  const addBrowser = useStore((s) => s.addBrowser)
  const addFiles = useStore((s) => s.addFiles)
  const setColumns = useStore((s) => s.setColumns)
  const defaultShell = useStore((s) => s.settings.defaultShell)
  const [shell, setShell] = useState<ShellKind>(defaultShell)
  const [browsers, setBrowsers] = useState<Record<ExternalBrowser, boolean>>({
    chrome: false, edge: false, opera: false, brave: false
  })

  useEffect(() => setShell(defaultShell), [defaultShell])
  useEffect(() => {
    void window.api.launch.detect().then(setBrowsers)
  }, [])

  const launchExternal = (b: ExternalBrowser): void => {
    void window.api.launch.browser(b)
  }

  return (
    <section className="workspace">
      <div className="workspace-toolbar">
        <strong>{workspace.name}</strong>
        <span style={{ color: 'var(--fg-dim)', fontSize: 11 }}>
          {workspace.panes.length} {t(workspace.panes.length === 1 ? 'pane' : 'panes')}
        </span>
        <span className="spacer" />
        <label style={{ color: 'var(--fg-dim)', fontSize: 11 }}>cols</label>
        <select
          value={workspace.columns ?? 'auto'}
          onChange={(e) => {
            const v = e.target.value
            setColumns(workspace.id, v === 'auto' ? undefined : parseInt(v, 10))
          }}
        >
          <option value="auto">auto</option>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <option key={n} value={n}>{n}</option>
          ))}
        </select>
        <select value={shell} onChange={(e) => setShell(e.target.value as ShellKind)}>
          <option value="wt">{t('shell.wt')}</option>
          <option value="pwsh">{t('shell.pwsh')}</option>
          <option value="powershell">{t('shell.powershell')}</option>
          <option value="cmd">{t('shell.cmd')}</option>
        </select>
        <button onClick={() => addTerminal(workspace.id, shell)}>{t('addTerminal')}</button>
        <button onClick={() => addBrowser(workspace.id)}>{t('addBrowser')}</button>
        <button onClick={() => addFiles(workspace.id)}>{t('addFiles')}</button>
        <button
          onClick={() => void window.api.launch.windowsTerminal()}
          title={t('externalTerminal')}
        >
          ⏏ wt
        </button>
        <ExternalBrowserMenu browsers={browsers} onPick={launchExternal} t={t} />
      </div>
      <PaneGrid workspace={workspace} />
    </section>
  )
}

function ExternalBrowserMenu({
  browsers, onPick, t
}: {
  browsers: Record<ExternalBrowser, boolean>
  onPick: (b: ExternalBrowser) => void
  t: (k: string) => string
}): JSX.Element {
  const [open, setOpen] = useState(false)
  const list: ExternalBrowser[] = ['chrome', 'edge', 'opera', 'brave']
  return (
    <div style={{ position: 'relative' }}>
      <button onClick={() => setOpen((o) => !o)} title={t('externalBrowser')}>
        ⏏ {t('externalBrowser')}
      </button>
      {open && (
        <div className="dropdown" onMouseLeave={() => setOpen(false)}>
          {list.map((b) => (
            <button
              key={b}
              className="dropdown-item"
              disabled={!browsers[b]}
              onClick={() => {
                onPick(b)
                setOpen(false)
              }}
            >
              {t(`browser.${b}`)} {!browsers[b] ? ' (n/a)' : ''}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
