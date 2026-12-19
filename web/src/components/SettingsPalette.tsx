import { useRef } from 'react'
import type { CanvasSettings } from '../lib/types'
import { DEFAULT_SETTINGS } from '../lib/types'
import { arrowGeometry } from '../lib/layout'

const SWATCHES = ['#D7263D', '#16191B', '#129C8C', '#2563EB', '#6B2A1F']
const WEIGHTS = [0.5, 0.75, 1, 1.5]
const FONTS = ['JetBrains Mono', 'Geist Sans', 'Helvetica', 'Arial']

function SampleArrow({ color, pt }: { color: string; pt: number }) {
  const g = arrowGeometry([2, 6], [116, 6], pt * 1.2)
  return (
    <svg width="120" height="12" aria-hidden>
      <line x1={2} y1={6} x2={g.shaftEnd[0]} y2={g.shaftEnd[1]} stroke={color} strokeWidth={pt * 1.2} />
      <path d={g.head} fill={color} />
    </svg>
  )
}

export function SettingsPalette({ s, set, onBom, collectionName, style }: {
  s: CanvasSettings; set: (p: Partial<CanvasSettings>) => void; onBom: (f: File) => void; collectionName: string; style: React.CSSProperties
}) {
  const colorInput = useRef<HTMLInputElement>(null)
  const bomInput = useRef<HTMLInputElement>(null)
  const chk = (label: string, key: 'showFactory' | 'showColorways' | 'showSizeRange') => (
    <button className={`chk ${s[key] ? 'on' : ''}`} onClick={() => set({ [key]: !s[key] })}><span>{s[key] ? '✓' : ''}</span>{label}</button>
  )
  return (
    <div className="palette" style={{ width: 800, ...style }} role="dialog" aria-label="Canvas settings">
      <div style={{ position: 'absolute', right: 11, top: -7, width: 12, height: 12, background: '#F3F5F6', borderLeft: '1px solid #16191B', borderTop: '1px solid #16191B', transform: 'rotate(45deg)' }} />
      <div style={{ display: 'grid', gridTemplateColumns: '236px 200px 200px 1fr' }}>
        <section style={{ padding: '16px 18px', borderRight: '1px solid #D5D9DC' }}>
          <div className="ph">→ ARROW</div>
          <div style={{ display: 'flex', gap: 9, marginBottom: 14 }}>
            {SWATCHES.map(c => <button key={c} className={`sq ${s.arrowColor === c ? 'on' : ''}`} style={{ background: c }} onClick={() => set({ arrowColor: c })} aria-label={c} />)}
            <button className={`sq ${SWATCHES.includes(s.arrowColor) ? '' : 'on'}`} onClick={() => colorInput.current?.click()}
              style={{ border: '1px dashed #8A9399', background: SWATCHES.includes(s.arrowColor) ? 'transparent' : s.arrowColor, color: '#5B646B' }} aria-label="Custom colour">+</button>
            <input ref={colorInput} type="color" value={s.arrowColor} onChange={e => set({ arrowColor: e.target.value.toUpperCase() })} style={{ width: 0, height: 0, opacity: 0 }} />
          </div>
          {WEIGHTS.map(w => (
            <button key={w} className={`wrow ${s.arrowWidth === w ? 'on' : ''}`} onClick={() => set({ arrowWidth: w })}>
              <SampleArrow color={s.arrowColor} pt={w} /><span className="mono" style={{ fontSize: 11, color: s.arrowWidth === w ? '#16191B' : '#8A9399' }}>{w} pt</span>
            </button>
          ))}
        </section>
        <section style={{ padding: '16px 18px', borderRight: '1px solid #D5D9DC' }}>
          <div className="ph"><b style={{ letterSpacing: 0 }}>T</b> TEXT</div>
          <select className="box mono" value={s.font} onChange={e => set({ font: e.target.value })} style={{ height: 34, width: '100%', padding: '0 8px', fontSize: 12.5 }}>
            {FONTS.map(f => <option key={f}>{f}</option>)}
          </select>
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <button className={s.upper ? 'box' : 'ink'} style={{ width: 44, height: 40, fontSize: 16, fontWeight: 500, border: '1px solid #16191B' }} onClick={() => set({ upper: false })} aria-label="Sentence case">Aa</button>
            <button className={s.upper ? 'ink' : 'box'} style={{ width: 44, height: 40, fontSize: 16, fontWeight: 500, border: '1px solid #16191B' }} onClick={() => set({ upper: true })} aria-label="Uppercase">AA</button>
            <div className="mono" style={{ flex: 1, height: 40, border: '1px solid #C9CFD3', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 8px', fontSize: 12, whiteSpace: 'nowrap' }}>
              <button onClick={() => set({ textSize: Math.max(8, s.textSize - 0.5) })}>−</button>{(s.textSize / 1.1667).toFixed(0)}pt<button onClick={() => set({ textSize: Math.min(14, s.textSize + 0.5) })}>+</button>
            </div>
          </div>
          <div className="mono" style={{ fontSize: 10.5, color: '#8A9399', marginTop: 10 }}>{s.upper ? 'UPPERCASE' : 'Sentence case'}</div>
        </section>
        <section style={{ padding: '16px 18px', borderRight: '1px solid #D5D9DC' }}>
          <div className="ph">▭ HEADER</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <div style={{ flex: 1, height: 38, background: '#fff', border: '1px solid #C9CFD3', display: 'grid', placeItems: 'center', fontWeight: 700, letterSpacing: '.26em', fontSize: 12.5 }}>HALDEN</div>
            <button style={{ width: 26, height: 38, border: '1px solid #C9CFD3' }} aria-label="Replace logo">↻</button>
          </div>
          {chk('Factory', 'showFactory')}{chk('Colorways', 'showColorways')}{chk('Size range', 'showSizeRange')}
        </section>
        <section style={{ padding: '16px 18px' }}>
          <div className="ph">↑ BOM</div>
          <button onClick={() => bomInput.current?.click()} style={{ height: 122, width: '100%', border: '1.5px dashed #8A9399', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, background: '#fff' }}>
            <svg width="22" height="24" aria-hidden><path d="M11 18 V4 M5 10 L11 4 L17 10" stroke="#16191B" strokeWidth="1.8" fill="none" /><line x1="3" y1="22" x2="19" y2="22" stroke="#16191B" strokeWidth="1.8" /></svg>
            <span className="mono" style={{ fontSize: 11, color: '#5B646B' }}>xlsx · csv</span>
          </button>
          <input ref={bomInput} type="file" accept=".xlsx,.csv" hidden onChange={e => e.target.files?.[0] && onBom(e.target.files[0])} />
        </section>
      </div>
      <div style={{ borderTop: '1px solid #D5D9DC', display: 'flex', alignItems: 'center', gap: 12, padding: '9px 18px', fontSize: 12.5 }}>
        <span className="mono" style={{ fontSize: 10.5, letterSpacing: '.1em', color: '#5B646B' }}>APPLY TO</span>
        <div style={{ display: 'flex', border: '1px solid #16191B' }}>
          <button className={s.scope === 'pack' ? 'ink' : ''} style={{ padding: '4px 12px' }} onClick={() => set({ scope: 'pack' })}>This pack</button>
          <button className={s.scope === 'collection' ? 'ink' : ''} style={{ padding: '4px 12px' }} onClick={() => set({ scope: 'collection' })}>{collectionName}</button>
        </div>
        <span style={{ flex: 1 }} />
        <button style={{ color: '#5B646B' }} onClick={() => set({ ...DEFAULT_SETTINGS })}>Reset</button>
      </div>
    </div>
  )
}
