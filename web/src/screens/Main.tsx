import { useState } from 'react'
import type { Collection, Status, TechPack } from '../lib/types'
import { flatSvg } from '../lib/flats'
import { Folder, Half, UploadArrow } from '../components/icons'
import { TopBar } from '../components/TopBar'

const Flat = ({ p, w, h }: { p: TechPack; w: number; h: number }) => (
  <svg width={w} height={h} viewBox="0 0 400 460" dangerouslySetInnerHTML={{ __html: flatSvg(p.garment, 'front', '#16191B', 2) }} />
)

const STATUS: Record<Status, [string, string]> = {
  review: ['chip infd mono', 'to review'], draft: ['chip outline mono', 'draft'],
  ready: ['chip obs mono', '● ready'], exported: ['chip mono muted', 'exported'],
}

export function Main({ packs, collections, onOpen, onNew, onNewCollection }: {
  packs: TechPack[]; collections: Collection[]
  onOpen: (id: string) => void; onNew: (file?: File) => void; onNewCollection: () => void
}) {
  const [coll, setColl] = useState<string | null>(null)
  const [filter, setFilter] = useState<Status | 'all'>('all')
  const [hot, setHot] = useState(false)
  const toReview = (p: TechPack) => p.callouts.filter(c => c.source === 'inferred').length
  const shown = packs.filter(p => (!coll || p.collectionId === coll) && (filter === 'all' || p.status === filter))
  const title = coll ? collections.find(c => c.id === coll)!.name : 'All tech packs'
  const nav = (icon: React.ReactNode, label: string, n: number | string, on: boolean, click: () => void) => (
    <button key={label} className={`nav ${on ? 'on' : ''}`} onClick={click}><span className="ic">{icon}</span>{label}<span className="n">{n}</span></button>
  )
  return (
    <div className="app">
      <TopBar crumbs={[{ label: 'Halden', onClick: () => setColl(null) }]} />
      <div className="body">
        <aside className="side">
          <div className="ws"><span className="mark">H</span><b style={{ fontWeight: 600 }}>Halden</b><span className="dim" style={{ marginLeft: 'auto' }}>▾</span></div>
          {nav('▤', 'All tech packs', packs.length, !coll && filter === 'all', () => { setColl(null); setFilter('all') })}
          {nav(<Half />, 'Review queue', packs.filter(p => p.status === 'review').length, !coll && filter === 'review', () => { setColl(null); setFilter('review') })}
          <div className="sechead"><span className="label">Collections</span><button className="muted" style={{ marginLeft: 'auto', fontSize: 16 }} onClick={onNewCollection} aria-label="New collection">+</button></div>
          {collections.map(c => nav(<Folder />, c.name, packs.filter(p => p.collectionId === c.id).length, coll === c.id, () => setColl(c.id)))}
          <div className="sechead"><span className="label">Library</span></div>
          {[['≋', 'Finishes'], ['⌇', 'Stitches'], ['◎', 'Trims & BOM'], ['▦', 'Fabrics'], ['⧉', 'Page templates']].map(([i, l]) => nav(i, l, '', false, () => {}))}
          <div style={{ flex: 1 }} />
          {nav('⚙', 'Settings', '', false, () => {})}
        </aside>
        <main className="content">
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12 }}>
            <div><div className="h1">{title}</div><div className="muted mono" style={{ marginTop: 6, fontSize: 12.5 }}>{shown.length} styles · {collections.length} collections</div></div>
            <div style={{ flex: 1 }} />
            <button className="btn sec" onClick={onNewCollection}><Folder /> New collection</button>
            <button className="btn pri" onClick={() => onNew()}>+ New tech pack</button>
          </div>
          <label className={`drop ${hot ? 'hot' : ''}`} onDragOver={e => { e.preventDefault(); setHot(true) }} onDragLeave={() => setHot(false)}
            onDrop={e => { e.preventDefault(); setHot(false); const f = e.dataTransfer.files[0]; if (f) onNew(f) }}>
            <UploadArrow />
            <div><div style={{ fontSize: 16, fontWeight: 600 }}>Start here: drop a garment drawing or photo</div><div className="muted" style={{ marginTop: 4 }}>A front view is enough. Back and detail views improve yoke, pleat and inside finishes.</div></div>
            <div style={{ flex: 1 }} /><span className="dim mono" style={{ fontSize: 12 }}>PNG · JPEG · PDF · SVG</span>
            <span className="btn sec">Browse files</span>
            <input type="file" hidden accept=".png,.jpg,.jpeg,.pdf,.svg" onChange={e => e.target.files?.[0] && onNew(e.target.files[0])} />
          </label>
          {!coll && <>
            <div style={{ display: 'flex', alignItems: 'center' }}><div style={{ fontSize: 17, fontWeight: 600 }}>Collections</div></div>
            <div className="grid4" style={{ marginTop: -8 }}>
              {collections.slice(0, 3).map(c => {
                const ps = packs.filter(p => p.collectionId === c.id)
                const rv = ps.filter(p => p.status === 'review').length
                return (
                  <button key={c.id} className="folder" onClick={() => setColl(c.id)}>
                    <div className="tab" />
                    <div className="panel bodyf">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span className="muted"><Folder /></span><b style={{ fontWeight: 600, fontSize: 15.5 }}>{c.name}</b><span className="chip outline mono" style={{ marginLeft: 'auto', height: 22, fontSize: 11 }}>{c.season}</span></div>
                      <div style={{ display: 'flex', gap: 8, minHeight: 64 }}>{ps.slice(0, 4).map(p => <div className="mini" key={p.id}><Flat p={p} w={46} h={52} /></div>)}</div>
                      <div className="mono" style={{ display: 'flex', fontSize: 12.5 }}><span className="muted">{ps.length} styles</span>{rv > 0 && <span className="inf" style={{ marginLeft: 'auto', display: 'flex', gap: 6, alignItems: 'center' }}><Half />{rv} to review</span>}</div>
                    </div>
                  </button>
                )
              })}
              <button className="newfold" onClick={onNewCollection}><span style={{ fontSize: 24, color: 'var(--seafoam)', fontWeight: 300 }}>+</span><span style={{ fontWeight: 500, color: 'var(--text)' }}>New collection</span><span className="dim" style={{ fontSize: 12.5 }}>Group styles by season, drop or factory</span></button>
            </div>
          </>}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ fontSize: 17, fontWeight: 600, marginRight: 12 }}>{coll ? 'Styles' : 'Recent'}</div>
            {(['all', 'review', 'draft', 'ready', 'exported'] as const).map(f => (
              <button key={f} className={`chip ${filter === f ? 'solid' : f === 'review' ? 'infd' : 'outline'}`} style={{ height: 30, padding: '0 12px' }} onClick={() => setFilter(f)}>
                {{ all: 'All', review: 'To review', draft: 'Drafts', ready: 'Ready', exported: 'Exported' }[f]}
              </button>
            ))}
          </div>
          <div className="grid4">
            {shown.map(p => (
              <button key={p.id} className="panel card" onClick={() => onOpen(p.id)}>
                <div className="thumb"><Flat p={p} w={120} h={138} /></div>
                <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <b style={{ fontWeight: 600, fontSize: 15 }}>{p.styleName}</b>
                    <span className={STATUS[p.status][0]} style={{ fontSize: 11.5, ...(p.status === 'ready' ? { background: 'var(--tint2)' } : p.status === 'exported' ? { background: 'var(--raised)' } : {}) }}>
                      {p.status === 'review' ? <><Half />{toReview(p)} to review</> : STATUS[p.status][1]}
                    </span>
                  </div>
                  <div className="muted" style={{ fontSize: 12.5 }}><span className="mono">{p.styleNo}</span> · {collections.find(c => c.id === p.collectionId)?.name} · {p.updated}</div>
                </div>
              </button>
            ))}
          </div>
        </main>
      </div>
    </div>
  )
}
