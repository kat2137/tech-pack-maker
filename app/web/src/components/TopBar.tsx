import type { ReactNode } from 'react'
import { Logo } from './icons'

export function TopBar({ crumbs, children }: { crumbs: { label: string; onClick?: () => void }[]; children?: ReactNode }) {
  return (
    <header className="top">
      <button className="brand" onClick={crumbs[0]?.onClick}><Logo />Tech Pack Generator</button>
      <span className="dim" style={{ fontSize: 16 }}>/</span>
      <nav className="crumb">
        {crumbs.map((c, i) => (
          <span key={i} style={{ display: 'flex', gap: 8 }}>
            {i > 0 && <span className="dim">/</span>}
            {c.onClick && i < crumbs.length - 1 ? <button onClick={c.onClick}>{c.label}</button> : <span>{c.label}</span>}
          </span>
        ))}
      </nav>
      <div style={{ flex: 1 }} />
      {children}
    </header>
  )
}
