import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { words } from '../lib/pages'
import type { Knowledge } from '../lib/types'

const SHOWN = 5

export interface Draft { text: string; element: string | null }

export function FinishPicker({ styleId, parts, current, isNew, assumed, pointer, style, onApply, onConfirm, onDelete, onAddArrow, onClose }: {
  styleId: string; parts: string[]; current: Draft; isNew: boolean; assumed: boolean; pointer: 'up' | 'down'; style: React.CSSProperties
  onApply: (draft: Draft) => void; onConfirm: () => void; onDelete: () => void; onAddArrow: () => void; onClose: () => void
}) {
  const [element, setElement] = useState(current.element ?? '')
  const [own, setOwn] = useState('')
  const [found, setFound] = useState<Knowledge[] | null>(null)

  useEffect(() => {
    let live = true
    setFound(null)
    if (element) api.suggestions(styleId, element).then(list => live && setFound(list), () => live && setFound([]))
    return () => { live = false }
  }, [styleId, element])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const options = (found ?? []).filter(k => k.text !== current.text).slice(0, SHOWN)
  const apply = (text: string) => text.trim() && onApply({ text: text.trim(), element: element || null })
  const tail: React.CSSProperties = pointer === 'down'
    ? { bottom: -7, borderRight: '1px solid #16191B', borderBottom: '1px solid #16191B' }
    : { top: -7, borderLeft: '1px solid #16191B', borderTop: '1px solid #16191B' }

  return (
    <div className="palette" style={{ width: 360, ...style }} role="dialog" aria-label="Choose a description" onClick={e => e.stopPropagation()} onDoubleClick={e => e.stopPropagation()}>
      <div style={{ position: 'absolute', left: 60, width: 12, height: 12, background: pointer === 'up' ? '#16191B' : '#F3F5F6', transform: 'rotate(45deg)', ...tail }} />
      <div className="ink" style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '10px 14px' }}>
        <div style={{ flex: 1, fontWeight: 500, fontSize: 13.5 }}>{isNew ? 'New description' : current.text}</div>
        {assumed && <button className="confirm" onClick={onConfirm}>✓ Confirm</button>}
        <button className="mono esc" onClick={onClose}>esc</button>
      </div>
      <label style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px 4px' }}>
        <span className="ph" style={{ margin: 0 }}>PART</span>
        <select className="box" value={element} onChange={e => setElement(e.target.value)} style={{ flex: 1, height: 32, padding: '0 8px', fontSize: 13 }}>
          <option value="">Choose the part…</option>{parts.map(part => <option key={part} value={part}>{words(part)}</option>)}
        </select>
      </label>
      {element && <div className="ph" style={{ padding: '10px 14px 4px', margin: 0 }}>{found === null ? 'LOOKING…' : options.length ? 'SUGGESTED · RANKED' : 'NOTHING SAVED FOR THIS PART YET'}</div>}
      <div style={{ padding: '0 4px' }}>
        {options.map((k, i) => <button key={k.id} className="alt" onClick={() => apply(k.text)}><span className="rank">{i + 1}</span><span style={{ flex: 1, fontSize: 13 }}>{k.text}</span></button>)}
      </div>
      <div style={{ borderTop: '1px solid #D5D9DC', marginTop: 8, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div className="ph" style={{ margin: 0 }}>WRITE YOUR OWN</div>
        <textarea value={own} onChange={e => setOwn(e.target.value)} placeholder={isNew ? 'Describe the finish' : current.text} rows={2} maxLength={2000} className="own"
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); apply(own) } }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {!isNew && <button onClick={onDelete} style={{ fontSize: 13, color: '#A3202F' }}>Delete</button>}
          {!isNew && <button onClick={onAddArrow} style={{ fontSize: 13 }}>+ Arrow</button>}
          <span style={{ flex: 1 }} />
          <button onClick={onClose} style={{ padding: '7px 14px', border: '1px solid #C9CFD3', fontSize: 13 }}>Cancel</button>
          <button className="ink" onClick={() => apply(own)} disabled={!own.trim()} style={{ padding: '7px 16px', fontSize: 13, fontWeight: 500 }}>Apply</button>
        </div>
      </div>
    </div>
  )
}
