import { app } from 'electron'
import { promises as fs } from 'node:fs'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { APP_STATE_VERSION, type AppState } from '../shared/types'

const STATE_FILE = () => path.join(app.getPath('userData'), 'state.json')

let saveTimer: NodeJS.Timeout | null = null
let pendingState: AppState | null = null

export async function loadState(): Promise<AppState | null> {
  const file = STATE_FILE()
  if (!existsSync(file)) return null
  try {
    const raw = await fs.readFile(file, 'utf8')
    const parsed = JSON.parse(raw) as Partial<AppState>
    // Drop stale state from older app versions (different shape).
    if (parsed.version !== APP_STATE_VERSION) return null
    return parsed as AppState
  } catch (err) {
    console.error('[state] load failed', err)
    return null
  }
}

/**
 * Debounced autosave. Crash recovery: latest state always on disk within ~500ms.
 */
export function saveStateDebounced(state: AppState, delayMs = 500): void {
  pendingState = state
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    void flushState()
  }, delayMs)
}

export async function flushState(): Promise<void> {
  if (!pendingState) return
  const file = STATE_FILE()
  const tmp = file + '.tmp'
  try {
    await fs.mkdir(path.dirname(file), { recursive: true })
    await fs.writeFile(tmp, JSON.stringify(pendingState, null, 2), 'utf8')
    await fs.rename(tmp, file)
  } catch (err) {
    console.error('[state] save failed', err)
  } finally {
    pendingState = null
    if (saveTimer) {
      clearTimeout(saveTimer)
      saveTimer = null
    }
  }
}
