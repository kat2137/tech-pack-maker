import { useEffect, useRef, useState } from 'react'
import type { Collection } from '../lib/types'
import { ACCEPT, ingest, type Ingested } from '../lib/ingest'
import { detect, type Detection } from '../lib/api'
import { flatSvg } from '../lib/flats'
import { SourceMark, Half, UploadArrow } from '../components/icons'
import { TopBar } from '../components/TopBar'

export interface NewPackDetails { styleName: string; styleNo: string; season: string; fabric: string; sampleSize: string; units: 'inch' | 'cm'; collectionId: string }

const sampleDrawing = (): Ingested => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="920" viewBox="0 0 400 460"><rect width="400" height="460" fill="#fff"/>${flatSvg('shirt', 'front', '#16191B', 1.6)}</svg>`
  return { name: 'sample-shirt-front.svg', kind: 'svg', dataUrl: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg), width: 800, height: 920 }
}

function Step({ n, label, state }: { n: number; label: string; state: 'done' | 'on' | '' }) {
  return <div className={`step ${state}`}><span className="dot">{state === 'done' ? '✓' : n}</span>{label}</div>
}

export function Upload({ initialFile, collections, onCancel, onGenerate }: {
  initialFile?: File; collections: Collection[]; onCancel: () => void
  onGenerate: (d: NewPackDetails, det: Detection) => Promise<void>
}) {
  const [img, setImg] = useState<Ingested | null>(null)
  const [det, setDet] = useState<Detection | null>(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [hot, setHot] = useState(false)
  const [d, setD] = useState<NewPackDetails>({ styleName: '', styleNo: 'TP-0143', season: 'SS27', fabric: 'Cotton poplin · 120 g/m²', sampleSize: 'M', units: 'inch', collectionId: collections[0]?.id ?? '' })
  const input = useRef<HTMLInputElement>(null)
  // Fit the image inside the viewer so detection boxes stay aligned with it.
  const viewer = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState({ w: 0, h: 0 })
  useEffect(() => {
    const el = viewer.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [img])

  const load = async (f: Ingested | File) => {
    setErr(''); setDet(null)
    try {
      const im = f instanceof File ? await ingest(f) : f
      setImg(im)
      setDet(await detect(im.dataUrl, im.name.startsWith('sample-')))
    } catch (e) { setErr((e as Error).message) }
  }
  useEffect(() => { if (initialFile) load(initialFile) }, [initialFile])

  const step: 1 | 2 | 3 = busy ? 3 : img ? 2 : 1
  const generate = async () => { if (!det) return; setBusy(true); await onGenerate({ ...d, styleName: d.styleName || 'Untitled style' }, det) }
  const set = (p: Partial<NewPackDetails>) => setD(v => ({ ...v, ...p }))

  return (
    <div className="app">
      <TopBar crumbs={[{ label: 'Tech packs', onClick: onCancel }, { label: 'New tech pack' }]} />
      <div className="steps">
        <Step n={1} label="Upload image" state={step > 1 ? 'done' : 'on'} />
        <div style={{ width: 60, height: 1, background: step > 1 ? 'var(--seafoam)' : 'var(--b2)' }} />
        <Step n={2} label="Check detection + details" state={step > 2 ? 'done' : step === 2 ? 'on' : ''} />
        <div style={{ width: 60, height: 1, background: step > 2 ? 'var(--seafoam)' : 'var(--b2)' }} />
        <Step n={3} label="Generate" state={step === 3 ? 'on' : ''} />
        <div style={{ flex: 1 }} /><button className="btn sec" onClick={onCancel}>Cancel</button>
      </div>
      <div style={{ flex: 1, display: 'flex', gap: 24, padding: '20px 32px', minHeight: 0 }}>
        <section className="panel" style={{ flex: 1, padding: 18, display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ fontSize: 16, fontWeight: 600 }}>Front view</div>
            {img && <span className="dim mono">{img.name} · {img.kind.toUpperCase()} → PNG {img.width}×{img.height}</span>}
            <div style={{ flex: 1 }} />
            {img && <button className="chip outline" onClick={() => input.current?.click()}>Replace</button>}
            {det && <span className="chip obs" style={{ background: 'var(--tint2)' }}>● {det.elements.length} areas found</span>}
            {img && !det && !err && <span className="chip outline mono">detecting…</span>}
          </div>
          <input ref={input} type="file" hidden accept={ACCEPT} onChange={e => e.target.files?.[0] && load(e.target.files[0])} />
          {img ? (
            <div ref={viewer} style={{ flex: 1, background: '#06132A', borderRadius: 10, display: 'grid', placeItems: 'center', overflow: 'hidden', minHeight: 0 }}>
              <div style={{ position: 'relative', ...(() => { const k = Math.min((box.w - 24) / img.width, (box.h - 24) / img.height) || 0; return { width: img.width * k, height: img.height * k } })() }}>
                <img src={img.dataUrl} alt="Uploaded front view" style={{ width: '100%', height: '100%', objectFit: 'contain', background: '#fff', display: 'block' }} />
                {det?.elements.filter(e => e.box).map(e => {
                  const [x, y, w, h] = e.box!
                  const inferred = e.source === 'inferred'
                  return (
                    <div key={e.label} style={{ position: 'absolute', left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 100}%`, height: `${h * 100}%`, border: `1.6px ${inferred ? 'dashed' : 'solid'} #0F7F72`, background: 'rgba(18,156,140,.08)', borderRadius: 4 }}>
                      <span className="mono" style={{ position: 'absolute', top: -20, left: -1, background: '#0A1A35', color: inferred ? 'var(--inf-text)' : 'var(--seafoam)', fontSize: 11, padding: '1px 8px', borderRadius: 4, whiteSpace: 'nowrap' }}>{e.label.toLowerCase()}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          ) : (
            <label className={`drop ${hot ? 'hot' : ''}`} style={{ flex: 1, height: 'auto', flexDirection: 'column', justifyContent: 'center', cursor: 'pointer' }}
              onDragOver={e => { e.preventDefault(); setHot(true) }} onDragLeave={() => setHot(false)}
              onDrop={e => { e.preventDefault(); setHot(false); const f = e.dataTransfer.files[0]; if (f) load(f) }}>
              <UploadArrow size={56} />
              <div style={{ fontSize: 17, fontWeight: 600 }}>Drop the front view here</div>
              <div className="muted">PNG, JPEG, PDF or SVG. PDF and SVG are converted to an image first.</div>
              <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
                <span className="btn sec">Browse files</span>
                <button className="btn sec" onClick={e => { e.preventDefault(); load(sampleDrawing()) }}>Use a sample drawing</button>
              </div>
              <input type="file" hidden accept={ACCEPT} onChange={e => e.target.files?.[0] && load(e.target.files[0])} />
            </label>
          )}
          {err && <div style={{ color: '#F2A7A0' }}>{err}</div>}
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <div className={`viewslot ${img ? 'on' : ''}`}><span>{img ? '● FRONT' : 'FRONT'}</span><span className="dim">{img ? img.name.slice(0, 16) : 'required'}</span></div>
            {[['BACK', 'yoke, pleat'], ['DETAIL', 'inside, seams'], ['LABEL', 'fibre, care']].map(([a, b]) => (
              <div className="viewslot" key={a}><span style={{ fontSize: 18, color: 'var(--seafoam)' }}>+</span><span>{a}</span><span className="dim">{b}</span></div>
            ))}
            <div className="dim" style={{ fontSize: 12, marginLeft: 8, lineHeight: 1.6 }}>More views,<br />fewer guesses.</div>
          </div>
        </section>
        <aside style={{ width: 460, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <section className="panel" style={{ padding: 18, opacity: det ? 1 : .55 }}>
            <div className="label">Detected garment</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '10px 0 12px' }}>
              <div style={{ fontSize: 20, fontWeight: 700 }}>{det?.garmentLabel ?? '—'}</div><span className="muted">{det ? 'long sleeve' : 'waiting for an image'}</span>
            </div>
            {det?.elements.map(e => (
              <div className="det" key={e.label}><SourceMark s={e.source} /><span style={{ width: 76 }}>{e.label}</span><span className="muted" style={{ flex: 1 }}>{e.detail}</span><span className="dim" style={{ fontSize: 11 }}>{e.source}</span></div>
            ))}
            {det?.elements.some(e => e.source === 'inferred') && (
              <div className="inf" style={{ marginTop: 10, display: 'flex', gap: 10, fontSize: 12, background: 'var(--tint)', border: '1px dashed var(--inf-line)', borderRadius: 8, padding: '10px 12px' }}>
                <Half /><span>Some areas are partly hidden. They will be suggested and marked for you to confirm on the canvas.</span>
              </div>
            )}
            {det?.sample && <div className="dim mono" style={{ marginTop: 10, fontSize: 11 }}>Sample result: detection service not connected yet.</div>}
          </section>
          <section className="panel" style={{ padding: 16, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 14px' }}>
            <label className="field" style={{ gridColumn: '1/3' }}><span className="label">Style name</span><input value={d.styleName} placeholder="e.g. Poplin shirt" onChange={e => set({ styleName: e.target.value })} /></label>
            <label className="field"><span className="label">Style no.</span><input className="mono" value={d.styleNo} onChange={e => set({ styleNo: e.target.value })} /></label>
            <label className="field"><span className="label">Collection</span><select value={d.collectionId} onChange={e => set({ collectionId: e.target.value })}>{collections.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            <label className="field" style={{ gridColumn: '1/3' }}><span className="label">Fabric</span>
              <select value={d.fabric} onChange={e => set({ fabric: e.target.value })}>{['Cotton poplin · 120 g/m²', 'Cotton oxford · 160 g/m²', 'Cotton jersey · 200 g/m²', 'Wool gabardine · 260 g/m²', 'Silk satin · 90 g/m²', 'Linen · 180 g/m²'].map(f => <option key={f}>{f}</option>)}</select>
              <span className="dim" style={{ fontSize: 11 }}>Fabric narrows which finishes are suggested.</span></label>
            <label className="field"><span className="label">Sample size</span><select value={d.sampleSize} onChange={e => set({ sampleSize: e.target.value })}>{['XS', 'S', 'M', 'L', 'XL'].map(s => <option key={s}>{s}</option>)}</select></label>
            <div className="field"><span className="label">Units</span><div className="seg">{(['inch', 'cm'] as const).map(u => <button key={u} className={d.units === u ? 'on' : ''} onClick={() => set({ units: u })}>{u}</button>)}</div></div>
          </section>
          <div style={{ flex: 1 }} />
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn sec" style={{ height: 46 }} onClick={onCancel}>Save draft</button>
            <button className="btn pri" style={{ flex: 1, height: 46, justifyContent: 'center', fontSize: 14 }} disabled={!det || busy} onClick={generate}>{busy ? 'Generating…' : 'Generate tech pack →'}</button>
          </div>
        </aside>
      </div>
    </div>
  )
}
