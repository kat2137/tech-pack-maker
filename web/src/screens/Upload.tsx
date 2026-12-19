import { useEffect, useRef, useState } from 'react'
import { UploadArrow } from '../components/icons'
import { TopBar } from '../components/TopBar'
import { api, assetUrl } from '../lib/api'
import { cropBetween, placeUpload, withoutAsset, type PdfChoice, type Placements } from '../lib/crop'
import { ACCEPT } from '../lib/files'
import { VIEW_LABELS } from '../lib/pages'
import type { Asset, Collection, Crop, Options, View } from '../lib/types'

const VIEWS: View[] = ['front', 'back', 'inner_front', 'inner_back']
const HINTS: Record<View, string> = { front: 'required', back: 'seams, slit', inner_front: 'lining, facings', inner_back: 'lining, labels' }

interface Details {
  name: string; style_no: string; brand: string; season: string; sample_size: string; size_range: string
  collection_id: string; garment_type: string; fabric: string; construction: string; color: string; swatch: Asset | null
}

function Step({ n, label, state }: { n: number; label: string; state: 'done' | 'on' | '' }) {
  return <div className={`step ${state}`}><span className="dot">{state === 'done' ? '✓' : n}</span>{label}</div>
}

function CropFrame({ asset, crop, onCrop }: { asset: Asset; crop: Crop; onCrop: (crop: Crop) => void }) {
  const frame = useRef<HTMLDivElement>(null)
  const [drag, setDrag] = useState<{ from: [number, number]; to: [number, number] } | null>(null)
  const at = (e: React.PointerEvent): [number, number] => {
    const r = frame.current!.getBoundingClientRect()
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]
  }
  const shown = (drag && cropBetween(drag.from, drag.to)) ?? crop
  const percent = (value: number) => `${value * 100}%`
  return (
    <div className="viewer">
      <div ref={frame} className="cropframe" style={{ aspectRatio: `${asset.width} / ${asset.height}` }}
        onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); setDrag({ from: at(e), to: at(e) }) }}
        onPointerMove={e => drag && setDrag({ ...drag, to: at(e) })}
        onPointerUp={() => { const next = drag && cropBetween(drag.from, drag.to); setDrag(null); if (next) onCrop(next) }}>
        <img src={assetUrl(asset.id)} alt="" draggable={false} />
        <div className="cropbox" style={{ left: percent(shown.x), top: percent(shown.y), width: percent(shown.width), height: percent(shown.height) }} />
      </div>
    </div>
  )
}

export function Upload({ initialFile, initialCollection, collections, options, onCancel, onCreated }: {
  initialFile?: File; initialCollection?: string; collections: Collection[]; options: Options
  onCancel: () => void; onCreated: (id: string) => void
}) {
  const [placements, setPlacements] = useState<Placements>({})
  const [view, setView] = useState<View>('front')
  const [busy, setBusy] = useState<'' | 'upload' | 'create'>('')
  const [error, setError] = useState('')
  const [hot, setHot] = useState(false)
  const [details, setDetails] = useState<Details>({
    name: '', style_no: '', brand: '', season: '', sample_size: 'S', size_range: '', collection_id: initialCollection ?? '',
    garment_type: '', fabric: '', construction: '', color: '', swatch: null,
  })
  const started = useRef(false)
  const current = placements[view]
  const set = (patch: Partial<Details>) => setDetails(d => ({ ...d, ...patch }))

  const attempt = async (kind: 'upload' | 'create', work: () => Promise<void>) => {
    setBusy(kind); setError('')
    try { await work() } catch (problem) { setError((problem as Error).message) } finally { setBusy('') }
  }
  const load = (file: File, into: View, choice: Omit<PdfChoice, 'file'> = { page: 1, clean: true }) => attempt('upload', async () => {
    const pdf = /\.pdf$/i.test(file.name) ? { file, ...choice } : undefined
    const asset = await api.upload(file, pdf)
    setPlacements(p => placeUpload(withoutAsset(p, p[into]?.asset.id), into, asset, pdf))
    setView(into)
  })
  useEffect(() => {
    if (!initialFile || started.current) return
    started.current = true
    load(initialFile, 'front')
  }, [initialFile])

  const create = () => attempt('create', async () => {
    const { fabric, construction, color, swatch, collection_id, name, ...header } = details
    const style = await api.addStyle({ ...header, name: name.trim() || 'Untitled style', collection_id: collection_id || null })
    for (const key of VIEWS) {
      const placed = placements[key]
      if (placed) await api.placeFigure(style.id, key, { asset_id: placed.asset.id, crop: placed.crop })
    }
    await api.addRow(style.id, 'materials', {
      role: 'main', name: fabric.trim() || 'Main fabric', construction, color_hex: color || null, swatch_asset_id: swatch?.id ?? null,
    })
    onCreated(style.id)
  })

  const step = busy === 'create' ? 3 : placements.front ? 2 : 1
  const state = (n: number) => (step > n ? 'done' : step === n ? 'on' : '')
  const text = (key: 'name' | 'style_no' | 'brand' | 'season' | 'sample_size' | 'size_range' | 'fabric', label: string, placeholder = '') => (
    <label className="field"><span className="label">{label}</span><input value={details[key]} placeholder={placeholder} maxLength={200} onChange={e => set({ [key]: e.target.value })} /></label>
  )

  return (
    <div className="app">
      <TopBar crumbs={[{ label: 'Tech packs', onClick: onCancel }, { label: 'New tech pack' }]} />
      <div className="steps">
        <Step n={1} label="Upload image" state={state(1)} /><div className="stepline" />
        <Step n={2} label="Check the views + details" state={state(2)} /><div className="stepline" />
        <Step n={3} label="Create" state={state(3)} />
        <div style={{ flex: 1 }} /><button className="btn sec" onClick={onCancel}>Cancel</button>
      </div>
      <div style={{ flex: 1, display: 'flex', gap: 24, padding: '20px 32px', minHeight: 0 }}>
        <section className="panel" style={{ flex: 1, padding: 18, display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ fontSize: 16, fontWeight: 600 }}>{VIEW_LABELS[view]} view</div>
            {current && <span className="dim">Drag over the image to change the area</span>}
            <div style={{ flex: 1 }} />
            {current && <button className="chip outline" onClick={() => setPlacements(({ [view]: _, ...rest }) => rest)}>Remove</button>}
            {current && <label className="chip outline" style={{ cursor: 'pointer' }}>Replace<input type="file" hidden accept={ACCEPT} onChange={e => e.target.files?.[0] && load(e.target.files[0], view)} /></label>}
          </div>
          {current ? (
            <CropFrame asset={current.asset} crop={current.crop} onCrop={crop => setPlacements(p => ({ ...p, [view]: { ...current, crop } }))} />
          ) : (
            <label className={`drop ${hot ? 'hot' : ''}`} style={{ flex: 1, height: 'auto', flexDirection: 'column', justifyContent: 'center', cursor: 'pointer' }}
              onDragOver={e => { e.preventDefault(); setHot(true) }} onDragLeave={() => setHot(false)}
              onDrop={e => { e.preventDefault(); setHot(false); if (e.dataTransfer.files[0]) load(e.dataTransfer.files[0], view) }}>
              <UploadArrow size={56} />
              <div style={{ fontSize: 17, fontWeight: 600 }}>{busy === 'upload' ? 'Uploading…' : `Drop the ${VIEW_LABELS[view].toLowerCase()} view here`}</div>
              <div className="muted">Line drawings work best. For a finished tech pack PDF, choose the page and its arrows and text are removed.</div>
              <span className="btn sec" style={{ marginTop: 6 }}>Browse files</span>
              <input type="file" hidden accept={ACCEPT} onChange={e => e.target.files?.[0] && load(e.target.files[0], view)} />
            </label>
          )}
          {current?.pdf && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <span className="chip outline mono" style={{ height: 30, gap: 12 }}>
                <button disabled={!!busy || current.pdf.page <= 1} aria-label="Previous page" onClick={() => load(current.pdf!.file, view, { ...current.pdf!, page: current.pdf!.page - 1 })}>‹</button>PDF page {current.pdf.page} of {current.asset.page_count}
                <button disabled={!!busy || current.pdf.page >= current.asset.page_count} aria-label="Next page" onClick={() => load(current.pdf!.file, view, { ...current.pdf!, page: current.pdf!.page + 1 })}>›</button>
              </span>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}><input type="checkbox" checked={current.pdf.clean} disabled={!!busy} onChange={e => load(current.pdf!.file, view, { ...current.pdf!, clean: e.target.checked })} />Remove arrows and text</label>
              {busy === 'upload' && <span className="muted">Reading the page…</span>}
            </div>
          )}
          {error && <div className="problem">{error}</div>}
          <div style={{ display: 'flex', gap: 12 }}>
            {VIEWS.map(key => (
              <button key={key} className={`viewslot ${placements[key] ? 'on' : ''} ${key === view ? 'current' : ''}`} onClick={() => setView(key)}>
                <span>{placements[key] ? '● ' : '+ '}{VIEW_LABELS[key].toUpperCase()}</span>
                <span className="dim">{placements[key]?.asset.original_name.slice(0, 16) ?? HINTS[key]}</span>
              </button>
            ))}
          </div>
        </section>
        <aside style={{ width: 460, display: 'flex', flexDirection: 'column', gap: 12, overflow: 'auto' }}>
          <section className="panel form">
            <label className="field wide"><span className="label">Garment type</span>
              <select value={details.garment_type} onChange={e => set({ garment_type: e.target.value })}><option value="">Choose…</option>{options.garment_types.map(g => <option key={g}>{g}</option>)}</select>
              <span className="dim" style={{ fontSize: 11 }}>Decides which descriptions are suggested. Your model will fill this in once it's trained.</span></label>
          </section>
          <section className="panel form">
            {text('fabric', 'Main fabric', 'e.g. Navy pig suede')}
            <label className="field"><span className="label">Fabric type</span>
              <select value={details.construction} onChange={e => set({ construction: e.target.value })}><option value="">Assume from the name</option>{options.fabrics.map(f => <option key={f}>{f}</option>)}</select></label>
            <label className="field"><span className="label">Colour</span>
              <span className="pick"><input type="color" value={details.color || '#ffffff'} onChange={e => set({ color: e.target.value })} />{details.color || 'None yet'}</span></label>
            <label className="field"><span className="label">Fabric photo</span>
              <span className="pick">{details.swatch ? <img src={assetUrl(details.swatch.id)} alt="" /> : <span className="dim">+</span>}{details.swatch ? details.swatch.original_name.slice(0, 18) : 'Add a swatch'}</span>
              <input type="file" hidden accept=".png,.jpg,.jpeg" onChange={e => { const file = e.target.files?.[0]; if (file) attempt('upload', async () => set({ swatch: await api.upload(file) })) }} /></label>
          </section>
          <section className="panel form">
            {text('name', 'Style name', 'e.g. Suede trench')}{text('style_no', 'Style no.')}
            {text('brand', 'Brand')}{text('season', 'Season', 'e.g. AW27')}
            {text('sample_size', 'Sample size')}{text('size_range', 'Size range', 'e.g. S - L')}
            <label className="field wide"><span className="label">Collection</span><select value={details.collection_id} onChange={e => set({ collection_id: e.target.value })}><option value="">None</option>{collections.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          </section>
          <div style={{ flex: 1 }} />
          <button className="btn pri" style={{ height: 46, flex: 'none', justifyContent: 'center', fontSize: 14 }} disabled={!placements.front || !!busy} onClick={create}>{busy === 'create' ? 'Creating…' : 'Create tech pack →'}</button>
        </aside>
      </div>
    </div>
  )
}
