import { useState } from 'react'
import { Folder, Half, UploadArrow } from '../components/icons'
import { TopBar } from '../components/TopBar'
import { api, figureUrl } from '../lib/api'
import { ACCEPT } from '../lib/files'
import type { Collection, StyleCard } from '../lib/types'

const ago = (iso: string) => {
  const minutes = Math.round((Date.now() - new Date(iso.endsWith('Z') || iso.includes('+') ? iso : `${iso}Z`).getTime()) / 60_000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes}m ago`
  if (minutes < 60 * 24) return `${Math.round(minutes / 60)}h ago`
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

const Thumbnail = ({ style, height }: { style: StyleCard; height: number }) =>
  style.front ? <img src={figureUrl(style.id, style.front, true)} alt="" style={{ height, maxWidth: '90%', objectFit: 'contain' }} /> : <span style={{ color: '#8A9399', fontSize: 11 }}>No front</span>

export function Main({ styles, collections, error, refresh, onOpen, onNew }: {
  styles: StyleCard[]; collections: Collection[]; error: string
  refresh: () => Promise<void>; onOpen: (id: string) => void; onNew: (file?: File, collectionId?: string) => void
}) {
  const [collectionId, setCollectionId] = useState<string | null>(null)
  const [reviewOnly, setReviewOnly] = useState(false)
  const [query, setQuery] = useState('')
  const [hot, setHot] = useState(false)
  const [naming, setNaming] = useState(false)
  const collection = collections.find(c => c.id === collectionId)
  const found = (style: StyleCard) => `${style.name} ${style.style_no} ${style.brand}`.toLowerCase().includes(query.toLowerCase())
  const shown = styles.filter(s => (!collectionId || s.collection_id === collectionId) && (!reviewOnly || s.to_confirm_count > 0) && found(s))
  const start = (file?: File) => onNew(file, collectionId ?? undefined)

  const addCollection = async (name: string) => {
    setNaming(false)
    if (!name.trim()) return
    await api.addCollection(name.trim())
    await refresh()
  }
  const remove = async (style: StyleCard) => {
    if (!window.confirm(`Delete ${style.name}? This can't be undone.`)) return
    await api.deleteStyle(style.id)
    await refresh()
  }
  const nav = (icon: React.ReactNode, label: string, count: number, on: boolean, click: () => void) => (
    <button key={label} className={`nav ${on ? 'on' : ''}`} onClick={click}><span className="ic">{icon}</span>{label}<span className="n">{count}</span></button>
  )

  return (
    <div className="app">
      <TopBar crumbs={[{ label: collection?.name ?? 'All tech packs', onClick: () => setCollectionId(null) }]}>
        <label className="search">⌕<input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search styles and codes" /></label>
      </TopBar>
      <div className="body">
        <aside className="side">
          {nav('▤', 'All tech packs', styles.length, !collectionId && !reviewOnly, () => { setCollectionId(null); setReviewOnly(false) })}
          {nav(<Half />, 'Review queue', styles.filter(s => s.to_confirm_count).length, !collectionId && reviewOnly, () => { setCollectionId(null); setReviewOnly(true) })}
          <div className="sechead"><span className="label">Collections</span><button className="muted" style={{ marginLeft: 'auto', fontSize: 16 }} onClick={() => setNaming(true)} aria-label="New collection">+</button></div>
          {collections.map(c => nav(<Folder />, c.name, styles.filter(s => s.collection_id === c.id).length, collectionId === c.id, () => { setCollectionId(c.id); setReviewOnly(false) }))}
          {naming && (
            <form onSubmit={e => { e.preventDefault(); addCollection(String(new FormData(e.currentTarget).get('name'))) }}>
              <input name="name" autoFocus placeholder="Collection name" className="inline" onBlur={e => addCollection(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') { e.currentTarget.value = ''; setNaming(false) } }} />
            </form>
          )}
        </aside>
        <main className="content">
          {error && <div className="problem">{error}</div>}
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12 }}>
            <div><div className="h1">{collection?.name ?? (reviewOnly ? 'Review queue' : 'All tech packs')}</div><div className="muted mono" style={{ marginTop: 6, fontSize: 12.5 }}>{shown.length} {shown.length === 1 ? 'style' : 'styles'}</div></div>
            <div style={{ flex: 1 }} />
            <button className="btn sec" onClick={() => setNaming(true)}><Folder /> New collection</button>
            <button className="btn pri" onClick={() => start()}>+ New tech pack</button>
          </div>
          <label className={`drop ${hot ? 'hot' : ''}`} onDragOver={e => { e.preventDefault(); setHot(true) }} onDragLeave={() => setHot(false)}
            onDrop={e => { e.preventDefault(); setHot(false); if (e.dataTransfer.files[0]) start(e.dataTransfer.files[0]) }}>
            <UploadArrow />
            <div><div style={{ fontSize: 16, fontWeight: 600 }}>Start here: drop a garment drawing</div><div className="muted" style={{ marginTop: 4 }}>Front and back can be in one image. They are split for you.</div></div>
            <div style={{ flex: 1 }} /><span className="dim mono" style={{ fontSize: 12 }}>PNG · JPEG · PDF · SVG</span>
            <span className="btn sec">Browse files</span>
            <input type="file" hidden accept={ACCEPT} onChange={e => e.target.files?.[0] && start(e.target.files[0])} />
          </label>
          <div className="grid4">
            {shown.map(style => (
              <div key={style.id} className="panel card">
                <button onClick={() => onOpen(style.id)} style={{ width: '100%', textAlign: 'left' }}>
                  <div className="thumb"><Thumbnail style={style} height={138} /></div>
                  <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <b style={{ fontWeight: 600, fontSize: 15 }}>{style.name}</b>
                      {style.to_confirm_count > 0 && <span className="chip infd mono" style={{ fontSize: 11.5 }}><Half />{style.to_confirm_count} to confirm</span>}
                    </div>
                    <div className="muted" style={{ fontSize: 12.5 }}>{[style.style_no, style.brand, style.main_fabric].filter(Boolean).join(' · ') || 'No details yet'}</div>
                    <div className="dim" style={{ fontSize: 12 }}>{ago(style.updated_at)}</div>
                  </div>
                </button>
                <button className="remove" onClick={() => remove(style)} aria-label={`Delete ${style.name}`} title="Delete">✕</button>
              </div>
            ))}
          </div>
          {!shown.length && <div className="muted" style={{ textAlign: 'center', padding: 40 }}>{query ? 'No style matches your search.' : 'No tech packs here yet. Drop a drawing above to make the first one.'}</div>}
        </main>
      </div>
    </div>
  )
}
