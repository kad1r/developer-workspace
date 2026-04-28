import { useEffect, useState } from 'react'
import type { FilesPane as FP } from '../../../shared/types'

interface Entry {
  name: string
  isDir: boolean
  path: string
}

interface Props {
  pane: FP
  onPathChange: (path: string) => void
}

export default function FilesPane({ pane, onPathChange }: Props): JSX.Element {
  const [cwd, setCwd] = useState(pane.path)
  const [entries, setEntries] = useState<Entry[]>([])
  const [parent, setParent] = useState<string>('')
  const [err, setErr] = useState<string | null>(null)

  const load = async (dir: string): Promise<void> => {
    try {
      const target = dir || (await window.api.fs.home())
      const res = await window.api.fs.list(target)
      setCwd(res.cwd)
      setParent(res.parent)
      setEntries(
        res.entries.sort((a, b) =>
          a.isDir === b.isDir ? a.name.localeCompare(b.name) : a.isDir ? -1 : 1
        )
      )
      setErr(null)
      onPathChange(res.cwd)
    } catch (e) {
      setErr((e as Error).message)
    }
  }

  useEffect(() => {
    void load(pane.path)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="files-pane">
      <div className="files-bar">
        <button onClick={() => load(parent)} disabled={!parent || parent === cwd}>↑</button>
        <button onClick={() => void window.api.shellOps.showItemInFolder(cwd)} title="Explorer'da aç">⧉</button>
        <input
          value={cwd}
          onChange={(e) => setCwd(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void load((e.target as HTMLInputElement).value)
          }}
        />
      </div>
      <div className="files-list">
        {err && <div style={{ color: 'var(--danger)', padding: 6 }}>{err}</div>}
        {entries.map((e) => (
          <div
            key={e.path}
            className={`files-row ${e.isDir ? 'dir' : ''}`}
            onDoubleClick={() => {
              if (e.isDir) void load(e.path)
              else void window.api.shellOps.openPath(e.path)
            }}
            title={e.path}
          >
            <span className="icon">{e.isDir ? '📁' : '📄'}</span>
            <span>{e.name}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
