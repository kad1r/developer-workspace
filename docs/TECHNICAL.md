# wSpace — Teknik Dokümantasyon

Geliştiriciler ve katkıda bulunmak isteyenler için. Son kullanıcı dokümantasyonu için [USER_GUIDE.md](USER_GUIDE.md).

## İçindekiler

1. [Stack](#stack)
2. [Process modeli](#process-modeli)
3. [Dizin yapısı](#dizin-yapısı)
4. [State yönetimi](#state-yönetimi)
5. [IPC sözleşmeleri](#ipc-sözleşmeleri)
6. [Terminal pipeline (pty)](#terminal-pipeline-pty)
7. [Browser pane (`<webview>`)](#browser-pane-webview)
8. [File explorer pipeline](#file-explorer-pipeline)
9. [Drag-drop ve dock layout](#drag-drop-ve-dock-layout)
10. [i18n](#i18n)
11. [Font bundling](#font-bundling)
12. [Build & paketleme](#build--paketleme)
13. [Güvenlik notları](#güvenlik-notları)
14. [Test stratejisi](#test-stratejisi)
15. [Geliştirme tips](#geliştirme-tips)

---

## Stack

| Katman | Seçim | Neden |
|--------|-------|-------|
| Shell | **Electron 31** | Native window + Chromium + Node API. webview tag, ConPTY, dialog API tek paket. |
| Renderer | **React 18 + TypeScript + Vite** | Hızlı HMR, küçük ekosistem. |
| Build | **electron-vite** | Main/preload/renderer için tek config, isolated builds. |
| State | **Zustand** | Boilerplate-az, store + actions tek dosyada, devtools yok ama gerekirse açılır. |
| Terminal | **node-pty + xterm.js + addon-fit + addon-web-links** | ConPTY destekli pty, GPU accelerated render. |
| Fontlar | **`@fontsource/*`** | Build-time bundle, sistem font kurulumuna bağımlılık yok. |

## Process modeli

Electron 3 process tipi:

```
┌──────────────┐  IPC   ┌──────────────┐
│   Renderer   │◄─────► │     Main     │
│  (React UI)  │        │ (Node + GUI) │
└──────────────┘        └──────────────┘
       ▲                       │
       │ contextBridge          │ child_process / node-pty
       │                       ▼
┌──────────────┐        ┌──────────────┐
│   Preload    │        │   pty.exe    │
│ (window.api) │        │ pwsh / cmd   │
└──────────────┘        └──────────────┘
```

- **Main** (`src/main/`): pencere oluşturur, IPC handler kaydı, pty spawn/kill, state autosave/load, browser/wt launchers, dialog.
- **Preload** (`src/preload/index.ts`): `contextBridge` ile renderer'a güvenli, tipli `window.api` yüzeyi sunar. Node API'yi doğrudan açmaz.
- **Renderer** (`src/renderer/`): React UI, store, xterm.js, `<webview>`. `nodeIntegration: false`, `contextIsolation: true`.

## Dizin yapısı

```
src/
├ main/
│ ├ index.ts          BrowserWindow, app lifecycle
│ ├ ipc.ts            ipcMain handler kayıtları
│ ├ pty-manager.ts    node-pty spawn / write / resize / kill
│ ├ state.ts          debounced JSON persist + load (version-aware)
│ └ launchers.ts      Chrome/Edge/Opera/Brave + wt.exe detect & spawn
├ preload/
│ ├ index.ts          contextBridge.exposeInMainWorld('api', ...)
│ └ index.d.ts        window.api global type augmentation
├ renderer/
│ ├ index.html
│ └ src/
│   ├ main.tsx        React mount + font CSS imports
│   ├ App.tsx         layout root, hydration, settings modal
│   ├ store.ts        Zustand store (workspaces, settings, panes)
│   ├ useT.ts         i18n hook
│   ├ styles.css      tema değişkenleri ve layout
│   └ components/
│     ├ Sidebar.tsx
│     ├ WorkspaceView.tsx
│     ├ PaneGrid.tsx
│     ├ Terminal.tsx
│     ├ BrowserPane.tsx
│     ├ FilesPane.tsx
│     └ Settings.tsx
└ shared/
  ├ types.ts          ortak tipler + DEFAULT_SETTINGS + UI_FONTS/MONO_FONTS
  └ i18n.ts           dil dict + LANG_LABELS + RTL_LANGS + t()
```

## State yönetimi

### AppState shape

```ts
interface AppState {
  version: number               // APP_STATE_VERSION = 2
  workspaces: Workspace[]
  activeWorkspaceId?: string
  settings: Settings
}

interface Workspace {
  id: string                    // uid()
  name: string                  // "Workspace N"
  panes: Pane[]                 // 1D array, soldan sağa, satır-major
  activePaneId?: string
  dock?: Dock | null            // optional, sadece browser dock
  columns?: number              // undefined = auto sqrt
}

type Pane = TerminalPane | BrowserPane | FilesPane
```

### Persistence

- **Yer**: `app.getPath('userData')/state.json` (Windows: `%APPDATA%/wspace/state.json`).
- **Yazım**: store action her tetiklendiğinde `persist()` çağrılır → `state:save` IPC → main `saveStateDebounced(500ms)` → atomic rename (`state.json.tmp` → `state.json`).
- **Okuma**: `App.tsx` mount'ta `hydrate()` → main `loadState()` → version mismatch ise `null` (eski state ignore).
- **Crash recovery**: çıkışta `before-quit` `flushState()` await edilir, sonra app exit. SIGKILL durumunda son 500 ms kaybolur (kabul edilebilir).

### Versioning

`APP_STATE_VERSION` shape değişikliklerinde bump edilir. State okurken eşleşmiyorsa default state'e döner. Migration dosyası şimdilik yok — gerekiyorsa `state.ts` içine `migrate(parsed)` eklenir.

## IPC sözleşmeleri

Tüm IPC `preload/index.ts` üzerinden tipli olarak açılır. Renderer doğrudan `ipcRenderer` kullanmaz.

### State

| Channel | Yön | Yük | Dönüş |
|---------|-----|-----|-------|
| `state:load` | invoke | – | `AppState \| null` |
| `state:save` | send | `AppState` | – |
| `state:flush` | invoke | – | `void` |

### PTY

| Channel | Yön | Yük | Dönüş |
|---------|-----|-----|-------|
| `pty:spawn` | invoke | `PtySpawnOptions` | `boolean` |
| `pty:write` | send | `id, data` | – |
| `pty:resize` | send | `id, cols, rows` | – |
| `pty:kill` | send | `id` | – |
| `pty:data` | event (main→renderer) | `{id, data}` | – |
| `pty:exit` | event (main→renderer) | `{id, exitCode, signal?}` | – |

### Dialog

| Channel | Yön | Yük | Dönüş |
|---------|-----|-----|-------|
| `dialog:confirmCloseWorkspace` | invoke | `{name, terminalCount, title, message, detail, confirm, cancel}` | `boolean` (true = onayla) |

### File system

| Channel | Yön | Yük | Dönüş |
|---------|-----|-----|-------|
| `fs:list` | invoke | `dir: string` | `{cwd, parent, entries[]}` |
| `fs:home` | invoke | – | `string` (home path) |

### Shell

| Channel | Yön | Yük | Dönüş |
|---------|-----|-----|-------|
| `shell:openPath` | invoke | `path` | `string` (error or '') |
| `shell:showItemInFolder` | invoke | `path` | `boolean` |

### Launcher

| Channel | Yön | Yük | Dönüş |
|---------|-----|-----|-------|
| `launch:browser` | invoke | `b: ExternalBrowser, url?` | `boolean` |
| `launch:wt` | invoke | `cwd?` | `boolean` |
| `launch:detect` | invoke | – | `Record<ExternalBrowser, boolean>` |

## Terminal pipeline (pty)

```
xterm.js (renderer)
    │  term.onData
    ▼
window.api.pty.write(id, data)
    │  ipcRenderer.send('pty:write')
    ▼
ipcMain.on('pty:write')  →  ptys.get(id).proc.write(data)
                                       │
                                       ▼
                                  ConPTY → pwsh.exe
                                       │
proc.onData (main)  ← ←  output bytes ←┘
    │
    ▼
win.webContents.send('pty:data', {id, data})
    │
    ▼
preload onData(handler)
    │
    ▼
term.write(data) (xterm)
```

### Spawn detayları

`pty-manager.ts:spawnPty`:

```ts
pty.spawn(file, args, {
  name: 'xterm-256color',
  cols, rows,                  // initial size
  cwd: opts.cwd ?? os.homedir(),
  env: process.env as Record<string, string>,
  useConpty: true              // Windows ConPTY zorunlu
})
```

- `wt`/`pwsh` → `pwsh.exe` (Program Files\PowerShell\7 detect, yoksa fallback `powershell.exe`).
- `powershell` → `powershell.exe` (PS5).
- `cmd` → `cmd.exe`.

> wt.exe gömülemez çünkü kendi pencereli bir uygulamadır; ConPTY üzerinde host edilemez.

### Resize

- xterm → `FitAddon.fit()` → `term.cols/rows` güncellenir.
- ResizeObserver pane-body üzerinde değişimi yakalar → `pty:resize(id, cols, rows)`.

### Lifecycle

- Pane unmount → `term.dispose()` + IPC listener cleanup.
- Pane close (kullanıcı) → renderer `window.api.pty.kill(id)` → main `proc.kill()`.
- App quit → `before-quit` `killAll()`.

## Browser pane (`<webview>`)

- Electron `<webview>` tag (ayrı OOP Chromium frame).
- `webPreferences.webviewTag: true` zorunlu (`main/index.ts`).
- `BrowserPane.tsx` referans tutar, navigate event'lerini dinler:
  - `did-navigate`, `did-navigate-in-page` → URL state güncellenir.
  - `page-title-updated` → title state güncellenir.
- Adres çubuğu input: "https://" eklenir, boşluk varsa Google search URL'sine çevrilir.

> Webview event yutması: drag/resize sırasında parent page event'leri kaybolur. Çözüm: `body.is-dragging webview { pointer-events: none }` (styles.css). Drag/resize handler'ları `body.classList` toggle eder.

## File explorer pipeline

- `FilesPane.tsx` mount'ta `fs:list(initialPath)` → backend `fs.readdir(target, {withFileTypes: true})`.
- Sort: klasörler önce, alfabetik.
- Çift tık:
  - Klasör → `fs:list(child)`
  - Dosya → `shell:openPath(child)`

## Drag-drop ve dock layout

### Drag-drop tipi

Tek `DataTransfer` MIME tipi: `application/x-wspace-pane`, payload = `paneId`.

### Reorder (pane→pane)

- Tüm pane header'lar `draggable`.
- `onPaneDragStart`: `dataTransfer.setData(DRAG_TYPE, p.id)`, body class `is-dragging`.
- `onPaneDragOver`: types check, `preventDefault`.
- `onPaneDrop(targetId)`: `movePaneToTargetPos(workspaceId, src, target)` → src removed and inserted at target's index.

### Dock (browser→edge)

- Sadece `dragKind === 'browser'` iken drop zone (sol/sağ) görünür.
- Drop → `setDock(workspaceId, paneId, side)` → workspace.dock güncellenir.
- Layout (PaneGrid):

```
.workspace-area = flex row
  ├ [docked] (if side=left)  ─ width = dock.width
  ├ [resizer] (5px, ew-resize)
  ├ [grid pane'ler] flex:1
  ├ [resizer]
  └ [docked] (if side=right)
```

### Dock resize

- Mousedown → window mousemove + mouseup listener kaydı.
- Width 240–1000 px clamp.
- body class `is-dragging` + `cursor: ew-resize` (webview pointer-events disable + cursor consistency).
- Mouseup → cleanup.

## i18n

`shared/i18n.ts`:

```ts
const dicts: Record<Lang, Dict> = { en, tr, es, fr, de, it, pt, ru, ja, zh, ar, ko }
export function t(lang: Lang, key: string): string {
  return dicts[lang]?.[key] ?? dicts.en[key] ?? key
}
```

- 12 dil, EN'den fallback.
- TR ve EN tam çeviri; diğerleri minimal stub (settings, language, save, cancel, close, workspaces, newWorkspace) — eksik anahtarlar EN'e düşer.
- RTL: `RTL_LANGS = ['ar']`, App.tsx `<html dir>`'ı set eder, CSS `html[dir="rtl"]` selector'ları sidebar mirror'lar.

Renderer'da kullanım:
```ts
const t = useT()
<button>{t('addTerminal')}</button>
```

## Font bundling

`@fontsource/*` paketleri `main.tsx`'te import edilir → Vite CSS pipeline'ı `@font-face` rule'larını üretir + woff/woff2 dosyalarını assets'e kopyalar. Lazy-loaded (CSS'te font-display: swap, dosya sadece kullanıldığında yüklenir).

Bundled UI: Inter, Roboto, Open Sans, Rubik, DM Sans, Poppins, Nunito, Ubuntu, Manrope, Geist.
Bundled mono: JetBrains Mono, Roboto Mono, Source Code Pro, IBM Plex Mono, Geist Mono, Fira Code, Red Hat Mono, Cascadia Code.

> Object Sans, Datatype, Google Sans Code paketlenmedi (lisans/uygunluk).

## Build & paketleme

### Dev

```bash
npm run dev
```

- `electron-vite dev` — main + preload + renderer paralel build, main process auto-restart, renderer HMR.

### Production build

```bash
npm run build       # JS/CSS/font assets to out/
```

Çıktı:
- `out/main/index.js`
- `out/preload/index.js`
- `out/renderer/index.html` + `assets/*`

### Installer

```bash
npm run dist        # NSIS installer
```

`package.json:build` config:
- `appId: com.kadir.wspace`
- `target: nsis` (Windows installer)
- `files: ['out/**/*']`

Output: `dist/wSpace Setup x.x.x.exe`.

### TypeScript projects

- `tsconfig.node.json` — main + preload + shared (Node tipleri).
- `tsconfig.web.json` — renderer + shared + preload d.ts (DOM tipleri).
- Kök `tsconfig.json` — references both.

```bash
npm run typecheck
```

## Güvenlik notları

- `contextIsolation: true` + `nodeIntegration: false`. Renderer Node'a doğrudan erişemez.
- Preload `contextBridge` ile beyaz liste API açar.
- CSP (`renderer/index.html` meta): default-src self + inline (Vite hot reload + xterm style ihtiyacı), `webview` Chromium tarafında kendi process'inde.
- `setWindowOpenHandler` → `shell.openExternal` (popup'lar dış tarayıcıya).
- `webviewTag: true` aktif — kullanıcı kendi browse ettiği siteleri çalıştırır; dock için pointer-events kapama yalnızca local CSS.
- Dış launcher'lar yalnızca beyaz listede tanınan exe path'leri kontrol eder, kullanıcı input'u command'a girmez.

## Test stratejisi

> Şu an otomatik test yok. Önerilen yapı:

- **Unit (Vitest)**: store actions (workspace CRUD, dock, swap, hydrate version logic), i18n.
- **Main process unit**: `pty-manager` mock'lanmış node-pty ile, `state.ts` round-trip.
- **Integration (Playwright + electron)**: dev build üzerinde click flows — workspace ekle, terminal aç, browser dock et, settings dil değiştir.
- **Smoke**: `npm run build && electron .` boot 5 sn içinde main window görünür.

## Geliştirme tips

### Main process restart
electron-vite dev modunda main process'i hot reload eder, ama ipcMain handler doğru kayıtlı kalmazsa duplicate registration uyarısı görebilirsin. Etkilenirse pencereyi tamamen kapat → `npm run dev`.

### node-pty native build
İlk install başarısız olursa:
- VS Build Tools 2022 + "Desktop development with C++" yüklü mü?
- `python --version` PATH'te mi?
- `npm config set msvs_version 2022`
- `npm rebuild node-pty`

### State debug
`%APPDATA%/wspace/state.json` doğrudan editlenebilir. App'i kapat, edit et, aç. Version mismatch ise sıfırlanır.

### IPC tipleri senkronize tutmak
- `shared/types.ts` ortak tip kaynağı.
- Yeni IPC eklerken: `main/ipc.ts` (handler) + `preload/index.ts` (api surface) + `preload/index.d.ts` (auto via export type Api) → renderer `window.api.*` tipli olur.

### Performance
- `app.tsx` tüm workspace'leri DOM'da tutar (display:none ile gizler) → switch anlık ama N workspace × M pane DOM olabilir. Çok büyük setlerde RAM artar; gerekirse "active workspace only" render lazy stratejisi eklenir.
- Renderer bundle ~672 KB (xterm + react + zustand + bundle CSS 163 KB). Code-split şart değil ama eklenebilir.

---

## Katkı

PR/issue açmadan önce:
1. `npm run typecheck` temiz olsun.
2. `npm run build` başarılı olsun.
3. Davranış değişikliği varsa USER_GUIDE.md güncelle.
4. State shape değiştirdiysen `APP_STATE_VERSION`'u bump et.
