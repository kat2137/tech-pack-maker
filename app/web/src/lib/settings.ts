import { DEFAULT_SETTINGS, type CanvasSettings, type TechPack } from './types'

const key = (scope: 'pack' | 'collection', id: string) => `tpg:settings:${scope}:${id}`

function read(name: string): CanvasSettings | null {
  try {
    const saved = localStorage.getItem(name)
    return saved && { ...DEFAULT_SETTINGS, ...JSON.parse(saved) }
  } catch {
    return null
  }
}

function write(name: string, settings: CanvasSettings | null): void {
  try {
    if (settings) localStorage.setItem(name, JSON.stringify(settings))
    else localStorage.removeItem(name)
  } catch {
    return
  }
}

const collectionOf = (pack: TechPack) => pack.collection_id ?? 'none'

export const loadSettings = (pack: TechPack): CanvasSettings =>
  read(key('pack', pack.id)) ?? read(key('collection', collectionOf(pack))) ?? DEFAULT_SETTINGS

export function saveSettings(pack: TechPack, settings: CanvasSettings): void {
  const own = settings.scope === 'pack'
  write(key('pack', pack.id), own ? settings : null)
  if (!own) write(key('collection', collectionOf(pack)), settings)
}
