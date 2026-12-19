import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AddPageMenu, type Suggestion } from '../components/AddPageMenu'
import { ConfirmPalette } from '../components/ConfirmPalette'
import { FabricPalette, isFabric, NO_FABRIC } from '../components/FabricPalette'
import { FinishPicker, type Draft } from '../components/FinishPicker'
import { ArrowIcon, FabricIcon, Gear, Half, LensIcon, LibraryIcon, PenIcon, PointerIcon, RulerIcon } from '../components/icons'
import { DrawingForm, LibraryPalette, type Stamp } from '../components/LibraryPalette'
import { LabelSpec, type NewLabel } from '../components/Labels'
import { SettingsPalette } from '../components/SettingsPalette'
import { detailsFitBesideBom, Sheet, type Pen, type SheetActions, type Tool } from '../components/Sheet'
import { DrawPalette, LabelPicker, MeasurePalette } from '../components/ToolPalettes'
import { TopBar } from '../components/TopBar'
import { api, type RowKind } from '../lib/api'
import { SHEET_H, SHEET_W, type Rect } from '../lib/layout'
import { WHOLE } from '../lib/crop'
import { focusValue, labelFocus } from '../lib/labels'
import { pageLabel } from '../lib/pages'
import { loadSettings, saveSettings } from '../lib/settings'
import { DEFAULT_SETTINGS, type CanvasSettings, type Collection, type Detail, type DrawingName, type Material, type Options, type Page, type PageKind, type StyleCard, type Target, type TechPack, type View } from '../lib/types'

const MOST_FILLS = 100
const TOOLS: { tool: Tool; label: string; icon: React.ReactNode }[] = [
  { tool: 'select', label: 'Select and move arrows', icon: <PointerIcon /> },
  { tool: 'arrow', label: 'Add an arrow', icon: <ArrowIcon /> },
  { tool: 'closeup', label: 'Close-up of a detail', icon: <LensIcon /> },
  { tool: 'library', label: 'Detail library', icon: <LibraryIcon /> },
  { tool: 'draw', label: 'Draw on top', icon: <PenIcon /> },
  { tool: 'measure', label: 'Measure', icon: <RulerIcon /> },
  { tool: 'fabric', label: 'Fabric', icon: <FabricIcon /> },
]

const HOME: Partial<Record<Tool, PageKind>> = { arrow: 'construction', closeup: 'construction', measure: 'measurements', fabric: 'flats' }
const HINTS: Partial<Record<Tool, string>> = { arrow: 'Click a detail on the drawing', closeup: 'Press on a detail and drag a circle around it', measure: 'Click the start and the end, then double-click. Add points between for curves', draw: 'Click point by point, double-click to finish' }
const WITH_PANEL: Tool[] = ['fabric', 'draw', 'library']
const ARROW_PAGES: PageKind[] = ['construction', 'internal_bom', 'details', 'labels']

interface Measuring { page: string; view: View; points: { x: number; y: number }[]; at: [number, number] }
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
  const [pen, setPen] = useState<Pen>({ kind: 'line', curved: false })
  const [lastDrawn, setLastDrawn] = useState<string | null>(null)
  const [measuring, setMeasuring] = useState<Measuring | null>(null)
  const [stamp, setStamp] = useState<Stamp | null>(null)
  const [saving, setSaving] = useState<Detail | 'new' | null>(null)
  const [labelSpec, setLabelSpec] = useState<string | null>(null)
  const [libraryVersion, setLibraryVersion] = useState(0)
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
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(null); setMenu(false); setExtraArrow(null); setMeasuring(null); setPicking(null); setStamp(null); setSaving(null); setLabelSpec(null); setTool('select') } }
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
    setTool(next); setExtraArrow(null); setPicking(null); setMeasuring(null); setStamp(null); setSaving(null)
    const here = pack.pages[current]?.kind
    const home = HOME[next]
    const useful = next === 'arrow' ? ARROW_PAGES.includes(here) : here === home
    if (home && !useful) goTo(Math.max(0, pack.pages.findIndex(p => p.kind === home)))
    if (next === 'fabric') setFabric(pack.materials.find(isFabric)?.id ?? NO_FABRIC)
  }
  const changeSettings = (patch: Partial<CanvasSettings>) => {
    const next = { ...settings, ...patch }
    setSettings(next)
    saveSettings(pack, next)
  }

  const fillArea = (target: Target) => run(async () => {
    const figure = pack.figures.find(f => f.view === target.view)!
    const fills = [...figure.fills, { x: target.x, y: target.y, material_id: fabric === NO_FABRIC ? null : fabric }].slice(-MOST_FILLS)
    await api.placeFigure(pack.id, target.view, { ...keep(target.view), fills })
  })
  const keep = (view: View) => {
    const { asset_id, crop, fills, strokes, outline_only } = pack.figures.find(f => f.view === view)!
    return { asset_id, crop, fills, strokes, outline_only }
  }
  const changeStrokes = (key: string, change: (strokes: TechPack['figures'][number]['strokes']) => TechPack['figures'][number]['strokes']) => run(() => {
    const detail = pack.details.find(d => d.id === key)
    if (detail) return api.saveRow(pack.id, 'details', { ...detail, strokes: change(detail.strokes) })
    const figure = keep(key as View)
    return api.placeFigure(pack.id, key as View, { ...figure, strokes: change(figure.strokes) })
  })
  const addCloseUp: SheetActions['onCloseUp'] = place => run(async () => {
    await api.addRow(pack.id, 'details', place)
    setTool('select')
    await showDetails()
  })
  const showDetails = async () => {
    const bom = pack.pages.findIndex(p => p.kind === 'internal_bom')
    if (detailsFitBesideBom(pack, pack.details.length + 1) && bom >= 0) { setTimeout(() => goTo(bom), 120); return }
    const own = pack.pages.findIndex(p => p.kind === 'details')
    if (own < 0) {
      const after = pack.pages.slice(bom + 1)
      await Promise.all(after.map((page, i) => api.saveRow(pack.id, 'pages', { ...page, position: bom + 3 + i })))
      await api.addRow(pack.id, 'pages', { kind: 'details', title: pageLabel('details'), position: bom + 2 })
    }
    setTimeout(() => goTo(own < 0 ? bom + 1 : own), 120)
  }
  const pickDrawing = (drawingId: string) => run(async () => {
    await api.useDrawing(pack.id, drawingId)
    setNote('Added. Check it under "to confirm"')
    await showDetails()
  })
  const pickShape = (next: Stamp | null) => {
    if (next && !stamp) goTo(Math.max(0, pack.pages.findIndex(p => p.kind === 'construction')))
    setStamp(next)
  }
  const placeShape = (page: Page, target: Target) => {
    const drawable = !target.detail_id && (page.kind === 'construction' || (page.kind === 'internal_bom' && target.view.startsWith('inner')))
    if (!drawable) { setNote('Place hidden parts on page 2 or on an inside view'); return }
    const { drawing, size, mirrored } = stamp!
    setStamp(null); setTool('draw'); setLastDrawn(target.view)
    run(() => api.useDrawing(pack.id, drawing.id, { view: target.view, x: target.x, y: target.y, size, mirrored }))
    setNote('Drag its points to fit your flat')
  }
  const saveDrawing = (name: DrawingName, file: File | null) => {
    const detail = saving
    setSaving(null)
    run(async () => {
      if (detail === 'new') {
        const asset = await api.upload(file!, { clean: true })
        const drawing = await api.addDrawing({ ...name, round: false, asset_id: asset.id, garment_type: pack.garment_type, source_ref: pack.name })
        await api.useDrawing(pack.id, drawing.id)
        await showDetails()
      } else if (detail) {
        await api.saveDetail(pack.id, detail.id, name)
        setNote('Saved to the library')
      }
      setLibraryVersion(v => v + 1)
    })
  }
  const saveMeasure = ({ id, ...fields }: { id?: string; name: string; value_cm: number | null; tolerance_cm: number | null }) => {
    const line = { view: measuring!.view, points: measuring!.points }
    setMeasuring(null)
    run(() => {
      const existing = id && pack.measurements.find(m => m.id === id)
      return existing ? api.saveRow(pack.id, 'measurements', { ...existing, ...fields, lines: [...existing.lines, line] }) : api.addRow(pack.id, 'measurements', { ...fields, lines: [line] })
    })
  }
  const placeLabel = (materialId: string) => {
    const { calloutId, target } = picking!
    setPicking(null)
    const existing = pack.callouts.find(c => c.material_id === materialId)
    const elsewhere = (t: Target) => t.view !== target!.view || t.detail_id !== target!.detail_id
    run(() => calloutId ? api.saveRow(pack.id, 'callouts', { ...row(pack.callouts, calloutId), material_id: materialId })
      : existing ? api.saveRow(pack.id, 'callouts', { ...existing, targets: [...existing.targets.filter(elsewhere), target!] })
        : api.addRow(pack.id, 'callouts', { material_id: materialId, targets: [target!] }))
  }
  const showLabels = async (page: Page, labels: { id: string; role: string }[]) => {
    const focus = labelFocus(page.focus, pack)
    if (!focus) return
    if (!page.focus) await api.saveRow(pack.id, 'pages', { ...page, focus: focusValue(page.focus, pack)! })
    for (const label of labels.filter(l => l.role === 'label')) await api.placeLabel(pack.id, label.id, focus)
  }
  const addLabel = async ({ asset, crop, ...facts }: NewLabel) => {
    const artwork = crop === WHOLE ? asset : await api.cropAsset(asset.id, crop)
    const label = await api.addRow(pack.id, 'materials', { ...facts, role: 'label', swatch_asset_id: artwork.id })
    await showLabels(pack.pages.find(p => p.id === labelSpec)!, [{ id: label.id, role: 'label' }])
    await reload()
  }
  const isInside = (page: Page, target: Target) => page.kind === 'internal_bom' && !target.detail_id
  const actionsFor = (page: Page): SheetActions => ({
    onStroke: (key, points) => { setLastDrawn(key); changeStrokes(key, strokes => [...strokes, { ...pen, points }]) },
    onRemoveStroke: (key, index) => changeStrokes(key, strokes => strokes.filter((_, i) => i !== index)),
    onChangeStroke: (key, index, points) => changeStrokes(key, strokes => strokes.map((s, i) => (i === index ? { ...s, points } : s))),
    onSaveDetail: setSaving,
    onCloseUp: addCloseUp,
    onDetail: detail => run(() => api.saveRow(pack.id, 'details', detail)),
    onRemoveDetail: id => window.confirm('Delete this close-up and its arrows?') && run(() => api.deleteRow(pack.id, 'details', id)),
    onMeasure: (view, points, at) => setMeasuring({ page: page.id, view, points, at }),
    onRemoveLine: (measurement, index) => run(() => api.saveRow(pack.id, 'measurements', { ...measurement, lines: measurement.lines.filter((_, i) => i !== index) })),
    onOutline: view => run(async () => {
      const source = pack.figures.find(f => f.view === view.replace('inner_', ''))!
      await api.placeFigure(pack.id, view, { asset_id: source.asset_id, crop: source.crop, outline_only: true })
    }),
    onMaterial: material => run(() => api.saveRow(pack.id, 'materials', material)),
    onMaterialImage: (material, file) => run(async () => { const asset = await api.upload(file); await api.saveRow(pack.id, 'materials', { ...material, swatch_asset_id: asset.id }) }),
    onAddMaterial: role => run(async () => { const added = await api.addRow(pack.id, 'materials', { role, name: role === 'label' ? 'New label' : 'New material' }); if (page.kind === 'labels') await showLabels(page, [added]) }),
    onLabelSpec: () => { setPicking(null); setLabelSpec(page.id) },
    onShowLabel: label => run(async () => showLabels(page, [label])),
    onFocus: (shown, focus) => run(async () => { await api.saveRow(pack.id, 'pages', { ...shown, focus }); await showLabels({ ...shown, focus }, pack.materials) }),
    onAssume: role => run(async () => { const added = await api.assumeMaterials(pack.id, role); if (page.kind === 'labels') await showLabels(page, added); setNote(added.length ? `Added ${added.length}. Check them under "to confirm"` : 'Nothing new to add for this garment type') }),
    onMeasurement: measurement => run(() => api.saveRow(pack.id, 'measurements', measurement)),
    onAddMeasurement: () => run(() => api.addRow(pack.id, 'measurements', { name: 'New measurement' })),
    onDeleteRow: (kind, id) => run(() => api.deleteRow(pack.id, kind, id)),
    onPick: ({ id, box }) => { setOpen(null); setPicking({ page: page.id, box, calloutId: id, target: null }) },
    onPoint: (target, [x, y]) => {
      if (tool === 'library') { if (stamp) placeShape(page, target); return }
      if (tool === 'fabric') {
        if (page.kind === 'flats') fillArea(target)
        else setNote('Fabric areas are set on page 1')
        return
      }
      if (tool !== 'arrow') return
      if (!ARROW_PAGES.includes(page.kind)) { setNote("Arrows don't go on this page"); return }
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
      : api.addRow(pack.id, 'callouts', { ...draft, targets: [target!], internal: isInside(page, target!) }))
  }
  const saveFabric = (material: Material) => run(() => api.saveRow(pack.id, 'materials', material))
  const confirm = (kind: string, id: string) => run(() => {
    const rows = pack[kind as 'materials' | 'callouts' | 'measurements' | 'details'] as { id: string }[]
    return api.saveRow(pack.id, kind as Exclude<RowKind, 'pages'>, { ...row(rows, id), confirmed: true } as never)
  })
  const print = () => { setOpen(null); setPicking(null); setTimeout(() => window.print(), 50) }
  const addPage = (kind: PageKind) => {
    setMenu(false)
    run(() => api.addRow(pack.id, 'pages', { kind, title: pageLabel(kind) })).then(() => setTimeout(() => goTo(pack.pages.length), 80))
  }
  const openOutlines = pack.figures.filter(f => !f.outline_closed)
  const panel = WITH_PANEL.includes(tool) || !!saving
  const hint = extraArrow ? 'Click where the extra arrow should point' : HINTS[tool]
  const canUndo = !!lastDrawn && !![...pack.figures.filter(f => f.view === lastDrawn), ...pack.details.filter(d => d.id === lastDrawn)][0]?.strokes.length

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
              <ConfirmPalette pack={pack} options={library.options} exporting={open === 'export'} style={{ right: 20, top: 62 }} onClose={() => setOpen(null)} onExport={print} onConfirm={confirm} onRemove={(kind, id) => run(() => api.deleteRow(pack.id, kind as RowKind, id))}
                onFabricType={(id, construction) => run(() => api.saveRow(pack.id, 'materials', { ...row(pack.materials, id), construction }))} />
            )}
          </div>
          {tool === 'library' && !saving && (
            <LibraryPalette styleId={pack.id} parts={library.options.parts} version={libraryVersion} stamp={stamp} style={{ left: 16, top: 68 }} onUse={d => pickDrawing(d.id)} onStamp={pickShape} onAdd={() => setSaving('new')} onClose={() => setTool('select')}
              onDelete={d => window.confirm(`Delete "${d.title}" from the library? Tech packs that use it keep their copy.`) && run(async () => { await api.deleteDrawing(d.id); setLibraryVersion(v => v + 1) })} />
          )}
          {saving && <DrawingForm key={saving === 'new' ? 'new' : saving.id} title={saving === 'new' ? 'Add my own drawing' : 'Save to the library'} needsFile={saving === 'new'} parts={library.options.parts} style={{ left: 16, top: 68 }} onSave={saveDrawing} onClose={() => setSaving(null)}
            start={saving === 'new' ? undefined : { title: saving.title, shows: saving.asset_id ? 'opened' : 'closeup', element: pack.callouts.find(c => c.targets.some(t => t.detail_id === saving.id))?.element }} />}
          {labelSpec && <LabelSpec style={{ left: '50%', top: 76, transform: 'translateX(-50%)' }} onAdd={addLabel} onClose={() => setLabelSpec(null)} />}
          {tool === 'draw' && <DrawPalette pen={pen} canUndo={canUndo} style={{ left: 16, top: 68 }} onPen={setPen} onClose={() => setTool('select')} onUndo={() => lastDrawn && changeStrokes(lastDrawn, strokes => strokes.slice(0, -1))} />}
          {tool === 'fabric' && (
            <FabricPalette materials={pack.materials} active={fabric} hasFills={pack.figures.some(f => f.fills.length)} style={{ left: 16, top: 68 }}
              onActive={setFabric} onClose={() => setTool('select')} onSave={saveFabric}
              onSwatch={(material, file) => run(async () => { const asset = await api.upload(file); await api.saveRow(pack.id, 'materials', { ...material, swatch_asset_id: asset.id }) })}
              onAdd={() => run(async () => { const added = await api.addRow(pack.id, 'materials', { role: 'contrast', name: 'Contrast fabric', color_hex: '#8a8f94' }); setFabric(added.id) })}
              onReset={() => run(() => Promise.all(pack.figures.map(f => api.placeFigure(pack.id, f.view, { ...keep(f.view), fills: [] }))))} />
          )}
          <div className="scroller" ref={scroller} onClick={() => { setOpen(null); setMenu(false) }}>
            <div className={`pages ${panel ? 'aside' : ''}`}>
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
                        <Sheet pack={pack} page={page} settings={settings} tool={tool} pen={pen} zoom={zoom} selected={pick?.calloutId ?? undefined} actions={actionsFor(page)} />
                        {measuring?.page === page.id && <MeasurePalette rows={pack.measurements} style={{ left: Math.min(Math.max(measuring.at[0] + 16, 8), SHEET_W - 300), top: Math.min(measuring.at[1], SHEET_H - 200) }} onSave={saveMeasure} onClose={() => setMeasuring(null)} />}
                        {pick && page.kind === 'labels' && (
                          <LabelPicker labels={pack.materials.filter(m => m.role === 'label')} current={callout?.material_id ?? null} style={{ left: Math.min(pick.box.x + 14, SHEET_W - 290), top: Math.min(pick.box.y + pick.box.h + 10, SHEET_H - 260) }}
                            onPick={placeLabel} onAdjust={label => run(() => api.saveRow(pack.id, 'materials', label))} onClose={closePicker} onDelete={callout && (() => { setPicking(null); run(() => api.deleteRow(pack.id, 'callouts', callout.id)) })}
                            onNew={() => { const { target } = pick; setPicking(null); run(async () => { const label = await api.addRow(pack.id, 'materials', { role: 'label', name: 'New label' }); if (target) await api.addRow(pack.id, 'callouts', { material_id: label.id, targets: [target] }) }) }} />
                        )}
                        {pick && page.kind !== 'labels' && (pick.target || callout) && (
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
          <div className={`thumbs ${panel ? 'away' : ''}`}>
            {pack.pages.map((p, i) => <button key={p.id} className={i === current ? 'on' : ''} onClick={() => goTo(i)} title={p.title} aria-label={p.title} />)}
            <button className="plus" onClick={() => { goTo(pack.pages.length - 1); setMenu(true) }} aria-label="Add page">+</button>
          </div>
        </div>
      </div>
    </div>
  )
}
