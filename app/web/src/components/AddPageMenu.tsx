import { useState } from 'react'
import { PAGE_KINDS, pageLabel } from '../lib/pages'
import type { PageKind } from '../lib/types'

export interface Suggestion { kind: PageKind; uses: number }

export function AddPageMenu({ suggestions, source, onAdd, onClose, style }: {
  suggestions: Suggestion[]; source: string; onAdd: (kind: PageKind) => void; onClose: () => void; style: React.CSSProperties
}) {
  const [query, setQuery] = useState('')
  const match = (label: string) => label.toLowerCase().includes(query.toLowerCase())
  const suggested = suggestions.filter(s => match(pageLabel(s.kind)))
  return (
    <div className="menu" style={style} role="dialog" aria-label="Add page" onClick={e => e.stopPropagation()} onKeyDown={e => e.key === 'Escape' && onClose()}>
      <label style={{ height: 36, border: '1px solid var(--b2)', borderRadius: 8, display: 'flex', alignItems: 'center', padding: '0 12px', gap: 8, color: 'var(--dim)' }}>
        ⌕<input autoFocus value={query} onChange={e => setQuery(e.target.value)} placeholder="Search page types" style={{ background: 'none', border: 0, outline: 0, flex: 1 }} />
      </label>
      {suggested.length > 0 && <div className="label" style={{ padding: '4px 2px 0' }}>Suggested · used in {source}</div>}
      {suggested.map(s => (
        <button key={s.kind} className="sugg" onClick={() => onAdd(s.kind)}>
          <div style={{ flex: 1 }}><div style={{ fontWeight: 500 }}>{pageLabel(s.kind)}</div><div className="muted" style={{ fontSize: 12 }}>In {s.uses} {s.uses === 1 ? 'style' : 'styles'}</div></div>
          <span className="chip obs" style={{ background: 'var(--tint2)', height: 24, fontSize: 12 }}>Add</span>
        </button>
      ))}
      <div className="label" style={{ padding: '6px 2px 0' }}>Page types</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 6px' }}>
        {PAGE_KINDS.filter(p => match(p.label)).map(p => <button key={p.kind} className="ptype" onClick={() => onAdd(p.kind)}><span className="pi">{p.icon}</span>{p.label}</button>)}
      </div>
    </div>
  )
}
