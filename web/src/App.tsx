import { useState } from 'react'
import type { CanvasSettings, Collection, TechPack } from './lib/types'
import { DEFAULT_SETTINGS } from './lib/types'
import { COLLECTIONS, PACKS } from './data/mock'
import { generateCallouts } from './lib/api'
import { Main } from './screens/Main'
import { Upload } from './screens/Upload'
import { Canvas } from './screens/Canvas'

type Route = { name: 'main' } | { name: 'upload'; file?: File } | { name: 'canvas'; id: string }

export default function App() {
  const [route, setRoute] = useState<Route>({ name: 'main' })
  const [packs, setPacks] = useState<TechPack[]>(PACKS)
  const [collections, setCollections] = useState<Collection[]>(COLLECTIONS)
  // Canvas settings live per collection, with optional per-pack overrides ("Apply to").
  const [collSettings, setCollSettings] = useState<Record<string, CanvasSettings>>({})
  const [packSettings, setPackSettings] = useState<Record<string, CanvasSettings>>({})

  const settingsFor = (p: TechPack) => packSettings[p.id] ?? collSettings[p.collectionId] ?? DEFAULT_SETTINGS
  const setSettingsFor = (p: TechPack) => (patch: Partial<CanvasSettings>) => {
    const next = { ...settingsFor(p), ...patch }
    if (next.scope === 'pack') setPackSettings(s => ({ ...s, [p.id]: next }))
    else {
      setPackSettings(s => { const { [p.id]: _, ...rest } = s; return rest })
      setCollSettings(s => ({ ...s, [p.collectionId]: next }))
    }
  }

  const newCollection = () => {
    const n = collections.length + 1
    setCollections(cs => [...cs, { id: 'c' + Date.now(), name: `New collection ${n}`, season: 'SS27' }])
  }

  if (route.name === 'upload') {
    return (
      <Upload initialFile={route.file} collections={collections} onCancel={() => setRoute({ name: 'main' })}
        onGenerate={async (d, det) => {
          const callouts = await generateCallouts(det.garment, d.fabric)
          const id = 'tp' + Date.now()
          const pack: TechPack = {
            id, styleNo: d.styleNo, styleName: d.styleName, season: collections.find(c => c.id === d.collectionId)?.season ?? 'SS27',
            brand: 'Halden', factory: 'Fábrica Norte, PT', mainFabric: d.fabric.replace(' · ', ', '), colorway: '—',
            sampleSize: d.sampleSize, sizeRange: 'XS–XL', colorways: [], garment: det.garment, collectionId: d.collectionId,
            status: 'review', updated: 'just now', callouts,
            pages: [{ id: 'p1', type: 'Technical specification', subtitle: 'front & back' }],
          }
          setPacks(ps => [pack, ...ps])
          setRoute({ name: 'canvas', id })
        }} />
    )
  }
  if (route.name === 'canvas') {
    const pack = packs.find(p => p.id === route.id)!
    return (
      <Canvas pack={pack} packs={packs} collection={collections.find(c => c.id === pack.collectionId)!}
        settings={settingsFor(pack)} setSettings={setSettingsFor(pack)}
        update={fn => setPacks(ps => ps.map(p => {
          if (p.id !== pack.id) return p
          const next = fn(p)
          const open = next.callouts.some(c => c.source === 'inferred')
          return { ...next, status: open ? 'review' : next.status === 'review' ? 'ready' : next.status }
        }))}
        onHome={() => setRoute({ name: 'main' })} />
    )
  }
  return (
    <Main packs={packs} collections={collections} onOpen={id => setRoute({ name: 'canvas', id })}
      onNew={file => setRoute({ name: 'upload', file })} onNewCollection={newCollection} />
  )
}
