import { useState } from 'react'
import { useStore } from '../store'
import { useT } from '../useT'

interface Props { onOpenSettings: () => void }

export default function Sidebar({ onOpenSettings }: Props): JSX.Element {
  const t = useT()
  const workspaces = useStore((s) => s.workspaces)
  const activeId = useStore((s) => s.activeWorkspaceId)
  const setActive = useStore((s) => s.setActiveWorkspace)
  const addWs = useStore((s) => s.addWorkspace)
  const renameWs = useStore((s) => s.renameWorkspace)
  const removeWs = useStore((s) => s.removeWorkspace)
  const [editingId, setEditingId] = useState<string | null>(null)

  const onClose = async (id: string, name: string, terms: number): Promise<void> => {
    if (terms > 1) {
      const ok = await window.api.dialog.confirmCloseWorkspace({
        name,
        terminalCount: terms,
        title: t('confirmCloseTitle'),
        message: `'${name}' — ${terms} ${t('panes')}`,
        detail: t('emptyHint'),
        confirm: t('close'),
        cancel: t('cancel')
      })
      if (!ok) return
    }
    const ws = workspaces.find((w) => w.id === id)
    ws?.panes.forEach((p) => {
      if (p.kind === 'terminal') window.api.pty.kill(p.id)
    })
    removeWs(id)
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <span>{t('workspaces')}</span>
        <div style={{ display: 'flex', gap: 4 }}>
          <button onClick={onOpenSettings} title={t('settings')}>⚙</button>
          <button onClick={() => addWs()} title={t('newWorkspace')}>+</button>
        </div>
      </div>
      <div className="ws-list">
        {workspaces.map((w) => {
          const termCount = w.panes.filter((p) => p.kind === 'terminal').length
          const isActive = w.id === activeId
          const isEditing = editingId === w.id
          return (
            <div
              key={w.id}
              className={`ws-item ${isActive ? 'active' : ''}`}
              onClick={() => !isEditing && setActive(w.id)}
              onDoubleClick={() => setEditingId(w.id)}
            >
              {isEditing ? (
                <input
                  autoFocus
                  defaultValue={w.name}
                  onBlur={(e) => {
                    const v = e.target.value.trim()
                    if (v) renameWs(w.id, v)
                    setEditingId(null)
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
                    if (e.key === 'Escape') setEditingId(null)
                  }}
                />
              ) : (
                <>
                  <span style={{ flex: 1 }}>{w.name}</span>
                  <span className="ws-item-count">{w.panes.length}</span>
                  <button
                    className="ws-item-close"
                    onClick={(e) => {
                      e.stopPropagation()
                      void onClose(w.id, w.name, termCount)
                    }}
                    title={t('closeWorkspace')}
                  >
                    ×
                  </button>
                </>
              )}
            </div>
          )
        })}
      </div>
    </aside>
  )
}
