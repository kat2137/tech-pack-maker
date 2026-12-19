import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AddPageMenu, type Suggestion } from '../components/AddPageMenu'
import { ConfirmPalette } from '../components/ConfirmPalette'
import { FabricPalette, isFabric, NO_FABRIC } from '../components/FabricPalette'
import { FinishPicker, type Draft } from '../components/FinishPicker'
import { ArrowIcon, FabricIcon, Gear, Half, PointerIcon } from '../components/icons'
import { SettingsPalette } from '../components/SettingsPalette'
import { Sheet, type SheetActions, type Tool } from '../components/Sheet'
import { TopBar } from '../components/TopBar'
import { api, type RowKind } from '../lib/api'
import { SHEET_H, SHEET_W, type Rect } from '../lib/layout'
import { pageLabel } from '../lib/pages'
import { loadSettings, saveSettings } from '../lib/settings'
import { DEFAULT_SETTINGS, type CanvasSettings, type Collection, type Material, type Options, type Page, type PageKind, type StyleCard, type Target, type TechPack } from '../lib/types'

const MOST_FILLS = 100
const TOOLS: { tool: Tool; label: string; icon: React.ReactNode }[] = [
  { tool: 'select', label: 'Select and move arrows', icon: <PointerIcon /> },
  { tool: 'arrow', label: 'Add an arrow', icon: <ArrowIcon /> },
  { tool: 'fabric', label: 'Fabric', icon: <FabricIcon /> },
]

interface Picking { page: string; box: Rect; calloutId: string | null; target: Target | null }

export function Canvas({ styleId, library, onHome }: {
  styleId: string; library: { styles: StyleCard[]; collections: Collection[]; options: Options }; onHome: () => void
}) {
  const [pack, setPack] = useState<TechPack | null>(null)
  const [settings, setSettings] = useState<CanvasSettings>(DEFAULT_SETTINGS)
  const [tool, setTool] = useState<Tool>('select')
  const [zoom, setZoom] = useState(1)
  const [open, setOpen] = useState<'settings' | 'confirm' | 'export' | null>(null)
  const [picking, setPicking] = useState<Picking | null>(null)
  const [extraArrow, setExtraArrow] = useState<string | null>(null)
  const [fabric, setFabric] = useState('')
  const [menu, setMenu] = useState(false)
  const [current, setCurrent] = useState(0)
  const [note, setNote] = useState('')
  const pages = useRef<(HTMLDivElement | null)[]>([])
  const scroller = useRef<HTMLDivElement>(null)

  const reload = useCallback(() => api.style(styleId).then(setPack), [styleId])
  const run = useCallback(async (work: () => Promise<unknown>) => {
    try { await work(); await reload() } catch (problem) { setNote((problem as Error).message); await reload().catch(() => undefined) }
  }, [reload])

  useEffect(() => {
    api.style(styleId).then(loaded => { setPack(loaded); setSettings(loadSettings(loaded)) }, problem => setNote((problem as Error).message))
  }, [styleId])
  useEffect(() => {
    if (!note) return
    const timer = setTimeout(() => setNote(''), 5000)
    return () => clearTimeout(timer)
  }, [note])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(null); setMenu(false); setExtraArrow(null); setTool('select') } }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  const pageCount = pack?.pages.length ?? 0
  useEffect(() => {
    const observer = new IntersectionObserver(entries => entries.forEach(e => e.isIntersecting && setCurrent(Number((e.target as HTMLElement).dataset.i))), { root: scroller.current, threshold: 0.5 })
    pages.current.forEach(page => page && observer.observe(page))
    return () => observer.disconnect()
  }, [pageCount])

  const closePicker = useCallback(() => setPicking(null), [])
  const collection = library.collections.find(c => c.id === pack?.collection_id)
  const suggestions = useMemo<Suggestion[]>(() => {
    if (!pack) return []
    const have = new Set(pack.pages.map(p => p.kind))
    const others = library.styles.filter(s => s.id !== pack.id && (collection ? s.collection_id === collection.id : s.brand && s.brand === pack.brand))
    const kinds = others.flatMap(s => [...new Set(s.page_kinds)]).filter(kind => !have.has(kind))
    return [...new Set(kinds)].map(kind => ({ kind, uses: kinds.filter(k => k === kind).length })).sort((a, b) => b.uses - a.uses)
  }, [pack, library.styles, collection])

  if (!pack) return <div className="app"><TopBar crumbs={[{ label: 'Tech packs', onClick: onHome }, { label: note || 'Loading…' }]} /></div>

  const goTo = (i: number) => pages.current[i]?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  const row = <T extends { id: string }>(rows: T[], id: string) => rows.find(r => r.id === id)!
  const pickTool = (next: Tool) => {
    setTool(next); setExtraArrow(null); setPicking(null)
    if (next === 'arrow') goTo(Math.max(0, pack.pages.findIndex(p => p.kind === 'construction')))
    if (next === 'fabric') { goTo(Math.max(0, pack.pages.findIndex(p => p.kind === 'flats'))); setFabric(pack.materials.find(isFabric)?.id ?? NO_FABRIC) }
  }
  const changeSettings = (patch: Partial<CanvasSettings>) => {
    const next = { ...settings, ...patch }
    setSettings(next)
    saveSettings(pack, next)
  }

  const fillArea = (target: Target) => run(async () => {
    const figure = pack.figures.find(f => f.view === target.view)!
    const fills = [...figure.fills, { x: target.x, y: target.y, material_id: fabric === NO_FABRIC ? null : fabric }].slice(-MOST_FILLS)
    await api.placeFigure(pack.id, target.view, { asset_id: figure.asset_id, crop: figure.crop, fills })
  })
  const actionsFor = (page: Page): SheetActions => ({
    onPick: ({ id, box }) => { setOpen(null); setPicking({ page: page.id, box, calloutId: id, target: null }) },
    onPoint: (target, [x, y]) => {
      if (tool === 'fabric') {
        if (page.kind === 'flats') fillArea(target)
        else setNote('Fabric areas are set on page 1')
        return
      }
      if (page.kind !== 'construction' && page.kind !== 'internal_bom') { setNote('Arrows go on Construction details and the internal view'); return }
      if (extraArrow) {
        const callout = row(pack.callouts, extraArrow)
        run(() => api.saveRow(pack.id, 'callouts', { ...callout, targets: [...callout.targets, target] }))
        setExtraArrow(null); setTool('select')
        return
      }
      setPicking({ page: page.id, box: { x, y, w: 0, h: 0 }, calloutId: null, target })
    },
    onMoveTip: (id, index, target) => {
      const callout = row(pack.callouts, id)
      run(() => api.saveRow(pack.id, 'callouts', { ...callout, targets: callout.targets.map((t, i) => (i === index ? target : t)) }))
    },
    onMissingView: (view, file) => run(async () => {
      const asset = await api.upload(file)
      await api.placeFigure(pack.id, view, { asset_id: asset.id, crop: asset.figures[0] ?? null })
    }),
    onHeader: (key, value) => run(() => api.saveStyle(pack.id, { ...pack, [key]: value })),
  })
  const applyDraft = (page: Page, draft: Draft) => {
    const { calloutId, target } = picking!
    setPicking(null)
    run(() => calloutId
      ? api.saveRow(pack.id, 'callouts', { ...row(pack.callouts, calloutId), ...draft })
      : api.addRow(pack.id, 'callouts', { ...draft, targets: [target!], internal: page.kind === 'internal_bom' }))
  }
  const saveFabric = (material: Material) => run(() => api.saveRow(pack.id, 'materials', material))
  const confirm = (kind: string, id: string) => run(() => {
    const rows = pack[kind as 'materials' | 'callouts' | 'measurements'] as { id: string }[]
    return api.saveRow(pack.id, kind as Exclude<RowKind, 'pages'>, { ...row(rows, id), confirmed: true } as never)
  })
  const print = () => { setOpen(null); setPicking(null); setTimeout(() => window.print(), 50) }
  const addPage = (kind: PageKind) => {
    setMenu(false)
    run(() => api.addRow(pack.id, 'pages', { kind, title: pageLabel(kind) })).then(() => setTimeout(() => goTo(pack.pages.length), 80))
  }
  const openOutlines = pack.figures.filter(f => !f.outline_closed)
  const hint = extraArrow ? 'Click where the extra arrow should point' : tool === 'arrow' ? 'Click a detail on the drawing' : ''

  return (
    <div className="app">
      <TopBar crumbs={[{ label: collection?.name ?? 'Tech packs', onClick: onHome }, { label: pack.name }]} />
      <div className="body">
        <div className="rail">{TOOLS.map(t => <button key={t.tool} className={tool === t.tool ? 'on' : ''} onClick={() => pickTool(t.tool)} aria-label={t.label} title={t.label}>{t.icon}</button>)}</div>
        <div className="stage">
          <div className="toolbar">
            <span className="chip outline mono" style={{ height: 30, gap: 12 }}>
              <button onClick={() => setZoom(z => Math.max(0.5, +(z - 0.1).toFixed(1)))} aria-label="Zoom out">−</button>{Math.round(zoom * 100)}%<button onClick={() => setZoom(z => Math.min(2, +(z + 0.1).toFixed(1)))} aria-label="Zoom in">+</button>
            </span>
            <span className="muted mono" style={{ fontSize: 12.5, marginLeft: 6 }}>Page {current + 1} of {pack.pages.length}</span>
            <div style={{ flex: 1 }} />
            {(note || hint) && <span className="chip outline">{note || hint}</span>}
            {!note && openOutlines.length > 0 && <span className="chip outline" title="The fill needs an outline without gaps">Open outline: {openOutlines.map(f => f.view.replace('_', ' ')).join(', ')} can't be filled</span>}
            {pack.to_confirm.length > 0 && <button className="chip infd" style={{ height: 30 }} onClick={() => setOpen(v => (v === 'confirm' ? null : 'confirm'))}><Half />{pack.to_confirm.length} to confirm</button>}
            <button className={`btn sec icon ${open === 'settings' ? 'on' : ''}`} style={{ height: 32 }} onClick={() => setOpen(v => (v === 'settings' ? null : 'settings'))} aria-label="Canvas settings" title="Canvas settings"><Gear /></button>
            <button className="btn pri" style={{ height: 32 }} onClick={() => (pack.to_confirm.length ? setOpen('export') : print())}>Export PDF</button>
            {open === 'settings' && <SettingsPalette s={settings} set={changeSettings} collectionName={collection?.name ?? 'No collection'} style={{ right: 130, top: 62 }} />}
            {(open === 'confirm' || open === 'export') && (
              <ConfirmPalette pack={pack} options={library.options} exporting={open === 'export'} style={{ right: 20, top: 62 }} onClose={() => setOpen(null)} onExport={print} onConfirm={confirm}
                onFabricType={(id, construction) => run(() => api.saveRow(pack.id, 'materials', { ...row(pack.materials, id), construction }))} />
            )}
          </div>
          {tool === 'fabric' && (
            <FabricPalette materials={pack.materials} active={fabric} hasFills={pack.figures.some(f => f.fills.length)} style={{ left: 16, top: 68 }}
              onActive={setFabric} onClose={() => setTool('select')} onSave={saveFabric}
              onSwatch={(material, file) => run(async () => { const asset = await api.upload(file); await api.saveRow(pack.id, 'materials', { ...material, swatch_asset_id: asset.id }) })}
              onAdd={() => run(async () => { const added = await api.addRow(pack.id, 'materials', { role: 'contrast', name: 'Contrast fabric', color_hex: '#8a8f94' }); setFabric(added.id) })}
              onReset={() => run(() => Promise.all(pack.figures.map(f => api.placeFigure(pack.id, f.view, { asset_id: f.asset_id, crop: f.crop, fills: [] }))))} />
          )}
          <div className="scroller" ref={scroller} onClick={() => { setOpen(null); setMenu(false) }}>
            <div className={`pages ${tool === 'fabric' ? 'aside' : ''}`}>
              {pack.pages.map((page, i) => {
                const pick = picking?.page === page.id ? picking : null
                const callout = pick?.calloutId ? pack.callouts.find(c => c.id === pick.calloutId) : undefined
                const above = !!pick && pick.box.y > SHEET_H / 2
                return (
                  <div key={page.id} ref={el => { pages.current[i] = el }} data-i={i} style={{ scrollMarginTop: 14 }}>
                    <div className="pagelabel" style={{ width: SHEET_W * zoom }}>
                      <span className="mono" style={{ fontSize: 12, color: 'var(--seafoam)' }}>{String(i + 1).padStart(2, '0')}</span>
                      <b style={{ fontWeight: 600 }}>{page.title || pageLabel(page.kind)}</b><span style={{ flex: 1 }} />
                      {i > 0 && <button className="muted" title="Remove page" aria-label="Remove page" onClick={() => run(() => api.deleteRow(pack.id, 'pages', page.id))}>✕</button>}
                    </div>
                    <div className="sheetwrap" style={{ width: SHEET_W * zoom, height: SHEET_H * zoom }}>
                      <div className="scaled" style={{ transform: `scale(${zoom})` }}>
                        <Sheet pack={pack} page={page} settings={settings} tool={tool} zoom={zoom} selected={pick?.calloutId ?? undefined} actions={actionsFor(page)} />
                        {pick && (pick.target || callout) && (
                          <FinishPicker key={pick.calloutId ?? 'new'} styleId={pack.id} parts={library.options.parts} isNew={!callout} pointer={above ? 'down' : 'up'}
                            current={{ text: callout?.text ?? '', element: callout?.element ?? null }} assumed={callout?.source === 'inferred' && !callout.confirmed}
                            style={{ left: Math.min(Math.max(pick.box.x - 40, 8), SHEET_W - 368), ...(above ? { bottom: SHEET_H - pick.box.y + 12 } : { top: pick.box.y + pick.box.h + 14 }) }}
                            onClose={closePicker} onApply={draft => applyDraft(page, draft)}
                            onConfirm={() => { setPicking(null); confirm('callouts', callout!.id) }}
                            onDelete={() => { setPicking(null); run(() => api.deleteRow(pack.id, 'callouts', callout!.id)) }}
                            onAddArrow={() => { setPicking(null); setExtraArrow(callout!.id); setTool('arrow') }} />
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
              <div className="noprint" style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                {menu && <AddPageMenu suggestions={suggestions} source={collection?.name ?? pack.brand} onAdd={addPage} onClose={() => setMenu(false)} style={{ bottom: 56, left: '50%', transform: 'translateX(-50%)' }} />}
                <button className="addpage" onClick={e => { e.stopPropagation(); setMenu(v => !v) }}><span style={{ fontSize: 20, fontWeight: 400 }}>+</span> Add page</button>
              </div>
            </div>
          </div>
          <div className="thumbs">
            {pack.pages.map((p, i) => <button key={p.id} className={i === current ? 'on' : ''} onClick={() => goTo(i)} title={p.title} aria-label={p.title} />)}
            <button className="plus" onClick={() => { goTo(pack.pages.length - 1); setMenu(true) }} aria-label="Add page">+</button>
          </div>
        </div>
      </div>
    </div>
  )
}
