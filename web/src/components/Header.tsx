import { useState } from 'react'
import { SHEET_W } from '../lib/layout'
import type { CanvasSettings, StyleFields, TechPack } from '../lib/types'

type Key = Exclude<keyof StyleFields, 'collection_id'>
interface Cell { label: string; key?: Key; value: string; share: number }

export const headerHeight = (settings: CanvasSettings) => (settings.showDescription ? 134 : 100)

function Value({ cell, rows = 1, onSave }: { cell: Cell; rows?: number; onSave: (key: Key, value: string) => void }) {
  const [editing, setEditing] = useState(false)
  const finish = (value: string) => {
    setEditing(false)
    if (cell.key && value !== cell.value) onSave(cell.key, value)
  }
  if (editing && cell.key) {
    const shared = { autoFocus: true, defaultValue: cell.value, className: 'cellinput', 'aria-label': cell.label }
    return rows > 1
      ? <textarea {...shared} rows={rows} maxLength={2000} onBlur={e => finish(e.target.value)} onKeyDown={e => e.key === 'Escape' && setEditing(false)} />
      : <input {...shared} maxLength={200} onBlur={e => finish(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') setEditing(false) }} />
  }
  return <div className={`cellvalue ${cell.value.length > 22 || rows > 1 ? 'long' : ''}`} title={cell.key && 'Double-click to edit'} onDoubleClick={() => setEditing(true)}>{cell.value || ' '}</div>
}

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
            {row.map(cell => <div key={cell.label} className="cell"><div className="celllabel">{cell.label}</div><Value cell={cell} onSave={onSave} /></div>)}
          </div>
        ))}
      </div>
      {settings.showDescription && <div className="cell description"><div className="celllabel">Description</div><Value cell={field('Description', 'description', 1)} rows={2} onSave={onSave} /></div>}
    </div>
  )
}
