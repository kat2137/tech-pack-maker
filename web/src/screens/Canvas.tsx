import { useEffect, useMemo, useRef, useState } from 'react'
import type { CanvasSettings, Collection, Page, TechPack } from '../lib/types'
import { SHEET_H, SHEET_W } from '../lib/layout'
import { Sheet, type LabelHit } from '../components/Sheet'
import { SettingsPalette } from '../components/SettingsPalette'
import { FinishPicker } from '../components/FinishPicker'
import { AddPageMenu, type Suggestion } from '../components/AddPageMenu'
import { Gear, Half } from '../components/icons'
import { TopBar } from '../components/TopBar'

const PICKER_H = 500

export function Canvas({ pack, packs, collection, settings, setSettings, update, onHome }: {
  pack: TechPack; packs: TechPack[]; collection: Collection
  settings: CanvasSettings; setSettings: (p: Partial<CanvasSettings>) => void
  update: (fn: (p: TechPack) => TechPack) => void; onHome: () => void
}) {
  const [zoom, setZoom] = useState(1)
  const [showSettings, setShowSettings] = useState(false)
  const [pick, setPick] = useState<{ pageId: string; hit: LabelHit } | null>(null)
  const [menu, setMenu] = useState(false)
  const [current, setCurrent] = useState(0)
  const [note, setNote] = useState('')
  const refs = useRef<(HTMLDivElement | null)[]>([])
  const scroller = useRef<HTMLDivElement>(null)
  const toConfirm = pack.callouts.filter(c => c.source === 'inferred')

  useEffect(() => {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) setCurrent(Number((e.target as HTMLElement).dataset.i))
    }), { root: scroller.current, threshold: 0.5 })
    refs.current.forEach(r => r && io.observe(r))
    return () => io.disconnect()
  }, [pack.pages.length])

  useEffect(() => { if (note) { const t = setTimeout(() => setNote(''), 2600); return () => clearTimeout(t) } }, [note])

  const goTo = (i: number) => refs.current[i]?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  const suggestions = useMemo<Suggestion[]>(() => {
    const have = new Set(pack.pages.map(p => p.type))
    const counts = new Map<string, number>()
    packs.filter(p => p.collectionId === pack.collectionId && p.id !== pack.id)
      .forEach(p => p.pages.forEach(pg => { if (!have.has(pg.type)) counts.set(pg.type, (counts.get(pg.type) ?? 0) + 1) }))
    const out: Suggestion[] = [...counts].sort((a, b) => b[1] - a[1]).map(([type, uses]) => ({ type: type as Page['type'], source: collection.name, uses }))
    if (!have.has('Label specification') && !counts.has('Label specification')) out.push({ type: 'Label specification', source: `${pack.brand} brand pack`, uses: packs.filter(p => p.pages.some(g => g.type === 'Label specification')).length })
    return out
  }, [pack, packs, collection])

  const addPage = (p: Omit<Page, 'id'>) => {
    update(t => ({ ...t, pages: [...t.pages, { ...p, id: 'p' + Date.now() }] }))
    setMenu(false)
    setTimeout(() => goTo(pack.pages.length), 50)
  }

  const picked = pick && pack.callouts.find(c => c.id === pick.hit.id)

  return (
    <div className="app">
      <TopBar crumbs={[{ label: collection.name, onClick: onHome }, { label: pack.styleName }]} />
      <div className="body">
        <div className="rail">{['↖', '↗', 'T', '✎', '▭'].map((t, i) => <button key={t} className={i === 0 ? 'on' : ''} aria-label={['Select', 'Arrow', 'Text', 'Draw', 'Frame'][i]}>{t}</button>)}</div>
        <div className="stage">
          <div className="toolbar">
            <span className="chip outline mono" style={{ height: 30, gap: 12 }}>
              <button onClick={() => setZoom(z => Math.max(.5, +(z - .1).toFixed(1)))} aria-label="Zoom out">−</button>{Math.round(zoom * 100)}%<button onClick={() => setZoom(z => Math.min(2, +(z + .1).toFixed(1)))} aria-label="Zoom in">+</button>
            </span>
            <span className="muted mono" style={{ fontSize: 12.5, marginLeft: 6 }}>Page {current + 1} of {pack.pages.length}</span>
            <div style={{ flex: 1 }} />
            {note && <span className="chip outline">{note}</span>}
            {toConfirm.length > 0 && (
              <button className="chip infd" style={{ height: 30 }} onClick={() => { goTo(0); setNote('Double-click a dashed label to confirm it') }}><Half />{toConfirm.length} to confirm</button>
            )}
            <button className={`btn sec icon ${showSettings ? 'on' : ''}`} style={{ height: 32 }} onClick={() => setShowSettings(v => !v)} aria-label="Canvas settings" title="Canvas settings"><Gear /></button>
            <button className="btn sec" style={{ height: 32 }} onClick={() => setNote('Sharing arrives with the backend')}>Share</button>
            <button className="btn pri" style={{ height: 32 }} onClick={() => window.print()}>Export PDF</button>
            {showSettings && (
              <SettingsPalette s={settings} set={setSettings} collectionName={collection.name}
                onBom={f => setNote(`${f.name} received. BOM import arrives with the backend`)}
                style={{ right: 20 + 118 + 10 + 76 + 10 - 18, top: 62 }} />
            )}
          </div>
          <div className="scroller" ref={scroller} onClick={() => { setShowSettings(false) }}>
            <div className="pages">
              {pack.pages.map((pg, i) => (
                <div key={pg.id} ref={el => { refs.current[i] = el }} data-i={i} style={{ scrollMarginTop: 14 }}>
                  <div className="pagelabel" style={{ width: SHEET_W * zoom }}>
                    <span className="mono" style={{ fontSize: 12, color: 'var(--seafoam)' }}>{String(i + 1).padStart(2, '0')}</span>
                    <b style={{ fontWeight: 600 }}>{pg.type}</b>
                    {pg.subtitle && <span className="dim mono" style={{ fontSize: 12 }}>· {pg.subtitle}</span>}
                    <span style={{ flex: 1 }} />
                    {i > 0 && <button className="muted noprint" title="Remove page" onClick={() => update(t => ({ ...t, pages: t.pages.filter(p => p.id !== pg.id) }))}>✕</button>}
                  </div>
                  <div className="sheetwrap" style={{ width: SHEET_W * zoom, height: SHEET_H * zoom }}>
                    <div style={{ transform: `scale(${zoom})`, transformOrigin: '0 0', width: SHEET_W, height: SHEET_H, position: 'relative' }}>
                      <Sheet pack={pack} page={pg} settings={settings} selected={pick?.pageId === pg.id ? pick.hit.id : undefined}
                        onPick={hit => { setShowSettings(false); setPick({ pageId: pg.id, hit }) }} />
                      {pick?.pageId === pg.id && picked && (() => {
                        const above = pick.hit.y > SHEET_H / 2
                        return (
                          <FinishPicker callout={picked} pointer={above ? 'down' : 'up'}
                            style={{ left: Math.min(Math.max(pick.hit.x, 8), SHEET_W - 368), top: above ? pick.hit.y - PICKER_H - 10 : pick.hit.y + pick.hit.h + 10 }}
                            onClose={() => setPick(null)}
                            onApply={(text, fromModel) => {
                              update(t => ({
                                ...t, callouts: t.callouts.map(c => c.id !== picked.id ? c : {
                                  ...c, text, source: 'manual',
                                  // the replaced finish joins the ranked list so it can be chosen again
                                  alternatives: fromModel ? [c.text, ...c.alternatives.filter(a => a.join() !== text.join())].slice(0, 5) : [c.text, ...c.alternatives].slice(0, 5),
                                }),
                              }))
                              setPick(null)
                            }} />
                        )
                      })()}
                    </div>
                  </div>
                </div>
              ))}
              <div className="noprint" style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                {menu && <AddPageMenu suggestions={suggestions} onAdd={addPage} onClose={() => setMenu(false)} style={{ bottom: 56, left: '50%', transform: 'translateX(-50%)' }} />}
                <button className="addpage" onClick={e => { e.stopPropagation(); setMenu(v => !v) }}><span style={{ fontSize: 20, fontWeight: 400 }}>+</span> Add page</button>
                <span className="dim">or drag a page from another tech pack</span>
              </div>
            </div>
          </div>
          <div className="thumbs">
            {pack.pages.map((p, i) => <button key={p.id} className={i === current ? 'on' : ''} onClick={() => goTo(i)} title={p.type} />)}
            <button style={{ background: 'none', color: 'var(--dim)', fontSize: 16, height: 'auto' }} onClick={() => { goTo(pack.pages.length - 1); setMenu(true) }} aria-label="Add page">+</button>
          </div>
        </div>
      </div>
    </div>
  )
}
