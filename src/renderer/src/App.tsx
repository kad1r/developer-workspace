import { useEffect, useState } from 'react'
import { useStore } from './store'
import Sidebar from './components/Sidebar'
import WorkspaceView from './components/WorkspaceView'
import Settings from './components/Settings'
import { RTL_LANGS } from '../../shared/i18n'
import { useT } from './useT'

export default function App(): JSX.Element {
  const t = useT()
  const hydrated = useStore((s) => s.hydrated)
  const hydrate = useStore((s) => s.hydrate)
  const workspaces = useStore((s) => s.workspaces)
  const activeId = useStore((s) => s.activeWorkspaceId)
  const settings = useStore((s) => s.settings)
  const [settingsOpen, setSettingsOpen] = useState(false)

  useEffect(() => {
    void hydrate()
  }, [hydrate])

  // apply UI font + size + dir to <html>
  useEffect(() => {
    const root = document.documentElement
    root.style.setProperty('--ui-font', `"${settings.uiFont}", system-ui, sans-serif`)
    root.style.setProperty('--ui-font-size', `${settings.uiFontSize}px`)
    root.lang = settings.language
    root.dir = RTL_LANGS.includes(settings.language) ? 'rtl' : 'ltr'
  }, [settings.uiFont, settings.uiFontSize, settings.language])

  if (!hydrated) {
    return <div className="empty-state" style={{ height: '100vh' }}>Loading…</div>
  }

  return (
    <div className="app">
      <Sidebar onOpenSettings={() => setSettingsOpen(true)} />
      <main style={{ position: 'relative', overflow: 'hidden' }}>
        {workspaces.length === 0 && (
          <div className="empty-state" style={{ height: '100%' }}>{t('noWorkspaces')}</div>
        )}
        {workspaces.map((w) => (
          <div
            key={w.id}
            style={{
              position: 'absolute',
              inset: 0,
              display: w.id === activeId ? 'flex' : 'none',
              flexDirection: 'column'
            }}
          >
            <WorkspaceView workspace={w} />
          </div>
        ))}
      </main>
      {settingsOpen && <Settings onClose={() => setSettingsOpen(false)} />}
    </div>
  )
}
