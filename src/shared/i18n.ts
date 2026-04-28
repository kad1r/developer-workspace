import type { Lang } from './types'

export const LANG_LABELS: Record<Lang, string> = {
  en: 'English',
  tr: 'Türkçe',
  es: 'Español',
  fr: 'Français',
  de: 'Deutsch',
  it: 'Italiano',
  pt: 'Português',
  ru: 'Русский',
  ja: '日本語',
  zh: '中文',
  ar: 'العربية',
  ko: '한국어'
}

export const RTL_LANGS: Lang[] = ['ar']

type Dict = Record<string, string>

const en: Dict = {
  'workspaces': 'Workspaces',
  'newWorkspace': 'New workspace',
  'closeWorkspace': 'Close',
  'addTerminal': '+ Terminal',
  'addBrowser': '+ Browser',
  'addFiles': '+ Files',
  'externalBrowser': 'External browser',
  'externalTerminal': 'Open in Windows Terminal',
  'settings': 'Settings',
  'language': 'Language',
  'uiFont': 'UI font',
  'terminalFont': 'Terminal font',
  'uiFontSize': 'UI size',
  'terminalFontSize': 'Terminal size',
  'defaultShell': 'Default shell',
  'close': 'Close',
  'save': 'Save',
  'cancel': 'Cancel',
  'pane': 'pane',
  'panes': 'panes',
  'emptyWorkspace': 'This workspace is empty.',
  'emptyHint': 'Use the toolbar to add a terminal, browser or file explorer.',
  'noWorkspaces': 'No workspaces. Add one with the + button in the sidebar.',
  'confirmCloseTitle': 'Close workspace',
  'dockLeft': 'Dock left',
  'dockRight': 'Dock right',
  'undock': 'Undock',
  'shell.wt': 'Windows Terminal',
  'shell.pwsh': 'PowerShell 7',
  'shell.powershell': 'PowerShell 5',
  'shell.cmd': 'cmd',
  'browser.chrome': 'Chrome',
  'browser.edge': 'Edge',
  'browser.opera': 'Opera',
  'browser.brave': 'Brave'
}

const tr: Dict = {
  ...en,
  'workspaces': 'Workspace\'ler',
  'newWorkspace': 'Yeni workspace',
  'closeWorkspace': 'Kapat',
  'externalBrowser': 'Harici tarayıcı',
  'externalTerminal': 'Windows Terminal\'de aç',
  'settings': 'Ayarlar',
  'language': 'Dil',
  'uiFont': 'Arayüz fontu',
  'terminalFont': 'Terminal fontu',
  'uiFontSize': 'Arayüz boyutu',
  'terminalFontSize': 'Terminal boyutu',
  'defaultShell': 'Varsayılan shell',
  'close': 'Kapat',
  'save': 'Kaydet',
  'cancel': 'Vazgeç',
  'pane': 'pane',
  'panes': 'pane',
  'emptyWorkspace': 'Bu workspace boş.',
  'emptyHint': 'Terminal/tarayıcı/dosya eklemek için toolbar\'ı kullanın.',
  'noWorkspaces': 'Workspace yok. Sidebar\'daki + ile ekleyin.',
  'confirmCloseTitle': 'Workspace kapat',
  'dockLeft': 'Sola sabitle',
  'dockRight': 'Sağa sabitle',
  'undock': 'Sabitlemeyi kaldır'
}

// Minimal stubs — fall back to English if key missing.
const es: Dict = { ...en, settings: 'Configuración', language: 'Idioma', save: 'Guardar', cancel: 'Cancelar', close: 'Cerrar', workspaces: 'Espacios', newWorkspace: 'Nuevo espacio' }
const fr: Dict = { ...en, settings: 'Paramètres', language: 'Langue', save: 'Enregistrer', cancel: 'Annuler', close: 'Fermer', workspaces: 'Espaces', newWorkspace: 'Nouvel espace' }
const de: Dict = { ...en, settings: 'Einstellungen', language: 'Sprache', save: 'Speichern', cancel: 'Abbrechen', close: 'Schließen', workspaces: 'Arbeitsbereiche', newWorkspace: 'Neuer Arbeitsbereich' }
const it: Dict = { ...en, settings: 'Impostazioni', language: 'Lingua', save: 'Salva', cancel: 'Annulla', close: 'Chiudi', workspaces: 'Spazi', newWorkspace: 'Nuovo spazio' }
const pt: Dict = { ...en, settings: 'Configurações', language: 'Idioma', save: 'Salvar', cancel: 'Cancelar', close: 'Fechar', workspaces: 'Espaços', newWorkspace: 'Novo espaço' }
const ru: Dict = { ...en, settings: 'Настройки', language: 'Язык', save: 'Сохранить', cancel: 'Отмена', close: 'Закрыть', workspaces: 'Рабочие области', newWorkspace: 'Новая рабочая область' }
const ja: Dict = { ...en, settings: '設定', language: '言語', save: '保存', cancel: 'キャンセル', close: '閉じる', workspaces: 'ワークスペース', newWorkspace: '新規ワークスペース' }
const zh: Dict = { ...en, settings: '设置', language: '语言', save: '保存', cancel: '取消', close: '关闭', workspaces: '工作区', newWorkspace: '新建工作区' }
const ar: Dict = { ...en, settings: 'الإعدادات', language: 'اللغة', save: 'حفظ', cancel: 'إلغاء', close: 'إغلاق', workspaces: 'مساحات العمل', newWorkspace: 'مساحة عمل جديدة' }
const ko: Dict = { ...en, settings: '설정', language: '언어', save: '저장', cancel: '취소', close: '닫기', workspaces: '작업공간', newWorkspace: '새 작업공간' }

const dicts: Record<Lang, Dict> = { en, tr, es, fr, de, it, pt, ru, ja, zh, ar, ko }

export function t(lang: Lang, key: string): string {
  return dicts[lang]?.[key] ?? dicts.en[key] ?? key
}
