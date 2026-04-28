import { useStore } from './store'
import { t as translate } from '../../shared/i18n'

export function useT(): (key: string) => string {
  const lang = useStore((s) => s.settings.language)
  return (key: string) => translate(lang, key)
}
