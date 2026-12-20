import { useEffect, useRef, useState } from 'react'
import { assetUrl } from '../lib/api'
import type { Material } from '../lib/types'

const SAVE_DELAY = 350
export const NO_FABRIC = 'none'

const NAMES: Partial<Record<Material['role'], string>> = { main: 'Main', contrast: 'Contrast', lining: 'Lining' }
export const isFabric = (material: Material) => material.role in NAMES

export function FabricPalette({ materials, active, hasFills, onActive, onSave, onSwatch, onAdd, onReset, onClose, style }: {
  materials: Material[]; active: string; hasFills: boolean; style: React.CSSProperties
  onActive: (id: string) => void; onSave: (material: Material) => void; onSwatch: (material: Material, file: File) => void
  onAdd: () => void; onReset: () => void; onClose: () => void
}) {
  const fabrics = materials.filter(isFabric)
  const chosen = fabrics.find(m => m.id === active)
  return (
    <div className="palette" style={{ width: 300, ...style }} role="dialog" aria-label="Fabric">
      <div className="ink" style={{ display: 'flex', alignItems: 'center', padding: '9px 14px' }}><span style={{ flex: 1, fontWeight: 500 }}>Fabric</span><button className="mono esc" onClick={onClose}>esc</button></div>
      <div style={{ padding: 8 }}>
        {fabrics.map(m => (
          <button key={m.id} className={`alt ${m.id === active ? 'on' : ''}`} onClick={() => onActive(m.id)}>
            <Chip material={m} /><span style={{ flex: 1, fontSize: 13 }}>{m.name}</span><span className="mono" style={{ fontSize: 10.5, color: '#5B646B' }}>{NAMES[m.role]}</span>
          </button>
        ))}
        <button className={`alt ${active === NO_FABRIC ? 'on' : ''}`} onClick={() => onActive(NO_FABRIC)}><span className="fabricchip none" /><span style={{ fontSize: 13 }}>No fabric</span></button>
        <button className="alt" onClick={onAdd}><span className="fabricchip add">+</span><span style={{ fontSize: 13 }}>Add contrast fabric</span></button>
      </div>
      {chosen && <FabricForm key={chosen.id} material={chosen} onSave={onSave} onSwatch={onSwatch} />}
      <div style={{ borderTop: '1px solid #D5D9DC', padding: '10px 14px', fontSize: 12, color: '#5B646B', lineHeight: 1.45 }}>
        The main fabric fills the garment by itself. To change one area, pick a fabric and click the area on page 1.
        {hasFills && <button onClick={onReset} style={{ display: 'block', marginTop: 6, color: '#16191B', textDecoration: 'underline' }}>Clear area colours</button>}
      </div>
    </div>
  )
}

function Chip({ material }: { material: Material }) {
  return material.swatch_asset_id
    ? <img className="fabricchip" src={assetUrl(material.swatch_asset_id)} alt="" />
    : <span className={`fabricchip ${material.color_hex ? '' : 'none'}`} style={{ background: material.color_hex ?? undefined }} />
}

function FabricForm({ material, onSave, onSwatch }: { material: Material; onSave: (m: Material) => void; onSwatch: (m: Material, file: File) => void }) {
  const [draft, setDraft] = useState(material)
  const [hot, setHot] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => setDraft(material), [material])
  useEffect(() => () => clearTimeout(timer.current), [])
  const change = (patch: Partial<Material>) => {
    const next = { ...draft, ...patch }
    setDraft(next)
    clearTimeout(timer.current)
    if (next.name.trim()) timer.current = setTimeout(() => onSave(next), SAVE_DELAY)
  }
  return (
    <div style={{ borderTop: '1px solid #D5D9DC', padding: '12px 14px', display: 'grid', gap: 10 }}>
      <input className="box" value={draft.name} maxLength={200} aria-label="Fabric name" onChange={e => change({ name: e.target.value })} style={{ height: 32, padding: '0 10px', fontSize: 13 }} />
      <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13 }}>
        <input type="color" value={draft.color_hex ?? '#ffffff'} aria-label="Colour" onChange={e => change({ color_hex: e.target.value, swatch_asset_id: null })} style={{ width: 34, height: 28, border: '1px solid #16191B', padding: 2, background: '#fff' }} />
        <span className="mono" style={{ fontSize: 12 }}>{draft.color_hex ?? 'Pick a colour'}</span>
      </label>
      <label className={`swatchdrop ${hot ? 'hot' : ''}`} onDragOver={e => { e.preventDefault(); setHot(true) }} onDragLeave={() => setHot(false)}
        onDrop={e => { e.preventDefault(); setHot(false); if (e.dataTransfer.files[0]) onSwatch(draft, e.dataTransfer.files[0]) }}>
        {draft.swatch_asset_id ? 'Replace the fabric photo' : 'Drop a fabric photo'}
        <input type="file" hidden accept=".png,.jpg,.jpeg" onChange={e => e.target.files?.[0] && onSwatch(draft, e.target.files[0])} />
      </label>
      {draft.swatch_asset_id && (
        <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12.5 }}>Pattern size
          <input type="range" min={0.05} max={1} step={0.05} value={draft.swatch_scale} onChange={e => change({ swatch_scale: Number(e.target.value) })} style={{ flex: 1, accentColor: '#16191B' }} />
        </label>
      )}
    </div>
  )
}
