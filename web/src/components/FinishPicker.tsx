import { useEffect, useState } from 'react'
import type { Callout } from '../lib/types'

/** Double-click a label to open. Alternatives are shown by rank only; confidence never reaches the UI. */
export function FinishPicker({ callout, style, pointer, onApply, onClose }: {
  callout: Callout; style: React.CSSProperties; pointer: 'up' | 'down'
  onApply: (text: string[], fromModel: boolean) => void; onClose: () => void
}) {
  const [sel, setSel] = useState(0)
  const [own, setOwn] = useState('')
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if ((e.target as HTMLElement).tagName === 'TEXTAREA') return
      if (e.key === 'ArrowDown') setSel(v => Math.min(callout.alternatives.length - 1, v + 1))
      if (e.key === 'ArrowUp') setSel(v => Math.max(0, v - 1))
      if (e.key === 'Enter') onApply(callout.alternatives[sel], true)
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [callout, sel, onApply, onClose])

  const apply = () => {
    const t = own.trim()
    if (t) {
      // Wrap the user's text to the sheet's line length.
      const lines: string[] = []
      for (const word of t.split(/\s+/)) {
        const last = lines[lines.length - 1]
        if (last && (last + ' ' + word).length <= 25) lines[lines.length - 1] = last + ' ' + word
        else lines.push(word)
      }
      onApply(lines.slice(0, 3), false)
    } else onApply(callout.alternatives[sel], true)
  }
  const arrowStyle: React.CSSProperties = pointer === 'down'
    ? { bottom: -7, borderRight: '1px solid #16191B', borderBottom: '1px solid #16191B' }
    : { top: -7, borderLeft: '1px solid #16191B', borderTop: '1px solid #16191B' }
  return (
    <div className="palette" style={{ width: 360, ...style }} role="dialog" aria-label="Choose a finish" onDoubleClick={e => e.stopPropagation()}>
      <div style={{ position: 'absolute', left: 60, width: 12, height: 12, background: '#F3F5F6', transform: 'rotate(45deg)', ...arrowStyle }} />
      <div className="ink" style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '12px 14px' }}>
        <span style={{ color: '#7DDCC4', fontWeight: 700 }}>✓</span>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 500, fontSize: 13.5 }}>{callout.text[0]}</div>
          {callout.text.length > 1 && <div style={{ fontSize: 12, marginTop: 1, color: '#A9B2B8' }}>{callout.text.slice(1).join(', ')}</div>}
        </div>
        <button className="mono" onClick={onClose} style={{ fontSize: 10.5, color: '#A9B2B8', border: '1px solid #4A5258', padding: '1px 5px' }}>esc</button>
      </div>
      <div className="mono" style={{ padding: '12px 14px 4px', fontSize: 10.5, letterSpacing: '.1em', color: '#5B646B' }}>OTHER FINISHES · RANKED</div>
      <div style={{ padding: '0 4px' }}>
        {callout.alternatives.map((a, i) => (
          <button key={i} className={`alt ${i === sel ? 'on' : ''}`} onMouseEnter={() => setSel(i)} onClick={() => onApply(a, true)}>
            <span className="rank">{i + 1}</span>
            <div style={{ flex: 1 }}><div style={{ fontWeight: 500, fontSize: 13.5 }}>{a[0]}</div>{a.length > 1 && <div style={{ fontSize: 12, marginTop: 1, color: '#5B646B' }}>{a.slice(1).join(', ')}</div>}</div>
          </button>
        ))}
      </div>
      <div style={{ borderTop: '1px solid #D5D9DC', marginTop: 8, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div className="mono" style={{ fontSize: 10.5, letterSpacing: '.1em', color: '#5B646B' }}>WRITE YOUR OWN</div>
        <textarea value={own} onChange={e => setOwn(e.target.value)} placeholder="Describe the finish" rows={2}
          style={{ border: '1px solid #16191B', background: '#fff', padding: '9px 12px', fontSize: 13.5, resize: 'none', outline: 'none', color: '#16191B' }} />
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <button onClick={onClose} style={{ padding: '7px 14px', border: '1px solid #C9CFD3', fontSize: 13 }}>Cancel</button>
          <button className="ink" onClick={apply} style={{ padding: '7px 16px', fontSize: 13, fontWeight: 500 }}>Apply</button>
        </div>
      </div>
    </div>
  )
}
