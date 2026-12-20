import { useCallback, useEffect, useState } from 'react'
import { api } from './lib/api'
import type { Collection, Options, StyleCard } from './lib/types'
import { Canvas } from './screens/Canvas'
import { Main } from './screens/Main'
import { Upload } from './screens/Upload'

type Route = { name: 'main' } | { name: 'upload'; file?: File; collectionId?: string } | { name: 'canvas'; id: string }
interface Library { styles: StyleCard[]; collections: Collection[]; options: Options }

export default function App() {
  const [route, setRoute] = useState<Route>({ name: 'main' })
  const [library, setLibrary] = useState<Library | null>(null)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    try {
      const [styles, collections, options] = await Promise.all([api.styles(), api.collections(), api.options()])
      setLibrary({ styles, collections, options })
      setError('')
    } catch (problem) { setError((problem as Error).message) }
  }, [])
  useEffect(() => { refresh() }, [refresh, route.name])

  if (!library) {
    return (
      <div className="app" style={{ display: 'grid', placeItems: 'center' }}>
        {error ? <div style={{ textAlign: 'center' }}><div style={{ marginBottom: 14 }}>{error}</div><button className="btn pri" onClick={refresh}>Try again</button></div> : <span className="muted">Loading…</span>}
      </div>
    )
  }
  const home = () => setRoute({ name: 'main' })
  if (route.name === 'upload') {
    return (
      <Upload initialFile={route.file} initialCollection={route.collectionId} collections={library.collections} options={library.options}
        onCancel={home} onCreated={id => setRoute({ name: 'canvas', id })} />
    )
  }
  if (route.name === 'canvas') {
    return <Canvas key={route.id} styleId={route.id} library={library} onHome={home} />
  }
  return (
    <Main styles={library.styles} collections={library.collections} error={error} refresh={refresh}
      onOpen={id => setRoute({ name: 'canvas', id })} onNew={(file, collectionId) => setRoute({ name: 'upload', file, collectionId })} />
  )
}
