import type { ReactNode } from 'react'
import { useStore } from '../store'
import { useT } from '../useT'
import {
  MONO_FONTS,
  UI_FONTS,
  type Lang,
  type ShellKind
} from '../../../shared/types'
import { LANG_LABELS } from '../../../shared/i18n'

interface Props { onClose: () => void }

export default function Settings({ onClose }: Props): JSX.Element {
  const t = useT()
  const settings = useStore((s) => s.settings)
  const update = useStore((s) => s.updateSettings)

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <strong>{t('settings')}</strong>
          <button onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
          <Row label={t('language')}>
            <select
              value={settings.language}
              onChange={(e) => update({ language: e.target.value as Lang })}
            >
              {Object.entries(LANG_LABELS).map(([code, label]) => (
                <option key={code} value={code}>
                  {label}
                </option>
              ))}
            </select>
          </Row>

          <Row label={t('defaultShell')}>
            <select
              value={settings.defaultShell}
              onChange={(e) =>
                update({ defaultShell: e.target.value as ShellKind })
              }
            >
              <option value="wt">{t('shell.wt')}</option>
              <option value="pwsh">{t('shell.pwsh')}</option>
              <option value="powershell">{t('shell.powershell')}</option>
              <option value="cmd">{t('shell.cmd')}</option>
            </select>
          </Row>

          <Row label={t('uiFont')}>
            <select
              value={settings.uiFont}
              onChange={(e) => update({ uiFont: e.target.value })}
              style={{ fontFamily: settings.uiFont }}
            >
              {UI_FONTS.map((f) => (
                <option key={f} value={f} style={{ fontFamily: f }}>
                  {f}
                </option>
              ))}
            </select>
          </Row>

          <Row label={t('uiFontSize')}>
            <input
              type="number"
              min={10}
              max={24}
              value={settings.uiFontSize}
              onChange={(e) =>
                update({ uiFontSize: parseInt(e.target.value, 10) || 13 })
              }
            />
          </Row>

          <Row label={t('terminalFont')}>
            <select
              value={settings.terminalFont}
              onChange={(e) => update({ terminalFont: e.target.value })}
              style={{ fontFamily: settings.terminalFont }}
            >
              {MONO_FONTS.map((f) => (
                <option key={f} value={f} style={{ fontFamily: f }}>
                  {f}
                </option>
              ))}
            </select>
          </Row>

          <Row label={t('terminalFontSize')}>
            <input
              type="number"
              min={10}
              max={28}
              value={settings.terminalFontSize}
              onChange={(e) =>
                update({ terminalFontSize: parseInt(e.target.value, 10) || 13 })
              }
            />
          </Row>

          <p style={{ color: 'var(--fg-dim)', fontSize: 11, marginTop: 16 }}>
            Note: fonts must be installed on the system. Missing fonts fall back
            to system default.
          </p>
        </div>
      </div>
    </div>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }): JSX.Element {
  return (
    <div className="settings-row">
      <label>{label}</label>
      <div>{children}</div>
    </div>
  )
}
