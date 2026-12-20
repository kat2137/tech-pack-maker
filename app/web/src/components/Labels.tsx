import { useState } from 'react'
import { api, assetUrl } from '../lib/api'
import { WHOLE } from '../lib/crop'
import { ACCEPT } from '../lib/files'
import { ATTACHMENTS, fittingSize, LABEL_KINDS, labelShape, POSITIONS } from '../lib/labels'
import { parseCm } from '../lib/shapes'
import type { Asset, Crop, Material, TechPack } from '../lib/types'
import { CropFrame } from './CropFrame'
import { Editable } from './Editable'
import { needsCheck, Remove, type TableActions } from './tables'

const ART = { w: 176, h: 118, room: 22, pad: 4 }
const SAME_SHAPE = 0.22
const cm = (value: number) => `${+value.toFixed(2)} cm`

export interface LabelActions extends TableActions {
  onLabelSpec: () => void
  onShowLabel: (material: Material) => void
}

function Head({ x, y, turn, color }: { x: number; y: number; turn: number; color: string }) {
  return <path d="M0 0 L7 2.2 L5 0 L7 -2.2 Z" fill={color} transform={`translate(${x} ${y}) rotate(${turn})`} />
}

export function LabelArt({ label, color }: { label: Material; color: string }) {
  const shape = labelShape(label)
  const space = { w: ART.w - ART.room - ART.pad * 2 - 18, h: ART.h - ART.room - ART.pad }
  const w = Math.min(space.w, space.h * shape), h = w / shape
  const x = ART.pad + (space.w - w) / 2, y = ART.pad + (space.h - h) / 2
  const below = y + h + 9, beside = x + w + 9
  return (
    <svg width={ART.w} height={ART.h} viewBox={`0 0 ${ART.w} ${ART.h}`} fontSize={9.5}>
      {label.swatch_asset_id && <image href={assetUrl(label.swatch_asset_id)} x={x} y={y} width={w} height={h} preserveAspectRatio="xMidYMid meet" />}
      <rect x={x} y={y} width={w} height={h} fill="none" stroke="#16191B" strokeWidth={0.9} strokeDasharray={label.swatch_asset_id ? undefined : '3 2.5'} />
      {!label.swatch_asset_id && <text className="noprint" x={x + w / 2} y={y + h / 2 + 3} textAnchor="middle" fill="#8A9399" fontStyle="italic">+ artwork</text>}
      {label.width_cm && (
        <g stroke={color} strokeWidth={1}>
          <line x1={x + 3} y1={below} x2={x + w - 3} y2={below} /><g stroke="none"><Head x={x} y={below} turn={0} color={color} /><Head x={x + w} y={below} turn={180} color={color} /></g>
          <text x={x + w / 2} y={below + 11} textAnchor="middle" fill={color} stroke="none" fontWeight={700}>{cm(label.width_cm)}</text>
        </g>
      )}
      {label.height_cm && (
        <g stroke={color} strokeWidth={1}>
          <line x1={beside} y1={y + 3} x2={beside} y2={y + h - 3} /><g stroke="none"><Head x={beside} y={y} turn={90} color={color} /><Head x={beside} y={y + h} turn={-90} color={color} /></g>
          <text x={beside + 5} y={y + h / 2 + 3} fill={color} stroke="none" fontWeight={700}>{cm(label.height_cm)}</text>
        </g>
      )}
    </svg>
  )
}

const Fact = ({ name, children }: { name: string; children: React.ReactNode }) => <div className="fact"><span>{name}</span>{children}</div>

export function LabelCards({ pack, shown, color, actions }: { pack: TechPack; shown: Set<string>; color: string; actions: LabelActions }) {
  const labels = pack.materials.filter(m => m.role === 'label')
  const composition = pack.materials.filter(m => m.composition).map(m => `${m.role === 'main' ? 'Shell' : m.name}: ${m.composition}`).join('. ')
  const size = (m: Material, key: 'width_cm' | 'height_cm', label: string) =>
    <Editable value={m[key] ? String(m[key]) : ''} label={label} className="plain num" placeholder="cm" onSave={text => actions.onMaterial({ ...m, [key]: parseCm(text) || null })} />
  return (
    <div className="labelcards">
      {labels.map(m => (
        <div key={m.id} className={`labelcard ${needsCheck(m) ? 'assumedcard' : ''}`}>
          <label className="labelart" title="Click to change the artwork"><LabelArt label={m} color={color} /><input type="file" hidden accept=".png,.jpg,.jpeg,.svg,.pdf" onChange={e => e.target.files?.[0] && actions.onMaterialImage(m, e.target.files[0])} /></label>
          <div className="labelfacts">
            <Editable value={m.name} label="Label" className="plain strong" onSave={name => name.trim() && actions.onMaterial({ ...m, name })} />
            <Fact name="Size"><div className="sizes">{size(m, 'width_cm', 'Width')}<i>×</i>{size(m, 'height_cm', 'Height')}<i>cm</i>{m.size && !m.width_cm && <em>{m.size}</em>}</div></Fact>
            <Fact name="Position"><Editable value={m.placement} label="Position" options={POSITIONS} className="plain" placeholder="where it goes" onSave={placement => actions.onMaterial({ ...m, placement })} /></Fact>
            <Fact name="Attached"><Editable value={m.attachment} label="Attached" options={ATTACHMENTS} className="plain" placeholder="how it is attached" onSave={attachment => actions.onMaterial({ ...m, attachment })} /></Fact>
            <Fact name="Notes"><Editable value={m.notes} label="Notes" rows={3} className="plain" placeholder={/care|composition/i.test(m.name) && composition ? composition : 'material, colour, fold'} onSave={notes => actions.onMaterial({ ...m, notes })} /></Fact>
            {!shown.has(m.id) && <button className="showlabel noprint" onClick={() => actions.onShowLabel(m)}>Show on the garment</button>}
          </div>
          <Remove label={m.name} onClick={() => actions.onDeleteRow('materials', m.id)} />
        </div>
      ))}
      {!labels.length && <div className="noprint hintbox">No labels yet. Upload a label spec, or add the usual labels.</div>}
      <div className="tabletools noprint"><button className="dark" onClick={actions.onLabelSpec}>Upload label spec</button><button onClick={() => actions.onAssume('label')}>Add usual labels</button><button onClick={() => actions.onAddMaterial('label')}>+ Empty label</button></div>
    </div>
  )
}

export interface NewLabel { name: string; placement: string; attachment: string; width_cm: number | null; height_cm: number | null; asset: Asset; crop: Crop }

export function LabelSpec({ style, onAdd, onClose }: { style: React.CSSProperties; onAdd: (label: NewLabel) => Promise<void>; onClose: () => void }) {
  const [file, setFile] = useState<File | null>(null)
  const [page, setPage] = useState(1)
  const [asset, setAsset] = useState<Asset | null>(null)
  const [crop, setCrop] = useState<Crop>(WHOLE)
  const [size, setSize] = useState({ width: '', height: '', typed: false })
  const [facts, setFacts] = useState(LABEL_KINDS[0])
  const [status, setStatus] = useState<'' | 'reading' | 'saving'>('')
  const [problem, setProblem] = useState('')
  const [added, setAdded] = useState<string[]>([])

  const shapeOf = (from: Asset, area: Crop) => (from.width * area.width) / (from.height * area.height)
  const suggest = (from: Asset, area: Crop) => {
    const found = fittingSize(from.sizes_cm, shapeOf(from, area))
    if (!size.typed) setSize({ width: found ? String(found.width) : '', height: found ? String(found.height) : '', typed: false })
  }
  const read = async (next: File, number: number) => {
    setStatus('reading'); setProblem('')
    try {
      const sent = await api.upload(next, { page: number })
      const area = sent.figures.length > 1 ? sent.figures[0] : WHOLE
      setFile(next); setPage(number); setAsset(sent); setCrop(area); suggest(sent, area)
    } catch (error) { setProblem((error as Error).message) } finally { setStatus('') }
  }
  const width = parseCm(size.width), height = parseCm(size.height)
  const wrongShape = asset && width && height && Math.abs(Math.log(shapeOf(asset, crop) / (width / height))) > SAME_SHAPE
  const save = async (another: boolean) => {
    if (!asset || !facts.name.trim()) return
    setStatus('saving'); setProblem('')
    try {
      await onAdd({ name: facts.name.trim(), placement: facts.placement, attachment: facts.attachment, width_cm: width || null, height_cm: height || null, asset, crop })
      if (!another) { onClose(); return }
      setAdded(list => [...list, facts.name])
      setFacts(LABEL_KINDS.find(kind => ![...added, facts.name].includes(kind.name)) ?? LABEL_KINDS.at(-1)!)
      setSize({ width: '', height: '', typed: false })
    } catch (error) { setProblem((error as Error).message) } finally { setStatus('') }
  }
  const field = (label: string, key: 'name' | 'placement' | 'attachment', options: string[]) => (
    <label className="specfield"><span>{label}</span><input className="box text" list={`spec-${key}`} value={facts[key]} maxLength={200} onChange={e => setFacts({ ...facts, [key]: e.target.value })} /><datalist id={`spec-${key}`}>{options.map(o => <option key={o} value={o} />)}</datalist></label>
  )
  return (
    <form className="palette labelspec" style={style} aria-label="Label spec" onSubmit={e => { e.preventDefault(); save(false) }}>
      <div className="ink" style={{ display: 'flex', alignItems: 'center', padding: '9px 14px' }}><span style={{ flex: 1, fontWeight: 500 }}>Label spec</span><button type="button" className="mono esc" onClick={onClose}>esc</button></div>
      <div className="specbody">
        <div className="specpicture">
          {asset ? <CropFrame asset={asset} crop={crop} onCrop={area => { setCrop(area); suggest(asset, area) }} /> : (
            <label className="specdrop" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); if (e.dataTransfer.files[0]) read(e.dataTransfer.files[0], 1) }}>
              <b>{status === 'reading' ? 'Reading…' : 'Drop the label artwork or spec here'}</b><span>PDF, SVG, PNG or JPEG. Click to browse.</span>
              <input type="file" hidden accept={ACCEPT} onChange={e => e.target.files?.[0] && read(e.target.files[0], 1)} />
            </label>
          )}
          {asset && (
            <div className="specnote">
              <span style={{ flex: 1 }}>Drag a frame tightly around one label</span>
              {asset.page_count > 1 && file && <span className="mono"><button type="button" aria-label="Previous page" disabled={page <= 1 || !!status} onClick={() => read(file, page - 1)}>‹</button> page {page} of {asset.page_count} <button type="button" aria-label="Next page" disabled={page >= asset.page_count || !!status} onClick={() => read(file, page + 1)}>›</button></span>}
              <label style={{ textDecoration: 'underline', cursor: 'pointer' }}>Other file<input type="file" hidden accept={ACCEPT} onChange={e => e.target.files?.[0] && read(e.target.files[0], 1)} /></label>
            </div>
          )}
        </div>
        <div className="specfacts">
          <div className="kinds">{LABEL_KINDS.map(kind => <button type="button" key={kind.name} className={facts.name === kind.name ? 'on' : ''} onClick={() => setFacts(kind)}>{kind.name.replace(' label', '')}</button>)}</div>
          {field('Name', 'name', LABEL_KINDS.map(kind => kind.name))}
          <div className="specfield"><span>Size, cm</span><div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <input className="box text" inputMode="decimal" aria-label="Label width in cm" placeholder="width" value={size.width} onChange={e => setSize({ ...size, width: e.target.value, typed: true })} />×
            <input className="box text" inputMode="decimal" aria-label="Label height in cm" placeholder="height" value={size.height} onChange={e => setSize({ ...size, height: e.target.value, typed: true })} /></div>
            {asset && asset.sizes_cm.length > 0 && !size.typed && <small>Read from the file. Please check.</small>}
            {asset && !asset.sizes_cm.length && !size.typed && <small>No size in this file. Type it in.</small>}
            {wrongShape && <small className="warn">This size and the framed area have different proportions.</small>}
          </div>
          {field('Position', 'placement', POSITIONS)}
          {field('Attached', 'attachment', ATTACHMENTS)}
          {problem && <small className="warn">{problem}</small>}
          {added.length > 0 && <small>Added: {added.join(', ')}</small>}
          <div style={{ flex: 1 }} />
          <button type="button" className="second" disabled={!asset || !!status} onClick={() => save(true)}>Add, then frame another</button>
          <button className="ink" type="submit" disabled={!asset || !!status || !facts.name.trim()} style={{ padding: 9, fontSize: 13, fontWeight: 500 }}>{status === 'saving' ? 'Adding…' : 'Add label'}</button>
        </div>
      </div>
    </form>
  )
}
