import { useEffect, useRef, useState } from 'react'
import type { BrowserPane as BP } from '../../../shared/types'

interface Props {
  pane: BP
  onUrlChange: (url: string) => void
  onTitleChange?: (t: string) => void
}

export default function BrowserPane({
  pane,
  onUrlChange,
  onTitleChange
}: Props): JSX.Element {
  const wvRef = useRef<Electron.WebviewTag | null>(null)
  const [addr, setAddr] = useState(pane.url)

  useEffect(() => {
    const wv = wvRef.current
    if (!wv) return
    const onNav = (): void => {
      const u = wv.getURL()
      setAddr(u)
      onUrlChange(u)
    }
    const onTitle = (e: Event): void => {
      const t = (e as unknown as { title?: string }).title
      if (t) onTitleChange?.(t)
    }
    wv.addEventListener('did-navigate', onNav)
    wv.addEventListener('did-navigate-in-page', onNav)
    wv.addEventListener('page-title-updated', onTitle)
    return () => {
      wv.removeEventListener('did-navigate', onNav)
      wv.removeEventListener('did-navigate-in-page', onNav)
      wv.removeEventListener('page-title-updated', onTitle)
    }
  }, [onUrlChange, onTitleChange])

  const go = (raw: string): void => {
    let u = raw.trim()
    if (!u) return
    if (!/^https?:\/\//i.test(u)) {
      // treat as search if has space, else prepend https
      u = u.includes(' ')
        ? `https://www.google.com/search?q=${encodeURIComponent(u)}`
        : `https://${u}`
    }
    setAddr(u)
    onUrlChange(u)
    wvRef.current?.loadURL(u).catch(() => {/* ignore */})
  }

  return (
    <div className="browser-pane">
      <div className="browser-bar">
        <button onClick={() => wvRef.current?.goBack()}>‹</button>
        <button onClick={() => wvRef.current?.goForward()}>›</button>
        <button onClick={() => wvRef.current?.reload()}>↻</button>
        <input
          value={addr}
          onChange={(e) => setAddr(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') go((e.target as HTMLInputElement).value)
          }}
        />
      </div>
      {/* @ts-expect-error webview is electron-only DOM */}
      <webview ref={wvRef} src={pane.url} allowpopups="true" />
    </div>
  )
}
