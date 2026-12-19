import { useState } from 'react'
import type { Page, PageType } from '../lib/types'
import { PAGE_TYPES } from '../data/mock'

export interface Suggestion { type: PageType; source: string; uses: number }

export function AddPageMenu({ suggestions, onAdd, onClose, style }: {
  suggestions: Suggestion[]; onAdd: (p: Omit<Page, 'id'>) => void; onClose: () => void; style: React.CSSProperties
}) {
  const [q, setQ] = useState('')
  const match = (t: string) => t.toLowerCase().includes(q.toLowerCase())
  return (
    <div className="menu" style={style} role="dialog" aria-label="Add page" onMouseLeave={() => !q && onClose()}>
      <label style={{ height: 36, border: '1px solid var(--b2)', borderRadius: 8, display: 'flex', alignItems: 'center', padding: '0 12px', gap: 8, color: 'var(--dim)' }}>
        ⌕<input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="Search page types" style={{ background: 'none', border: 0, outline: 0, flex: 1 }} />
      </label>
      {suggestions.filter(s => match(s.type)).length > 0 && <>
        <div className="label" style={{ padding: '4px 2px 0' }}>Suggested · already in this collection</div>
        {suggestions.filter(s => match(s.type)).map(s => (
          <button key={s.type + s.source} className="sugg" onClick={() => onAdd({ type: s.type, subtitle: s.source, reusedFrom: s.source })}>
            <div style={{ width: 46, height: 34, background: '#fff', borderRadius: 4, flex: 'none' }} />
            <div style={{ flex: 1 }}><div style={{ fontWeight: 500 }}>{s.type}</div><div className="muted" style={{ fontSize: 12 }}>{s.source} · used in {s.uses} styles</div></div>
            <span className="chip obs" style={{ background: 'var(--tint2)', height: 24, fontSize: 12 }}>Reuse</span>
          </button>
        ))}
      </>}
      <div className="label" style={{ padding: '6px 2px 0' }}>Page types</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 6px' }}>
        {PAGE_TYPES.filter(p => match(p.type)).map(p => (
          <button key={p.type} className="ptype" onClick={() => onAdd({ type: p.type })}><span className="pi">{p.icon}</span>{p.type}</button>
        ))}
      </div>
      <div style={{ height: 1, background: 'var(--b1)' }} />
      <button className="ptype" onClick={() => onAdd({ type: 'Blank page' })}><span className="pi">□</span>Blank page</button>
    </div>
  )
}
