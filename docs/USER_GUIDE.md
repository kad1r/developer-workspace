# wSpace — Kullanıcı Kılavuzu

Bu doküman wSpace'i kullanmaya yeni başlayan kullanıcılar içindir. Geliştirici/mimar bilgisi için [TECHNICAL.md](TECHNICAL.md) dosyasına bakın.

## İçindekiler

1. [Genel bakış](#genel-bakış)
2. [Workspace yönetimi](#workspace-yönetimi)
3. [Pane'ler](#paneler)
4. [Terminal](#terminal)
5. [Browser pane (gömülü)](#browser-pane-gömülü)
6. [Harici tarayıcılar](#harici-tarayıcılar)
7. [File explorer](#file-explorer)
8. [Layout & Drag-drop](#layout--drag-drop)
9. [Dock (sol/sağ kenara sabitleme)](#dock-solsağ-kenara-sabitleme)
10. [Ayarlar](#ayarlar)
11. [Crash recovery](#crash-recovery)
12. [Bilinen sınırlamalar](#bilinen-sınırlamalar)

---

## Genel bakış

wSpace, Windows üstünde birden fazla **workspace** açmana, her bir workspace içine grid halinde **terminaller, tarayıcılar ve dosya gezginleri** yerleştirmene yarayan bir uygulamadır. Mac'teki Apptorium Workspaces benzeri bir mantık, Windows için.

```
┌────────────┬─────────────────────────────────────────┐
│ Workspaces │  Workspace Toolbar                      │
│            ├─────────────────────────────────────────┤
│  Coding ✓  │  ┌─────────┐ ┌─────────┐ ┌─────────┐    │
│  Reading   │  │Terminal │ │Browser  │ │Files    │    │
│  Focus     │  │         │ │         │ │         │    │
│            │  └─────────┘ └─────────┘ └─────────┘    │
│  +         │  ┌─────────┐ ┌─────────┐                │
│            │  │Terminal │ │Terminal │                │
│            │  └─────────┘ └─────────┘                │
└────────────┴─────────────────────────────────────────┘
```

## Workspace yönetimi

### Yeni workspace ekle
- Sidebar üstündeki **`+`** butonuna bas.
- İsim otomatik olarak "Workspace N" şeklinde, kullanılmamış en küçük sayı seçilir.

### Yeniden adlandır
- Sidebar'daki workspace satırına **çift tıkla** → input açılır.
- Yaz, **Enter** ile onayla, **Esc** ile vazgeç.

### Aktif workspace
- Sidebar'daki bir satıra tek tık → o workspace aktif olur.
- Aktif workspace mavi vurguludur.
- Pasif workspace'ler arka planda DOM'da kalır → terminal süreçleri ve browser oturumları korunur.

### Workspace kapat
- Workspace satırının üzerine gel → sağda **×** butonu görünür.
- Eğer workspace içinde **birden fazla** terminal varsa onay diyaloğu çıkar:
  - **Kapat** → tüm pane'ler kapanır, terminaller `kill` edilir.
  - **Vazgeç** → işlem iptal.

## Pane'ler

Bir workspace içinde 3 tür pane vardır:

| Pane | Ne yapar | İkon |
|------|----------|------|
| Terminal | Windows shell çalıştırır (wt/pwsh/powershell/cmd) | ▶ |
| Browser  | Gömülü Chromium tarayıcı | 🌐 |
| Files    | Dosya gezgini | 📁 |

### Pane ekle
Workspace toolbar'ında:
- **`+ Terminal`** — yeni terminal ekler. Yanındaki dropdown'dan shell seçilir.
- **`+ Browser`** — yeni gömülü tarayıcı (varsayılan google.com).
- **`+ Files`** — yeni dosya gezgini (kullanıcı home'dan başlar).

### Pane kapat
Pane header sağındaki **×** butonu.

### Aktif pane
Pane'e tıklandığında "active" olur, kenarı mavi vurgulanır. Klavye girişleri aktif pane'e gider (terminal pane'leri için kritik).

## Terminal

### Shell seçimi
Workspace toolbar'ında dropdown ile:
- **Windows Terminal** — varsayılan. ConPTY üzerinde pwsh çalıştırır (sistemde pwsh yoksa otomatik PowerShell 5 fallback).
- **PowerShell 7** — `pwsh.exe`.
- **PowerShell 5** — `powershell.exe`.
- **cmd** — `cmd.exe`.

> Default shell **Settings → Default shell** ayarından kalıcı değiştirilebilir.

### Terminal davranışı
- xterm.js render. Renk, link tıklama, scrollback (5000 satır) destekli.
- Resize otomatik (xterm fit + IPC ile pty resize).
- Terminal kapatıldığında pty kill edilir.

### Windows Terminal harici aç
Toolbar'daki **`⏏ wt`** butonu sistemdeki gerçek `wt.exe`'yi yeni pencerede başlatır. Bu pane değildir, ayrı uygulama penceresidir.

## Browser pane (gömülü)

### Gezinti
- Adres çubuğuna URL veya arama yaz, Enter.
- "https://" yoksa otomatik eklenir; boşluk içeren input arama olarak yorumlanır.
- **‹** geri, **›** ileri, **↻** yenile.

### Dock (kenara sabitle)
İki yol:

**Buton ile**: Browser header'ında `⇤` (sola) / `⇥` (sağa) butonları.

**Drag-drop ile**: Browser pane header'ını tut → sürüklediğin anda workspace'in **sol** ve **sağ** kenarında mavi drop zone'ları belirir → istediğine bırak.

Dock'u kaldırmak için header'daki **⇲** butonu.

Dock genişliği handle ile ayarlanabilir.

## Harici tarayıcılar

Toolbar'daki **`⏏ External browser`** dropdown'u: Chrome / Edge / Opera / Brave.

- Sistemde kurulu olanlar etkin görünür, olmayanlar **(n/a)** ile işaretli ve disabled.
- Tıklayınca seçilen tarayıcı yeni pencerede açılır.

> wSpace içinden **dış tarayıcıyı kontrol edemez**, sadece launch eder.

## File explorer

- Üst bar: ↑ üst klasör, ⧉ Windows Explorer'da aç, path input.
- Listede 📁 klasöre çift tık → içine girer; 📄 dosyaya çift tık → varsayılan uygulamayla açılır.
- Klasör hatası varsa kırmızı uyarı gösterilir.

## Layout & Drag-drop

### Kolon sayısı
Workspace toolbar'ında **`cols`** dropdown:
- **auto** — pane sayısına göre `ceil(sqrt(N))` (varsayılan).
- **1–8** — sabit kolon. Yeni pane'ler son satıra eklenir.

> Örnek: 3 kolon seç → 1. workspace 3'lü grid; başka workspace'de 5 seç → orası 5'li grid.

### Pane reorder (drag-drop)
- Bir pane'in header'ına tıklayıp tut → sürükle.
- Başka bir pane'in üstüne bırak → o iki pane'in pozisyonu değişir.
- Hem kolonlar arası hem aynı kolonda çalışır.

> Drag esnasında webview'ler geçici olarak inert hale gelir (event'ler host page'e ulaşsın diye).

## Dock (sol/sağ kenara sabitleme)

Sadece **browser pane'leri** dock edilebilir.

- Header'daki `⇤` / `⇥` butonu, ya da pane'i kenardaki drop zone'a sürükle.
- Dock'lanan pane workspace'in tüm yüksekliğini kaplar, kalan grid yatay olarak küçülür.
- Aralarındaki resize handle ile dock genişliği değişir (240–1000 px).
- `⇲` undock — pane gridin sonuna geri taşınır.

## Ayarlar

Sidebar'daki **⚙** butonu Settings modal'ını açar.

| Ayar | Açıklama |
|------|----------|
| **Language** | Arayüz dili (12 dil; Arapça için RTL otomatik) |
| **Default shell** | Yeni terminallerde varsayılan shell |
| **UI font** | Arayüz font ailesi (10 bundled font) |
| **UI size** | 10–24 px |
| **Terminal font** | Terminal font ailesi (8 bundled mono font) |
| **Terminal size** | 10–28 px |

Tüm değişiklikler anında uygulanır ve kalıcı kaydedilir.

> Bundled fontlar: Inter, Roboto, Open Sans, Rubik, DM Sans, Poppins, Nunito, Ubuntu, Manrope, Geist; JetBrains Mono, Roboto Mono, Source Code Pro, IBM Plex Mono, Geist Mono, Fira Code, Red Hat Mono, Cascadia Code.

## Crash recovery

- Tüm değişiklikler 500 ms debounce ile `%APPDATA%/wspace/state.json`'a yazılır.
- Açılışta state otomatik geri yüklenir:
  - Workspace'ler, isimleri, pane listesi
  - Browser pane URL ve title'ı
  - Files pane path'i
  - Aktif workspace ve aktif pane
  - Settings (font, dil, default shell)
- **Terminal süreçleri yeniden başlar** — pty süreçleri OS tarafından sonlandırıldığı için yeniden spawn edilir; içindeki çıktı (komut geçmişi) kaybolur.

## Bilinen sınırlamalar

- **Windows-only.** Linux/Mac'te node-pty ConPTY kullanmaz; ayrıca `<webview>` ve `wt.exe` kavramları Windows odaklı.
- **wt.exe gömülemez.** "Windows Terminal" pane'i aslında ConPTY üzerinde pwsh çalıştırır. wt.exe'nin kendi penceresine ihtiyacı vardır → sadece dış pencere açma desteklenir.
- **Terminal komut geçmişi crash sonrası kaybolur.** Süreçler kill edildiği için.
- **Drag-drop sadece reorder yapar**, çoklu kolon arası taşıma da bu yolla yapılır ama kolon "boş slot"a doğrudan drop yoktur — pane üstüne drop ile reorder.
- **Dock sadece browser** içindir. Terminal/Files dock edilemez.
- **Object Sans, Datatype, Google Sans Code** font listesinden çıkarıldı (lisans nedeniyle bundle yok). Sistemde kuruluysa `state.json`'dan manuel düzenle.

---

Yardım veya hata: GitHub Issues.
