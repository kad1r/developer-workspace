import { useEffect, useRef } from 'react'
import { Terminal as XTerm } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import { WebLinksAddon } from '@xterm/addon-web-links'
import type { TerminalPane } from '../../../shared/types'
import { useStore } from '../store'

interface Props {
  pane: TerminalPane
  onTitleChange?: (title: string) => void
}

export default function TerminalView({ pane, onTitleChange }: Props): JSX.Element {
  const hostRef = useRef<HTMLDivElement>(null)
  const termRef = useRef<XTerm | null>(null)
  const fitRef = useRef<FitAddon | null>(null)
  const spawnedRef = useRef(false)
  const fontFamily = useStore((s) => s.settings.terminalFont)
  const fontSize = useStore((s) => s.settings.terminalFontSize)

  // Apply live font changes
  useEffect(() => {
    const term = termRef.current
    const fit = fitRef.current
    const host = hostRef.current
    if (!term) return
    term.options.fontFamily = `"${fontFamily}", Consolas, "Courier New", monospace`
    term.options.fontSize = fontSize
    // skip fit while hidden — avoids 0×0 fit producing bogus pty cols/rows
    if (!host || host.clientWidth === 0 || host.clientHeight === 0) return
    try {
      fit?.fit()
      window.api.pty.resize(pane.id, term.cols, term.rows)
    } catch {
      /* ignore */
    }
  }, [fontFamily, fontSize, pane.id])

  useEffect(() => {
    if (!hostRef.current) return
    const term = new XTerm({
      cursorBlink: true,
      fontFamily: `"${fontFamily}", Consolas, "Courier New", monospace`,
      fontSize,
      theme: {
        background: '#000000',
        foreground: '#d8dde8',
        cursor: '#4f8cff'
      },
      scrollback: 5000,
      allowProposedApi: true
    })
    const fit = new FitAddon()
    term.loadAddon(fit)
    term.loadAddon(new WebLinksAddon())
    term.open(hostRef.current)
    termRef.current = term
    fitRef.current = fit
    try {
      fit.fit()
    } catch {
      /* ignore */
    }

    // pty wiring
    const offData = window.api.pty.onData(({ id, data }) => {
      if (id === pane.id) term.write(data)
    })
    const offExit = window.api.pty.onExit(({ id }) => {
      if (id === pane.id) term.writeln('\r\n[process exited]')
    })

    term.onData((data) => window.api.pty.write(pane.id, data))
    term.onTitleChange((t) => onTitleChange?.(t))

    if (!spawnedRef.current) {
      spawnedRef.current = true
      void window.api.pty.spawn({
        id: pane.id,
        shell: pane.shell,
        cwd: pane.cwd,
        cols: term.cols,
        rows: term.rows
      })
    }

    // resize observer — skip 0×0 (hidden workspace) and debounce via rAF
    let rafId = 0
    const doFit = (): void => {
      const host = hostRef.current
      if (!host) return
      // bail when host is hidden (display:none ancestor) or zero-sized
      if (host.clientWidth === 0 || host.clientHeight === 0) return
      try {
        fit.fit()
        window.api.pty.resize(pane.id, term.cols, term.rows)
      } catch {
        /* ignore */
      }
    }
    const ro = new ResizeObserver(() => {
      if (rafId) cancelAnimationFrame(rafId)
      rafId = requestAnimationFrame(doFit)
    })
    ro.observe(hostRef.current)

    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      ro.disconnect()
      offData()
      offExit()
      term.dispose()
      termRef.current = null
      fitRef.current = null
    }
    // pane.id stable for lifetime; pane.shell does not change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pane.id])

  return <div ref={hostRef} className="term-host" />
}
