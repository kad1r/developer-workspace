import type { DragEvent as RDragEvent, HTMLAttributes, MouseEvent as RMouseEvent } from 'react'
import { useMemo, useRef, useState } from 'react'
import type { DockSide, Pane, Workspace } from '../../../shared/types'
import { useStore } from '../store'
import { useT } from '../useT'
import TerminalView from './Terminal'
import BrowserPane from './BrowserPane'
import FilesPane from './FilesPane'

const DRAG_TYPE = 'application/x-wspace-pane'

function gridDims(n: number, fixedCols?: number): { cols: number; rows: number } {
  if (n <= 0) return { cols: fixedCols ?? 1, rows: 1 }
  const cols = fixedCols && fixedCols > 0 ? fixedCols : Math.ceil(Math.sqrt(n))
  const rows = Math.ceil(n / cols)
  return { cols, rows }
}

interface Props { workspace: Workspace }

export default function PaneGrid({ workspace }: Props): JSX.Element {
  const t = useT()
  const setActivePane = useStore((s) => s.setActivePane)
  const removePane = useStore((s) => s.removePane)
  const updatePane = useStore((s) => s.updatePane)
  const setDock = useStore((s) => s.setDock)
  const clearDock = useStore((s) => s.clearDock)
  const setDockWidth = useStore((s) => s.setDockWidth)
  const movePaneToTargetPos = useStore((s) => s.movePaneToTargetPos)
  const [dragging, setDragging] = useState(false)
  const [dragKind, setDragKind] = useState<'browser' | 'other' | null>(null)

  const onClosePane = (p: Pane): void => {
    if (p.kind === 'terminal') window.api.pty.kill(p.id)
    removePane(workspace.id, p.id)
  }

  const dock = workspace.dock || null
  const dockedPane = dock ? workspace.panes.find((p) => p.id === dock.paneId) : null
  const gridPanes = dockedPane
    ? workspace.panes.filter((p) => p.id !== dockedPane.id)
    : workspace.panes
  const { cols, rows } = useMemo(
    () => gridDims(gridPanes.length, workspace.columns),
    [gridPanes.length, workspace.columns]
  )

  // Drag-drop handlers — any pane can be reordered; only browser can dock to edges.
  const onPaneDragStart = (p: Pane) => (e: RDragEvent): void => {
    e.dataTransfer.setData(DRAG_TYPE, p.id)
    e.dataTransfer.effectAllowed = 'move'
    setDragging(true)
    setDragKind(p.kind === 'browser' ? 'browser' : 'other')
    document.body.classList.add('is-dragging')
  }
  const onPaneDragEnd = (): void => {
    setDragging(false)
    setDragKind(null)
    document.body.classList.remove('is-dragging')
  }
  const onPaneDrop = (targetId: string) => (e: RDragEvent): void => {
    const srcId = e.dataTransfer.getData(DRAG_TYPE)
    if (!srcId || srcId === targetId) return
    e.preventDefault()
    movePaneToTargetPos(workspace.id, srcId, targetId)
    setDragging(false)
    setDragKind(null)
    document.body.classList.remove('is-dragging')
  }
  const onPaneDragOver = (e: RDragEvent): void => {
    if (e.dataTransfer.types.includes(DRAG_TYPE)) {
      e.preventDefault()
      e.dataTransfer.dropEffect = 'move'
    }
  }

  const dropZoneProps = (side: DockSide): HTMLAttributes<HTMLDivElement> => ({
    onDragOver: (e) => {
      if (e.dataTransfer.types.includes(DRAG_TYPE)) {
        e.preventDefault()
        e.dataTransfer.dropEffect = 'move'
      }
    },
    onDrop: (e) => {
      const id = e.dataTransfer.getData(DRAG_TYPE)
      if (id) setDock(workspace.id, id, side)
      setDragging(false)
      setDragKind(null)
      document.body.classList.remove('is-dragging')
    }
  })

  // Resizer for dock
  const dockRef = useRef<HTMLDivElement>(null)
  const onResizeStart = (e: RMouseEvent): void => {
    e.preventDefault()
    if (!dock) return
    const startX = e.clientX
    const startW = dock.width
    const side = dock.side
    document.body.classList.add('is-dragging')
    document.body.style.cursor = 'ew-resize'
    const move = (ev: MouseEvent): void => {
      const dx = ev.clientX - startX
      const w =
        side === 'left'
          ? Math.max(240, Math.min(1000, startW + dx))
          : Math.max(240, Math.min(1000, startW - dx))
      setDockWidth(workspace.id, w)
    }
    const up = (): void => {
      window.removeEventListener('mousemove', move)
      window.removeEventListener('mouseup', up)
      document.body.classList.remove('is-dragging')
      document.body.style.cursor = ''
    }
    window.addEventListener('mousemove', move)
    window.addEventListener('mouseup', up)
  }

  if (workspace.panes.length === 0) {
    return (
      <div className="empty-state">
        <div>{t('emptyWorkspace')}</div>
        <div style={{ fontSize: 12 }}>{t('emptyHint')}</div>
      </div>
    )
  }

  const renderGrid = (): JSX.Element => (
    <div
      className="pane-grid"
      style={{
        gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
        gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`
      }}
    >
      {gridPanes.map((p) => {
        const isActive = workspace.activePaneId === p.id
        return (
          <div
            key={p.id}
            className={`pane ${isActive ? 'active' : ''}`}
            onMouseDown={() => setActivePane(workspace.id, p.id)}
            onDragOver={onPaneDragOver}
            onDrop={onPaneDrop(p.id)}
          >
            <div
              className="pane-header"
              draggable
              onDragStart={onPaneDragStart(p)}
              onDragEnd={onPaneDragEnd}
              style={{ cursor: 'grab' }}
            >
              <span className="pane-title">
                {paneIcon(p)} {paneLabel(p)}
              </span>
              {p.kind === 'browser' && (
                <>
                  <button
                    className="pane-icon-btn"
                    title={t('dockLeft')}
                    onClick={() => setDock(workspace.id, p.id, 'left')}
                  >
                    ⇤
                  </button>
                  <button
                    className="pane-icon-btn"
                    title={t('dockRight')}
                    onClick={() => setDock(workspace.id, p.id, 'right')}
                  >
                    ⇥
                  </button>
                </>
              )}
              <button className="pane-close" onClick={() => onClosePane(p)} title={t('close')}>
                ×
              </button>
            </div>
            <div className={`pane-body ${p.kind === 'terminal' ? 'terminal-host' : ''}`}>
              <PaneBody pane={p} workspaceId={workspace.id} updatePane={updatePane} />
            </div>
          </div>
        )
      })}
    </div>
  )

  const renderDocked = (): JSX.Element | null => {
    if (!dockedPane || dockedPane.kind !== 'browser' || !dock) return null
    return (
      <div className="pane docked" style={{ width: dock.width, flexShrink: 0 }} ref={dockRef}>
        <div className="pane-header">
          <span className="pane-title">{paneIcon(dockedPane)} {paneLabel(dockedPane)}</span>
          <button className="pane-icon-btn" title={t('undock')} onClick={() => clearDock(workspace.id)}>⇲</button>
          <button className="pane-close" onClick={() => onClosePane(dockedPane)} title={t('close')}>×</button>
        </div>
        <div className="pane-body">
          <PaneBody pane={dockedPane} workspaceId={workspace.id} updatePane={updatePane} />
        </div>
      </div>
    )
  }

  const resizer = dock ? (
    <div className={`dock-resizer ${dock.side}`} onMouseDown={onResizeStart} />
  ) : null

  return (
    <div className={`workspace-area ${dragging ? 'dragging' : ''}`}>
      <div className={`drop-zone left ${dragKind === 'browser' ? 'visible' : ''}`} {...dropZoneProps('left')}>
        {t('dockLeft')}
      </div>
      <div className={`drop-zone right ${dragKind === 'browser' ? 'visible' : ''}`} {...dropZoneProps('right')}>
        {t('dockRight')}
      </div>

      {dock?.side === 'left' && renderDocked()}
      {dock?.side === 'left' && resizer}
      <div style={{ flex: 1, minWidth: 0, display: 'flex' }}>{renderGrid()}</div>
      {dock?.side === 'right' && resizer}
      {dock?.side === 'right' && renderDocked()}
    </div>
  )
}

function PaneBody({
  pane, workspaceId, updatePane
}: {
  pane: Pane
  workspaceId: string
  updatePane: (wsId: string, paneId: string, patch: Partial<Pane>) => void
}): JSX.Element {
  if (pane.kind === 'terminal') {
    return (
      <TerminalView
        pane={pane}
        onTitleChange={(t) => updatePane(workspaceId, pane.id, { title: t })}
      />
    )
  }
  if (pane.kind === 'browser') {
    return (
      <BrowserPane
        pane={pane}
        onUrlChange={(u) => updatePane(workspaceId, pane.id, { url: u })}
        onTitleChange={(t) => updatePane(workspaceId, pane.id, { title: t })}
      />
    )
  }
  return (
    <FilesPane
      pane={pane}
      onPathChange={(path) => updatePane(workspaceId, pane.id, { path })}
    />
  )
}

function paneIcon(p: Pane): string {
  if (p.kind === 'terminal') return '▶'
  if (p.kind === 'browser') return '🌐'
  return '📁'
}

function paneLabel(p: Pane): string {
  if (p.kind === 'terminal') return p.title || `${p.shell}`
  if (p.kind === 'browser') return p.title || p.url
  return p.path || 'Files'
}
