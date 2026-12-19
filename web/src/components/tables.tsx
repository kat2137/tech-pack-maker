import { useState } from 'react'
import { assetUrl } from '../lib/api'
import { formatQuantity, parseCm, parseQuantity } from '../lib/shapes'
import type { Material, Measurement, TechPack } from '../lib/types'
import { Editable } from './Editable'

const HEAD = 30
const TOOLS = 34
const ROW = { least: 34, most: 96 }
const TALLEST_MEASUREMENT = 30
export const needsCheck = (row: { source: string; confirmed: boolean }) => row.source === 'inferred' && !row.confirmed

export interface TableActions {
  onMaterial: (material: Material) => void
  onMaterialImage: (material: Material, file: File) => void
  onAddMaterial: (role: Material['role']) => void
  onAssume: (role?: Material['role']) => void
  onMeasurement: (measurement: Measurement) => void
  onAddMeasurement: () => void
  onEstimate: () => void
  onDeleteRow: (kind: 'materials' | 'measurements', id: string) => void
}

function ImageCell({ material, height, onFile }: { material: Material; height: number; onFile: (file: File) => void }) {
  const [hot, setHot] = useState(false)
  return (
    <label className={`imagecell ${hot ? 'hot' : ''}`} style={{ height }} title="Click or drop an image" onDragOver={e => { e.preventDefault(); setHot(true) }} onDragLeave={() => setHot(false)}
      onDrop={e => { e.preventDefault(); setHot(false); if (e.dataTransfer.files[0]) onFile(e.dataTransfer.files[0]) }}>
      {material.swatch_asset_id ? <img src={assetUrl(material.swatch_asset_id)} alt={material.name} /> : material.color_hex ? <span style={{ background: material.color_hex }} /> : <em className="noprint">+ image</em>}
      <input type="file" hidden accept=".png,.jpg,.jpeg" onChange={e => e.target.files?.[0] && onFile(e.target.files[0])} />
    </label>
  )
}

const Remove = ({ label, onClick }: { label: string; onClick: () => void }) => <button className="rowremove noprint" onClick={onClick} aria-label={`Remove ${label}`} title="Remove">✕</button>

export function BomTable({ pack, height, actions }: { pack: TechPack; height: number; actions: TableActions }) {
  const rowHeight = Math.max(ROW.least, Math.min(ROW.most, (height - HEAD - TOOLS) / Math.max(1, pack.materials.length)))
  return (
    <>
      <table className="sheettable bom">
        <colgroup><col style={{ width: '29%' }} /><col style={{ width: '30%' }} /><col style={{ width: '24%' }} /><col /></colgroup>
        <thead><tr><th>Material</th><th>Image</th><th>Placement</th><th>Quantity</th></tr></thead>
        <tbody>{pack.materials.map(m => (
          <tr key={m.id} className={needsCheck(m) ? 'assumed' : ''} style={{ height: rowHeight }}>
            <td><Editable value={m.name} label="Material" className="plain strong" onSave={name => name.trim() && actions.onMaterial({ ...m, name })} />
              {(m.composition || m.size) && <div className="plain">{[m.composition, m.size].filter(Boolean).join(', ')}</div>}</td>
            <td className="image"><ImageCell material={m} height={rowHeight - 6} onFile={file => actions.onMaterialImage(m, file)} /></td>
            <td><Editable value={m.placement} label="Placement" className="plain" placeholder="where" onSave={placement => actions.onMaterial({ ...m, placement })} /></td>
            <td><Editable value={formatQuantity(m)} label="Quantity" className="plain" placeholder="e.g. 0.3 m" onSave={text => actions.onMaterial({ ...m, ...parseQuantity(text) })} /><Remove label={m.name} onClick={() => actions.onDeleteRow('materials', m.id)} /></td>
          </tr>
        ))}</tbody>
      </table>
      <div className="tabletools noprint"><button onClick={() => actions.onAddMaterial('trim')}>+ Add material</button><button onClick={() => actions.onAssume()}>Add usual items</button></div>
    </>
  )
}

export function MeasurementsTable({ pack, height, actions }: { pack: TechPack; height: number; actions: TableActions }) {
  const rowHeight = Math.min(TALLEST_MEASUREMENT, (height - HEAD - TOOLS) / Math.max(1, pack.measurements.length))
  const missing = pack.measurements.some(m => m.value_cm == null && m.lines.length)
  return (
    <>
      <table className="sheettable measures">
        <thead><tr><th>No.</th><th>Dimension</th><th>cm</th><th>Allowance</th></tr></thead>
        <tbody>{pack.measurements.map(m => (
          <tr key={m.id} className={needsCheck(m) ? 'assumed' : ''} style={{ height: rowHeight }}>
            <td>{m.number}</td>
            <td><Editable value={m.name} label="Dimension" className="plain" onSave={name => name.trim() && actions.onMeasurement({ ...m, name })} /></td>
            <td className="cm"><Editable value={m.value_cm == null ? '' : String(m.value_cm)} label="cm" className="plain strong" placeholder="cm" onSave={text => actions.onMeasurement({ ...m, value_cm: parseCm(text) })} /></td>
            <td><Editable value={m.tolerance_cm == null ? 'N/A' : String(m.tolerance_cm)} label="Allowance" className="plain" onSave={text => actions.onMeasurement({ ...m, tolerance_cm: parseCm(text) })} /><Remove label={m.name} onClick={() => actions.onDeleteRow('measurements', m.id)} /></td>
          </tr>
        ))}</tbody>
      </table>
      <div className="tabletools noprint"><button onClick={actions.onAddMeasurement}>+ Add row</button>{missing && <button onClick={actions.onEstimate}>Estimate missing cm</button>}</div>
    </>
  )
}

export function LabelCards({ pack, actions }: { pack: TechPack; actions: TableActions }) {
  const labels = pack.materials.filter(m => m.role === 'label')
  const composition = pack.materials.filter(m => m.composition).map(m => `${m.role === 'main' ? 'Shell' : m.name}: ${m.composition}`).join('. ')
  return (
    <div className="labelcards">
      {labels.map(m => (
        <div key={m.id} className={`labelcard ${needsCheck(m) ? 'assumedcard' : ''}`}>
          <ImageCell material={m} height={92} onFile={file => actions.onMaterialImage(m, file)} />
          <div className="labelfacts">
            <Editable value={m.name} label="Label" className="plain strong" onSave={name => name.trim() && actions.onMaterial({ ...m, name })} />
            <Fact name="Size"><Editable value={m.size} label="Size" className="plain" placeholder="e.g. 4 x 1.5 cm" onSave={size => actions.onMaterial({ ...m, size })} /></Fact>
            <Fact name="Position"><Editable value={m.placement} label="Position" className="plain" placeholder="where it is sewn" onSave={placement => actions.onMaterial({ ...m, placement })} /></Fact>
            <Fact name="Notes"><Editable value={m.notes} label="Notes" rows={3} className="plain" placeholder={/care|composition/i.test(m.name) && composition ? composition : 'text, attachment'} onSave={notes => actions.onMaterial({ ...m, notes })} /></Fact>
          </div>
          <Remove label={m.name} onClick={() => actions.onDeleteRow('materials', m.id)} />
        </div>
      ))}
      {!labels.length && <div className="noprint hintbox">No labels yet. Add the usual ones, then use the arrow tool to show where each is sewn.</div>}
      <div className="tabletools noprint"><button onClick={() => actions.onAddMaterial('label')}>+ Add label</button><button onClick={() => actions.onAssume('label')}>Add usual labels</button></div>
    </div>
  )
}

const Fact = ({ name, children }: { name: string; children: React.ReactNode }) => <div className="fact"><span>{name}</span>{children}</div>
