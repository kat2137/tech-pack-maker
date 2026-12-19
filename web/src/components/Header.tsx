import { SHEET_W } from '../lib/layout'
import { Editable } from './Editable'
import type { CanvasSettings, StyleFields, TechPack } from '../lib/types'

type Key = Exclude<keyof StyleFields, 'collection_id'>
interface Cell { label: string; key?: Key; value: string; share: number }

export const headerHeight = (settings: CanvasSettings) => (settings.showDescription ? 134 : 100)

export function Header({ pack, settings, onSave }: { pack: TechPack; settings: CanvasSettings; onSave: (key: Key, value: string) => void }) {
  const field = (label: string, key: Key, share: number): Cell => ({ label, key, share, value: pack[key] ?? '' })
  const rows: Cell[][] = [
    [field('Brand', 'brand', 1), field('Style no.', 'style_no', 1), field('Style name', 'name', 1.6), field('Season', 'season', 0.8), ...(settings.showFactory ? [field('Factory', 'factory', 1.6)] : [])],
    [{ label: 'Main fabric', value: pack.main_fabric, share: 1.6 }, field('Colorways', 'colorway', 1.2), field('Sample size', 'sample_size', 0.8), ...(settings.showSizeRange ? [field('Size range', 'size_range', 0.8)] : []), ...(settings.showDesigner ? [field('Technical designer', 'technical_designer', 1.6)] : [])],
  ]
  return (
    <div className="sheethead" style={{ width: SHEET_W - 24 }}>
      <div className="sheetlogo" style={{ fontSize: Math.min(17, 190 / Math.max(6, pack.brand.length)) }}>{pack.brand || 'BRAND'}</div>
      <div>
        {rows.map((row, i) => (
          <div key={i} className="headrow" style={{ gridTemplateColumns: row.map(cell => `${cell.share}fr`).join(' ') }}>
            {row.map(cell => <div key={cell.label} className="cell"><div className="celllabel">{cell.label}</div><Editable value={cell.value} label={cell.label} className={cell.value.length > 22 ? 'long' : ''} onSave={cell.key && (value => onSave(cell.key!, value))} /></div>)}
          </div>
        ))}
      </div>
      {settings.showDescription && <div className="cell description"><div className="celllabel">Description</div><Editable value={pack.description ?? ''} label="Description" rows={2} className="long" placeholder="Double-click to describe the style" onSave={value => onSave('description', value)} /></div>}
    </div>
  )
}
