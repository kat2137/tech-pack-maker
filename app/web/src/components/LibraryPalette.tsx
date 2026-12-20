import { useEffect, useState } from 'react'
import { api, assetUrl } from '../lib/api'
import { SHOWS, words } from '../lib/pages'
import { pathOf } from '../lib/shapes'
import type { Drawing, DrawingName, Shows } from '../lib/types'

const PREVIEW = 100
const SIZES = { least: 0.08, most: 0.6, step: 0.01 }

export interface Stamp { drawing: Drawing; size: number; mirrored: boolean }

const Head = ({ title, onClose }: { title: string; onClose: () => void }) => (
  <div className="ink" style={{ display: 'flex', alignItems: 'center', padding: '9px 14px' }}><span style={{ flex: 1, fontWeight: 500 }}>{title}</span><button type="button" className="mono esc" onClick={onClose}>esc</button></div>
)

function Preview({ drawing, mirrored }: { drawing: Drawing; mirrored?: boolean }) {
  if (drawing.asset_id) return <img src={assetUrl(drawing.asset_id)} alt="" loading="lazy" style={{ borderRadius: drawing.round ? '50%' : 0 }} />
  return (
    <svg viewBox={`-6 -6 ${PREVIEW + 12} ${PREVIEW + 12}`} aria-hidden>
      {drawing.strokes.map((s, i) => <path key={i} d={pathOf(s.points.map(p => [(mirrored ? 1 - p.x : p.x) * PREVIEW, p.y * PREVIEW]), s.curved)} fill="none" stroke="#C22A2A" strokeWidth={1.6} />)}
    </svg>
  )
}

export function LibraryPalette({ styleId, parts, version, stamp, style, onUse, onStamp, onDelete, onAdd, onClose }: {
  styleId: string; parts: string[]; version: number; stamp: Stamp | null; style: React.CSSProperties
  onUse: (drawing: Drawing) => void; onStamp: (stamp: Stamp | null) => void; onDelete: (drawing: Drawing) => void; onAdd: () => void; onClose: () => void
}) {
  const [drawings, setDrawings] = useState<Drawing[] | null>(null)
  const [part, setPart] = useState('')
  const [shows, setShows] = useState<Shows | ''>('')
  useEffect(() => {
    let live = true
    api.drawings(styleId).then(found => live && setDrawings(found), () => live && setDrawings([]))
    return () => { live = false }
  }, [styleId, version])

  const mentions = (d: Drawing) => !part || d.element === part || d.callouts.some(note => note.element === part)
  const found = (drawings ?? []).filter(d => mentions(d) && (!shows || d.shows === shows))
  const available = parts.filter(p => drawings?.some(d => d.element === p || d.callouts.some(note => note.element === p)))
  return (
    <div className="palette library" style={{ width: 320, ...style }} role="dialog" aria-label="Detail library">
      <Head title="Detail library" onClose={onClose} />
      <div style={{ padding: '12px 14px 8px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <select className="box" aria-label="Part" value={part} onChange={e => setPart(e.target.value)} style={{ height: 32, padding: '0 8px', fontSize: 13 }}>
          <option value="">All parts</option>{available.map(p => <option key={p} value={p}>{words(p)}</option>)}
        </select>
        <div className="kinds">{SHOWS.map(s => <button key={s.shows} title={s.hint} className={shows === s.shows ? 'on' : ''} onClick={() => setShows(shows === s.shows ? '' : s.shows)}>{s.label}</button>)}</div>
      </div>
      {stamp && (
        <div className="stamp">
          <div className="thumb"><Preview drawing={stamp.drawing} mirrored={stamp.mirrored} /></div>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12.5 }}>
            <b style={{ fontWeight: 600 }}>Click on the flat to place it</b>
            <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>Size<input type="range" min={SIZES.least} max={SIZES.most} step={SIZES.step} value={stamp.size} onChange={e => onStamp({ ...stamp, size: Number(e.target.value) })} style={{ flex: 1 }} /></label>
            <button className={`chk ${stamp.mirrored ? 'on' : ''}`} onClick={() => onStamp({ ...stamp, mirrored: !stamp.mirrored })}><span>{stamp.mirrored ? '✓' : ''}</span>Mirror</button>
          </div>
        </div>
      )}
      <div className="drawings">
        {found.map(d => (
          <div key={d.id} className={`drawing ${stamp?.drawing.id === d.id ? 'on' : ''}`}>
            <button onClick={() => (d.asset_id ? onUse(d) : onStamp({ drawing: d, size: 0.22, mirrored: false }))} title={d.callouts.map(note => note.text).join('\n')}>
              <span className="thumb"><Preview drawing={d} /></span>
              <span className="name">{d.title}</span>
              <span className="from">{d.source_ref}</span>
            </button>
            <button className="discard" aria-label={`Delete ${d.title} from the library`} title="Delete from the library" onClick={() => onDelete(d)}>✕</button>
          </div>
        ))}
        {drawings && !found.length && <div style={{ gridColumn: '1 / 3', fontSize: 12.5, color: '#5B646B', padding: '6px 2px 14px' }}>Nothing saved here yet. Add your own drawing below.</div>}
      </div>
      <div className="palettenote"><button className="ink" onClick={onAdd} style={{ width: '100%', padding: 9, fontSize: 13, fontWeight: 500 }}>+ Add my own drawing</button></div>
    </div>
  )
}

export function DrawingForm({ title, start, parts, needsFile, style, onSave, onClose }: {
  title: string; start?: Partial<DrawingName>; parts: string[]; needsFile: boolean; style: React.CSSProperties
  onSave: (name: DrawingName, file: File | null) => void; onClose: () => void
}) {
  const [name, setName] = useState(start?.title ?? '')
  const [part, setPart] = useState(start?.element ?? '')
  const [shows, setShows] = useState<Shows>(start?.shows ?? 'opened')
  const [file, setFile] = useState<File | null>(null)
  const ready = name.trim() && (file || !needsFile)
  return (
    <form className="palette" style={{ width: 320, ...style }} aria-label={title} onSubmit={e => { e.preventDefault(); if (ready) onSave({ title: name.trim(), shows, element: part || null }, file) }}>
      <Head title={title} onClose={onClose} />
      <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {needsFile && <label className="box filepick"><input type="file" hidden accept=".png,.jpg,.jpeg,.pdf,.svg" onChange={e => setFile(e.target.files?.[0] ?? null)} />{file?.name ?? 'Choose the drawing (PNG, JPEG, SVG, PDF)'}</label>}
        <input className="box text" autoFocus={!needsFile} value={name} maxLength={200} onChange={e => setName(e.target.value)} placeholder="Name, e.g. Button fly, open" aria-label="Name" />
        <select className="box" aria-label="Part" value={part} onChange={e => setPart(e.target.value)} style={{ height: 34, padding: '0 8px', fontSize: 13 }}>
          <option value="">Part…</option>{parts.map(p => <option key={p} value={p}>{words(p)}</option>)}
        </select>
        <div className="kinds">{SHOWS.map(s => <button type="button" key={s.shows} title={s.hint} className={shows === s.shows ? 'on' : ''} onClick={() => setShows(s.shows)}>{s.label}</button>)}</div>
        <button className="ink" type="submit" disabled={!ready} style={{ padding: 9, fontSize: 13, fontWeight: 500 }}>{needsFile ? 'Add to this tech pack and the library' : 'Save to the library'}</button>
      </div>
    </form>
  )
}
