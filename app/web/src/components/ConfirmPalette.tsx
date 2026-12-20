import type { Options, TechPack } from '../lib/types'

export function ConfirmPalette({ pack, options, exporting, style, onConfirm, onRemove, onFabricType, onExport, onClose }: {
  pack: TechPack; options: Options; exporting: boolean; style: React.CSSProperties
  onConfirm: (collection: string, id: string) => void; onRemove: (collection: string, id: string) => void; onFabricType: (id: string, type: string) => void; onExport: () => void; onClose: () => void
}) {
  return (
    <div className="palette" style={{ width: 400, ...style }} role="dialog" aria-label="Values to confirm">
      <div className="ink" style={{ display: 'flex', alignItems: 'center', padding: '9px 14px' }}><span style={{ flex: 1, fontWeight: 500 }}>Assumed, please check</span><button className="mono esc" onClick={onClose}>esc</button></div>
      <div style={{ maxHeight: 420, overflow: 'auto' }}>
        {pack.to_confirm.map(item => {
          const material = item.collection === 'materials' ? pack.materials.find(m => m.id === item.id) : undefined
          const measurement = item.collection === 'measurements' ? pack.measurements.find(m => m.id === item.id) : undefined
          return (
            <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 14px', borderBottom: '1px solid #D5D9DC' }}>
              <div style={{ flex: 1, fontSize: 13 }}>
                {item.label}{measurement?.value_cm != null && <b> {measurement.value_cm} cm</b>}
                {material && material.role !== 'main' && material.placement && <div style={{ fontSize: 12, color: '#5B646B' }}>{material.placement}</div>}
                {material?.role === 'main' && <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6, fontSize: 12, color: '#5B646B' }}>Fabric type
                  <select className="box" value={material.construction} onChange={e => onFabricType(material.id, e.target.value)} style={{ height: 28, flex: 1, padding: '0 6px' }}>{options.fabrics.map(f => <option key={f}>{f}</option>)}</select></label>}
              </div>
              {material?.role !== 'main' && !measurement && <button style={{ fontSize: 12.5, color: '#A3202F' }} onClick={() => onRemove(item.collection, item.id)}>Remove</button>}
              <button className="ink" style={{ padding: '6px 12px', fontSize: 12.5 }} onClick={() => onConfirm(item.collection, item.id)}>Confirm</button>
            </div>
          )
        })}
        {!pack.to_confirm.length && <div style={{ padding: 16, fontSize: 13 }}>Everything is confirmed.</div>}
      </div>
      {exporting && <div style={{ padding: '10px 14px', display: 'flex', justifyContent: 'flex-end' }}><button onClick={onExport} style={{ padding: '7px 14px', border: '1px solid #16191B', fontSize: 13 }}>{pack.to_confirm.length ? 'Export without checking' : 'Export PDF'}</button></div>}
    </div>
  )
}
