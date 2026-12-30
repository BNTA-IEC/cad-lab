import { useCallback, useEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import {
  TriangleDashed, ArrowDown, ArrowUp, BookOpen, Check, Circle, CircleDot, Compass,
  Download, Eraser, Eye, EyeOff, FilePlus2, Grid2X2, HelpCircle, Keyboard, Layers,
  Lock, Maximize2, MousePointer2, MoveUpRight, Paintbrush, Palette, Pencil,
  Plus, Redo2, Ruler, Shapes, Sparkles, Trash2, Undo2, Unlock, Upload, X, ZoomIn, ZoomOut,
  Copy, Hand, Square, Spline, Waypoints, Magnet, RotateCw,
} from 'lucide-react'
import DrawingCanvas from './components/DrawingCanvas'
import { type Brush, type Grade, type Layer, type Point, type Project, type Shape, type TextureKind, type Tool } from './types'
import { angleDeg, dist, interiorAngle, rotatePoints, scalePoints, uid } from './lib/geometry'
import { exportCSV, exportDXF, exportProject, exportSCAD, exportSVG } from './lib/exporters'
import { applyCommand } from './lib/commands'
import { fromMm, toMm } from './lib/units'
import { validateProject } from './lib/validation'
import './App.css'

const defaultLayers: Layer[] = [
  { id: 'cut', name: 'Cut paths', color: '#d9533f', visible: true, locked: false },
  { id: 'engrave', name: 'Engrave', color: '#318095', visible: true, locked: false },
  { id: 'creative', name: 'Creative', color: '#758d47', visible: true, locked: false },
]
const starterShapes: Shape[] = [
  { id: 'tag-outline', kind: 'path', layerId: 'cut', color: '#d9533f', width: 1, hardness: 100, opacity: 1, brush: 'pen', closed: true, points: [{x:280,y:170},{x:294,y:146},{x:326,y:136},{x:474,y:136},{x:506,y:146},{x:520,y:170},{x:520,y:334},{x:506,y:354},{x:474,y:364},{x:326,y:364},{x:294,y:354},{x:280,y:334}] },
  { id: 'tag-hole', kind: 'circle', layerId: 'cut', color: '#d9533f', width: 1, hardness: 100, opacity: 1, brush: 'pen', points: [{x:326,y:188},{x:326,y:202}] },
  { id: 'tag-hill', kind: 'path', layerId: 'engrave', color: '#318095', width: 2, hardness: 90, opacity: 1, brush: 'pencil', points: [{x:338,y:308},{x:378,y:254},{x:409,y:282},{x:438,y:236},{x:480,y:308}] },
  { id: 'tag-sun', kind: 'circle', layerId: 'engrave', color: '#318095', width: 2, hardness: 90, opacity: 1, brush: 'pencil', points: [{x:370,y:210},{x:370,y:222}] },
]
const starterProject: Project = { name: 'My first keyring', grade: 'Middle', layers: defaultLayers, activeLayer: 'cut', shapes: starterShapes }
const blankProject = (): Project => ({ name: 'Untitled making', grade: 'Middle', layers: structuredClone(defaultLayers), activeLayer: 'cut', shapes: [] })
const projectStorageKey = 'cad-lab-project-v1'
function loadProject(): Project {
  // The first CAD Lab autosave copies the previous drawing without overwriting the legacy backup.
  for (const key of [projectStorageKey, 'linelab-project-v1']) {
    try {
      const saved = localStorage.getItem(key)
      if (!saved) continue
      const parsed = JSON.parse(saved)
      if (Array.isArray(parsed.shapes) && Array.isArray(parsed.layers)) return parsed
    } catch { /* Try the next available copy. */ }
  }
  return structuredClone(starterProject)
}
const tools: { id: Tool; label: string; short: string; icon: typeof Ruler; key: string }[] = [
  { id: 'select', label: 'Select & edit', short: 'Edit', icon: MousePointer2, key: 'V' },
  { id: 'line', label: 'Ruler line', short: 'Line', icon: Ruler, key: 'L' },
  { id: 'draw', label: 'Freehand curve', short: 'Draw', icon: Pencil, key: 'P' },
  { id: 'rect', label: 'Rectangle', short: 'Box', icon: Square, key: 'R' },
  { id: 'circle', label: 'Compass circle', short: 'Circle', icon: Circle, key: 'C' },
  { id: 'ellipse', label: 'Ellipse', short: 'Ellipse', icon: CircleDot, key: 'O' },
  { id: 'bezier', label: 'Cubic Bézier', short: 'Bézier', icon: Spline, key: 'B' },
  { id: 'polyline', label: 'Polyline', short: 'Polyline', icon: Waypoints, key: 'N' },
  { id: 'pan', label: 'Pan canvas', short: 'Pan', icon: Hand, key: 'H' },
  { id: 'angle', label: 'Measure angle', short: 'Angle', icon: TriangleDashed, key: 'A' },
  { id: 'texture', label: 'Vector texture', short: 'Texture', icon: Grid2X2, key: 'T' },
  { id: 'eraser', label: 'Object eraser', short: 'Erase', icon: Eraser, key: 'E' },
]
const brushNames: { id: Brush; label: string }[] = [
  { id: 'pencil', label: 'Pencil' }, { id: 'pen', label: 'Pen' }, { id: 'marker', label: 'Marker' }, { id: 'crayon', label: 'Crayon' }, { id: 'watercolor', label: 'Watercolour' },
]
const colorChoices = ['#172226', '#d9533f', '#318095', '#e5a63d', '#758d47', '#ba9eff']

export default function App() {
  const [project, setProject] = useState<Project>(loadProject)
  const [past, setPast] = useState<Project[]>([]); const [future, setFuture] = useState<Project[]>([])
  const [tool, setTool] = useState<Tool>('select'); const [selectedId, setSelectedId] = useState<string | null>(null)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [pan, setPan] = useState<Point>({x:0,y:0}); const [snapObjects, setSnapObjects] = useState(true)
  const clipboard = useRef<Shape[]>([])
  const [color, setColor] = useState('#d9533f'); const [width, setWidth] = useState(1)
  const [hardness, setHardness] = useState(100); const [opacity, setOpacity] = useState(1)
  const [brush, setBrush] = useState<Brush>('pen'); const [texture, setTexture] = useState<TextureKind>('diagonal')
  const [fill, setFill] = useState('#e5a63d'); const [useFill, setUseFill] = useState(false); const [closePath, setClosePath] = useState(false)
  const [snapGrid, setSnapGrid] = useState(true); const [snapAngles, setSnapAngles] = useState(true); const [zoom, setZoom] = useState(1)
  const [cursor, setCursor] = useState<Point | null>(null); const [hint, setHint] = useState('Select an object to move it or drag its handles.')
  const [panel, setPanel] = useState<'style' | 'layers'>('style'); const [mobilePanel, setMobilePanel] = useState(false)
  const [exportOpen, setExportOpen] = useState(false); const [helpOpen, setHelpOpen] = useState(false); const [includeCreative, setIncludeCreative] = useState(false)
  const [toast, setToast] = useState(''); const [saved, setSaved] = useState(true); const fileRef = useRef<HTMLInputElement>(null)
  const selected = project.shapes.find(s => s.id === selectedId) || null; const activeTool = tools.find(t => t.id === tool)!
  const pushHistory = useCallback(() => { setPast(items => [...items.slice(-59), structuredClone(project)]); setFuture([]) }, [project])
  const changeProject = useCallback((recipe: (current: Project) => Project) => { pushHistory(); setProject(current => recipe(current)) }, [pushHistory])
  useEffect(() => { setSaved(false); const timer = setTimeout(() => { localStorage.setItem(projectStorageKey, JSON.stringify(project)); setSaved(true) }, 350); return () => clearTimeout(timer) }, [project])
  useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(''), 2600); return () => clearTimeout(timer) }, [toast])
  const undo = useCallback(() => { if (!past.length) return; setFuture(items => [structuredClone(project), ...items]); setProject(past[past.length - 1]); setPast(items => items.slice(0, -1)); setSelectedId(null) }, [past, project])
  const redo = useCallback(() => { if (!future.length) return; setPast(items => [...items, structuredClone(project)]); setProject(future[0]); setFuture(items => items.slice(1)); setSelectedId(null) }, [future, project])
  const selectObject = useCallback((id:string|null,additive=false) => { setSelectedIds(current=>{const next=!id?[]:additive?[...new Set([...current,id])]:[id];setSelectedId(next[next.length-1]||null);return next}) },[])
  const deleteSelected = useCallback(() => { if (!selectedIds.length) return; changeProject(p => applyCommand(p,{type:'DeleteObjects',ids:selectedIds})); setSelectedId(null);setSelectedIds([]) }, [selectedIds, changeProject])
  const copySelected = useCallback(() => { clipboard.current=structuredClone(project.shapes.filter(s=>selectedIds.includes(s.id)));if(clipboard.current.length)setToast(`${clipboard.current.length} object(s) copied.`) },[project.shapes,selectedIds])
  const pasteSelected = useCallback(() => { if(!clipboard.current.length)return;const copies=clipboard.current.map(s=>({...s,id:uid(),points:s.points.map(p=>({x:p.x+20,y:p.y+20}))}));changeProject(p=>({...p,shapes:[...p.shapes,...copies]}));setSelectedIds(copies.map(s=>s.id));setSelectedId(copies[copies.length-1].id) },[changeProject])
  const transformSelection = (operation:'rotate'|'scaleUp'|'scaleDown') => { const points=Object.fromEntries(project.shapes.filter(s=>selectedIds.includes(s.id)).map(s=>[s.id,operation==='rotate'?rotatePoints(s.points,15):scalePoints(s.points,operation==='scaleUp'?1.1:.9)]));changeProject(p=>applyCommand(p,{type:'ReplacePoints',ids:selectedIds,points})) }
  const groupSelection = (group:boolean) => changeProject(p=>applyCommand(p,{type:'UpdateObjects',ids:selectedIds,patch:{groupId:group?uid():undefined}}))
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName; if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); return }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') { e.preventDefault(); copySelected(); return }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') { e.preventDefault(); pasteSelected(); return }
      if (e.key === 'Escape') { setExportOpen(false); setHelpOpen(false); setMobilePanel(false); setSelectedId(null) }
      if (e.key === 'Delete' || e.key === 'Backspace') deleteSelected()
      const match = tools.find(t => t.key.toLowerCase() === e.key.toLowerCase()); if (match && !e.ctrlKey && !e.metaKey) setTool(match.id)
    }
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey)
  }, [undo, redo, deleteSelected, copySelected, pasteSelected])
  useEffect(() => { if (selected) { setColor(selected.color); setWidth(selected.width); setHardness(selected.hardness); setOpacity(selected.opacity); setBrush(selected.brush); setUseFill(!!selected.fill); if (selected.fill) setFill(selected.fill); if (selected.texture) setTexture(selected.texture) } }, [selectedId]) // follow selection
  const commitShape = (shape: Shape) => { changeProject(p => applyCommand(p,{type:'CreateObject',object:shape})); selectObject(shape.id); setHint('Added. Choose Edit to adjust it, or keep drawing.') }
  const transformShapes = (ids:string[],points:Record<string,Point[]>) => setProject(p=>applyCommand(p,{type:'ReplacePoints',ids,points}))
  const deleteShape = (id: string) => changeProject(p => applyCommand(p,{type:'DeleteObjects',ids:[id]}))
  const updateSelected = (patch: Partial<Shape>) => { if (!selectedIds.length) return; changeProject(p => applyCommand(p,{type:'UpdateObjects',ids:selectedIds,patch})) }
  const applyColor = (next: string) => { setColor(next); updateSelected({ color: next }) }; const applyWidth = (next: number) => { setWidth(next); updateSelected({ width: next }) }
  const changeGrade = (grade: Grade) => { setProject(p => ({ ...p, grade })); setToast(grade === 'Primary' ? 'Primary mode: the essentials, nothing extra.' : grade === 'Middle' ? 'Middle mode: drawing plus layers.' : 'High mode: all creative controls unlocked.') }
  const newProject = () => { if (project.shapes.length && !window.confirm('Start a new drawing? Export a project file first if you want a portable copy.')) return; pushHistory(); setProject(blankProject()); setSelectedId(null); setToast('Fresh 200 × 125 mm workspace ready.') }
  const importProject = async (e: ChangeEvent<HTMLInputElement>) => { const file = e.target.files?.[0]; if (!file) return; try { const parsed = JSON.parse(await file.text()); if (!Array.isArray(parsed.shapes) || !Array.isArray(parsed.layers) || !parsed.activeLayer) throw new Error('invalid'); pushHistory(); setProject(parsed); setSelectedId(null); setToast('Project opened successfully.') } catch { setToast('Choose a valid CAD Lab project file.') } e.target.value = '' }
  const addLayer = () => { const id=uid();changeProject(p=>applyCommand(p,{type:'CreateLayer',layer:{id,name:`Layer ${p.layers.length+1}`,color:colorChoices[p.layers.length%colorChoices.length],visible:true,locked:false}})) }
  const updateLayer = (id:string,patch:Partial<Layer>) => changeProject(p=>applyCommand(p,{type:'UpdateLayer',id,patch}))
  const moveLayer = (id:string,direction:number) => changeProject(p=>applyCommand(p,{type:'ReorderLayer',id,direction}))
  const removeLayer = (id:string) => { if(project.layers.length===1){setToast('Keep at least one layer.');return};changeProject(p=>applyCommand(p,{type:'DeleteLayer',id}));setSelectedId(null);setSelectedIds([]) }
  const validationIssues=validateProject(project),exportErrors=validationIssues.filter(i=>i.severity==='error'),unit=project.unit??'mm',documentWidth=project.widthMm??200,documentHeight=project.heightMm??125
  const runExport = (format:'svg'|'dxf'|'csv'|'scad') => { if(!project.shapes.some(s=>s.kind!=='angle')){setToast('Draw at least one shape before exporting.');return};if(exportErrors.length){setToast('Resolve geometry errors before exporting.');return};if(format==='svg')exportSVG(project,includeCreative);if(format==='dxf')exportDXF(project,includeCreative);if(format==='csv')exportCSV(project,includeCreative);if(format==='scad')exportSCAD(project);setToast(`${format.toUpperCase()} downloaded.`);setExportOpen(false) }

  return <div className="app-shell">
    <header className="topbar">
      <div className="brand">
        <img className="brand-mark" src={import.meta.env.BASE_URL + 'bnta-tree.png'} width="38" height="38" alt="BNTA" />
        <span className="brand-name">CAD Lab</span>
        <span className="brand-tagline">Draw. Measure. Make.</span>
      </div>
      <div className="project-title-wrap"><input className="project-title" aria-label="Project name" value={project.name} onChange={e => setProject(p => ({...p, name:e.target.value}))}/><span className={`save-state ${saved?'is-saved':''}`}>{saved?<Check size={12}/>:<span className="saving-dot"/>}{saved?'Saved on this device':'Saving…'}</span></div>
      <div className="header-actions">
        <button className="icon-button desktop-action" onClick={undo} disabled={!past.length} aria-label="Undo"><Undo2 size={19}/></button><button className="icon-button desktop-action" onClick={redo} disabled={!future.length} aria-label="Redo"><Redo2 size={19}/></button><span className="action-divider desktop-action"/>
        <button className="text-button desktop-action" onClick={newProject}><FilePlus2 size={17}/>New</button><button className="icon-button desktop-action" onClick={() => fileRef.current?.click()} aria-label="Open project"><Upload size={18}/></button><input ref={fileRef} type="file" accept=".cadlab.json,.linelab.json,.json" hidden onChange={importProject}/>
        <button className="icon-button" onClick={() => setHelpOpen(true)} aria-label="Help and shortcuts"><HelpCircle size={19}/></button><button className="primary-button export-button" onClick={() => setExportOpen(true)}><Download size={18}/><span>Export</span></button>
      </div>
    </header>
    <main className="editor-layout">
      <nav className="tool-rail" aria-label="Drawing tools"><div className="tools-list">{tools.map(item => <button key={item.id} className={`tool-button ${tool===item.id?'active':''}`} onClick={() => {setTool(item.id);setSelectedId(null);setSelectedIds([]);setHint(item.id==='line'?'Drag to draw. Angles snap to 15°; hold Shift for 45°.':item.id==='circle'?'Drag from the centre to the edge of your circle.':item.id==='draw'?'Drag freely. Your curve remains a vector path.':item.id==='angle'?'Tap the angle vertex first.':item.id==='texture'?'Drag a rectangle to fill it with vector texture.':item.id==='eraser'?'Tap or drag across objects to erase them.':'Select an object to move it or drag its handles.')}} aria-pressed={tool===item.id} title={`${item.label} (${item.key})`}><item.icon size={22}/><span>{item.short}</span><kbd>{item.key}</kbd></button>)}</div><button className="mobile-inspector-button" onClick={() => setMobilePanel(true)} aria-label="Open style and layers"><Palette size={22}/><span>Style</span></button><div className="rail-bottom desktop-action"><button className="tool-button" onClick={() => setHelpOpen(true)}><BookOpen size={21}/><span>Guide</span></button></div></nav>
      <section className="workspace" aria-label="Drawing area">
        <div className="workspace-toolbar"><div className="grade-switch" aria-label="Student level">{(['Primary','Middle','High'] as Grade[]).map(grade => <button key={grade} className={project.grade===grade?'active':''} onClick={() => changeGrade(grade)} aria-pressed={project.grade===grade}>{grade}{grade==='High'&&<Sparkles size={12}/>}</button>)}</div><div className="canvas-controls"><button className={`snap-button ${snapGrid?'active':''}`} onClick={() => setSnapGrid(v=>!v)} aria-pressed={snapGrid}><Grid2X2 size={16}/><span>Grid</span></button><button className={`snap-button ${snapAngles?'active':''}`} onClick={() => setSnapAngles(v=>!v)} aria-pressed={snapAngles}><Compass size={16}/><span>15°</span></button><button className={`snap-button ${snapObjects?'active':''}`} onClick={()=>setSnapObjects(v=>!v)} aria-pressed={snapObjects}><Magnet size={16}/><span>Objects</span></button><label className="unit-select"><span className="sr-only">Physical units</span><select value={unit} onChange={e=>changeProject(p=>({...p,unit:e.target.value as typeof unit}))}><option value="mm">mm</option><option value="cm">cm</option><option value="in">in</option><option value="px">px</option></select></label><span className="control-divider"/><button className="icon-button" onClick={() => setZoom(z=>Math.max(.75,z-.25))} disabled={zoom<=.75} aria-label="Zoom out"><ZoomOut size={17}/></button><button className="zoom-value" onClick={() => {setZoom(1);setPan({x:0,y:0})}}>{Math.round(zoom*100)}%</button><button className="icon-button" onClick={() => setZoom(z=>Math.min(4,z+.25))} disabled={zoom>=4} aria-label="Zoom in"><ZoomIn size={17}/></button><button className="icon-button fit-button" onClick={() => {setZoom(1);setPan({x:0,y:0})}} aria-label="Fit canvas"><Maximize2 size={16}/></button></div></div>
        <div className="canvas-scroll"><div className="canvas-stage"><div className="ruler-corner"><span>{unit}</span></div><div className="ruler ruler-top">{Array.from({length:Math.ceil(documentWidth/10)+1},(_,i)=><span key={i} className={i%5===0?'major':''}>{i%5===0?i*10:''}</span>)}</div><div className="ruler ruler-left">{Array.from({length:Math.ceil(documentHeight/10)+1},(_,i)=><span key={i} className={i%5===0?'major':''}>{i%5===0?i*10:''}</span>)}</div>
          <DrawingCanvas shapes={project.shapes} layers={project.layers} activeLayer={project.activeLayer} tool={tool} color={color} width={width} hardness={hardness} opacity={opacity} brush={brush} texture={texture} fill={fill} useFill={useFill} closePath={closePath} snapGrid={snapGrid} snapAngles={snapAngles} snapObjects={snapObjects} zoom={zoom} pan={pan} documentWidth={documentWidth*4} documentHeight={documentHeight*4} selectedId={selectedId} selectedIds={selectedIds} onSelect={selectObject} onCommit={commitShape} onBeginHistory={pushHistory} onTransform={transformShapes} onDelete={deleteShape} onCursor={setCursor} onHint={setHint} onPan={setPan} onZoom={setZoom}/>
        </div></div>
        <div className="statusbar"><div className="status-tool"><activeTool.icon size={15}/><span>{activeTool.label}</span></div><span className="status-hint">{hint}</span><span className="coordinates">X {cursor?fromMm(cursor.x/4,unit).toFixed(2):'—'} <i/> Y {cursor?fromMm(cursor.y/4,unit).toFixed(2):'—'} <b>{unit}</b></span></div>
      </section>
      <aside className={`inspector ${mobilePanel?'mobile-open':''}`} aria-label="Style and layers"><div className="mobile-sheet-header"><strong>Design controls</strong><button className="icon-button" onClick={() => setMobilePanel(false)} aria-label="Close controls"><X size={20}/></button></div><div className="inspector-tabs"><button className={panel==='style'?'active':''} onClick={() => setPanel('style')}><Paintbrush size={17}/>Style</button><button className={panel==='layers'?'active':''} onClick={() => setPanel('layers')}><Layers size={17}/>Layers <span>{project.layers.length}</span></button></div>
      {panel==='style'?<div className="inspector-content"><div className="selection-summary"><div><span className="section-label">{selected?'SELECTED OBJECT':'NEXT OBJECT'}</span><strong>{selected?shapeLabel(selected):activeTool.label}</strong></div>{selected&&<button className="icon-button danger-hover" onClick={deleteSelected} aria-label="Delete selected object"><Trash2 size={17}/></button>}</div>{selected&&<ObjectMetrics shape={selected} unit={unit} onChange={points=>updateSelected({points})}/>}{selectedIds.length>0&&<div className="edit-actions"><button onClick={copySelected}><Copy size={14}/>Copy</button><button onClick={()=>transformSelection('rotate')}><RotateCw size={14}/>Rotate 15°</button><button onClick={()=>transformSelection('scaleUp')}>Scale +10%</button><button onClick={()=>transformSelection('scaleDown')}>Scale −10%</button>{selectedIds.length>1&&<><button onClick={()=>groupSelection(true)}>Group</button><button onClick={()=>groupSelection(false)}>Ungroup</button></>}</div>} 
        <section className="control-section"><div className="section-heading"><h3>Line colour</h3><span>{color.toUpperCase()}</span></div><div className="color-row">{colorChoices.map(c=><button key={c} className={`color-swatch ${color===c?'active':''}`} style={{'--swatch':c} as React.CSSProperties} onClick={()=>applyColor(c)} aria-label={`Use colour ${c}`}>{color===c&&<Check size={15}/>}</button>)}<label className="custom-color"><Plus size={17}/><input type="color" value={color} onChange={e=>applyColor(e.target.value)} aria-label="Custom line colour"/></label></div></section>
        <section className="control-section sliders-section"><label className="range-label"><span>Thickness</span><output>{(width/4).toFixed(2)} mm</output></label><input type="range" min="0.4" max="32" step="0.2" value={width} onChange={e=>applyWidth(Number(e.target.value))} aria-label="Line thickness"/>{project.grade!=='Primary'&&<><label className="range-label"><span>Hardness</span><output>{hardness}%</output></label><input type="range" min="10" max="100" value={hardness} onChange={e=>{const v=Number(e.target.value);setHardness(v);updateSelected({hardness:v})}} aria-label="Brush hardness"/><label className="range-label"><span>Opacity</span><output>{Math.round(opacity*100)}%</output></label><input type="range" min="0.1" max="1" step="0.05" value={opacity} onChange={e=>{const v=Number(e.target.value);setOpacity(v);updateSelected({opacity:v})}} aria-label="Object opacity"/></>}</section>
        {project.grade==='High'&&<section className="control-section"><div className="section-heading"><h3>Painting medium</h3><span>Vector effect</span></div><div className="brush-grid">{brushNames.map(b=><button key={b.id} className={brush===b.id?'active':''} onClick={()=>{setBrush(b.id);updateSelected({brush:b.id})}}><span className={`brush-sample brush-${b.id}`}/>{b.label}</button>)}</div></section>}
        {tool==='draw'&&<label className="toggle-row"><span><strong>Close the curve</strong><small>Join the last point to the first</small></span><input type="checkbox" checked={closePath} onChange={e=>setClosePath(e.target.checked)}/></label>}
        {(tool==='draw'||tool==='circle'||tool==='rect'||tool==='ellipse'||selected?.kind==='circle'||selected?.kind==='rect'||selected?.kind==='ellipse'||selected?.kind==='path')&&<div className="fill-control"><label className="toggle-row"><span><strong>Fill & shading</strong><small>Closed shapes and circles</small></span><input type="checkbox" checked={useFill} onChange={e=>{setUseFill(e.target.checked);updateSelected({fill:e.target.checked?fill:undefined})}}/></label>{useFill&&<label className="fill-color"><span>Fill colour</span><input type="color" value={fill} onChange={e=>{setFill(e.target.value);updateSelected({fill:e.target.value})}}/></label>}</div>}
        {tool==='texture'&&<section className="control-section"><div className="section-heading"><h3>Texture pattern</h3><span>100% vector</span></div><div className="texture-grid">{(['diagonal','crosshatch','dots','waves'] as TextureKind[]).map(t=><button key={t} className={texture===t?'active':''} onClick={()=>setTexture(t)}><span className={`texture-sample texture-${t}`}/>{t==='crosshatch'?'Crosshatch':t.charAt(0).toUpperCase()+t.slice(1)}</button>)}</div></section>}
        <div className="fabrication-note"><MoveUpRight size={18}/><p><strong>Making something?</strong> Keep cut lines on <b>Cut paths</b>. Keep decorative media and textures on Creative. That layer is excluded from machine exports by default.</p></div></div>:<LayerPanel project={project} setActive={id=>setProject(p=>({...p,activeLayer:id}))} updateLayer={updateLayer} addLayer={addLayer} removeLayer={removeLayer} moveLayer={moveLayer}/>}</aside>
    </main>
    <nav className="mobile-history" aria-label="Project actions"><button onClick={undo} disabled={!past.length}><Undo2 size={18}/>Undo</button><button onClick={redo} disabled={!future.length}><Redo2 size={18}/>Redo</button><button onClick={newProject}><FilePlus2 size={18}/>New</button><button onClick={()=>fileRef.current?.click()}><Upload size={18}/>Open</button></nav>

    {exportOpen&&<Modal onClose={()=>setExportOpen(false)} label="Export your design" wide><div className="modal-heading"><span className="modal-icon"><Download size={22}/></span><div><h2>Ready to make it real?</h2><p>Choose a format. SVG uses your selected unit; DXF, CSV and OpenSCAD preserve millimetres.</p></div></div><div className="export-size"><Shapes size={18}/><span>Workspace</span><strong>{fromMm(documentWidth,unit).toFixed(2)} × {fromMm(documentHeight,unit).toFixed(2)} {unit}</strong><span>{project.shapes.filter(s=>s.kind!=='angle').length} vector objects</span></div><div className="document-settings"><label>Width<input type="number" min="10" step="1" value={Number(fromMm(documentWidth,unit).toFixed(2))} onChange={e=>changeProject(p=>({...p,widthMm:Math.max(10,toMm(Number(e.target.value),unit))}))}/></label><label>Height<input type="number" min="10" step="1" value={Number(fromMm(documentHeight,unit).toFixed(2))} onChange={e=>changeProject(p=>({...p,heightMm:Math.max(10,toMm(Number(e.target.value),unit))}))}/></label></div><div className={`validation-summary ${exportErrors.length?'has-errors':''}`}><strong>Geometry validation</strong><span>{exportErrors.length?`${exportErrors.length} error(s) block export`:validationIssues.length?`${validationIssues.length} warning(s) — review before fabrication`:'All exportable geometry passed validation.'}</span>{validationIssues.slice(0,3).map((issue,i)=><small key={i}>{issue.severity.toUpperCase()}: {issue.message}</small>)}</div><div className="export-grid"><ExportButton icon={<Shapes/>} title="SVG vector" subtitle="Laser & knife cutters" detail="Editable paths, circles and fills" onClick={()=>runExport('svg')}/><ExportButton icon={<Ruler/>} title="DXF drawing" subtitle="Fabrication & CAD" detail="LINE and CIRCLE entities in mm" onClick={()=>runExport('dxf')}/><ExportButton icon={<MoveUpRight/>} title="Coordinate CSV" subtitle="Maths & inspection" detail="X/Y, ΔX/ΔY, length and direction" onClick={()=>runExport('csv')}/><ExportButton icon={<CircleDot/>} title="OpenSCAD" subtitle="3D printing" detail="Extrudes closed shapes to 3 mm" onClick={()=>runExport('scad')}/></div><label className="export-checkbox"><input type="checkbox" checked={includeCreative} onChange={e=>setIncludeCreative(e.target.checked)}/><span><strong>Include Creative-layer artwork</strong><small>Machine files work best with clean cut and engrave paths only.</small></span></label><div className="print-note"><strong>About 3D printing:</strong> OpenSCAD includes closed Cut-layer paths and circles only. Render it in free OpenSCAD, export STL, then slice it for your printer. Open 2D lines are not printable solids.</div><div className="modal-footer"><button className="text-button" onClick={()=>exportProject(project)}><Upload size={16}/>Save editable project (.cadlab.json)</button><span>No account. No upload. Your file stays yours.</span></div></Modal>}
    {helpOpen&&<Modal onClose={()=>setHelpOpen(false)} label="CAD Lab guide"><div className="modal-heading"><span className="modal-icon"><BookOpen size={22}/></span><div><h2>A small tool for big ideas</h2><p>Draw precise vectors without learning industrial CAD.</p></div></div><div className="guide-steps"><div><span>1</span><p><strong>Draw</strong>Use the ruler, compass, or freehand pencil. Measurements are live in millimetres.</p></div><div><span>2</span><p><strong>Edit</strong>Choose Edit, select an object, then drag it or its orange handles.</p></div><div><span>3</span><p><strong>Make</strong>Separate cut and engrave layers, export SVG/DXF, and ask your teacher to check machine settings.</p></div></div><h3 className="shortcut-title"><Keyboard size={17}/>Keyboard shortcuts</h3><div className="shortcut-grid">{tools.map(t=><span key={t.id}><kbd>{t.key}</kbd>{t.label}</span>)}<span><kbd>Ctrl Z</kbd>Undo</span><span><kbd>Del</kbd>Delete selected</span></div><div className="print-note"><strong>Safety first:</strong> CAD Lab creates geometry. Machine setup is a separate step. A teacher or trained technician must choose materials, speed, power, and tool settings.</div><div className="open-source-note"><span><strong>Free & open source</strong>MIT licensed. No tracking, ads, account, or server. Projects autosave only in this browser; clearing browser data removes them.</span><button className="secondary-button" onClick={()=>{setHelpOpen(false);setExportOpen(true)}}>Export a backup</button></div></Modal>}
    {toast&&<div className="toast" role="status"><Check size={17}/>{toast}</div>}
  </div>
}

function shapeLabel(shape: Shape) { return ({path:'Vector curve',line:'Ruler line',rect:'Rectangle',circle:'Compass circle',ellipse:'Ellipse',bezier:'Cubic Bézier',polyline:'Polyline',angle:'Angle measurement',texture:'Vector texture'} as const)[shape.kind] }
function ObjectMetrics({shape,onChange,unit}:{shape:Shape;onChange:(points:Point[])=>void;unit:NonNullable<Project['unit']>}) {
  const p=shape.points; const setPoint=(key:'x'|'y',value:number)=>{const points=p.map(point=>({...point}));points[0][key]=toMm(value,unit)*4;onChange(points)}
  let primary='',secondary=''
  if(shape.kind==='line'){primary=`${(dist(p[0],p[1])/4).toFixed(2)} mm`;secondary=`${angleDeg(p[0],p[1]).toFixed(1)}° direction`}
  if(shape.kind==='circle'){primary=`${(dist(p[0],p[1])/4).toFixed(2)} mm`;secondary='radius'}
  if(shape.kind==='path'){primary=`${p.length} points`;secondary=shape.closed?'closed path':'open path'}
  if(shape.kind==='angle'&&p.length>2){primary=`${interiorAngle(p[0],p[1],p[2]).toFixed(1)}°`;secondary='interior angle'}
  if(shape.kind==='texture'||shape.kind==='rect'){primary=`${fromMm(Math.abs(p[1].x-p[0].x)/4,unit).toFixed(2)} × ${fromMm(Math.abs(p[1].y-p[0].y)/4,unit).toFixed(2)}`;secondary=unit}
  if(shape.kind==='ellipse'){primary=`${fromMm(Math.abs(p[1].x-p[0].x)/4,unit).toFixed(2)} × ${fromMm(Math.abs(p[1].y-p[0].y)/4,unit).toFixed(2)}`;secondary=`radii in ${unit}`}
  if(shape.kind==='bezier'){primary='4 control points';secondary='cubic curve'}
  if(shape.kind==='polyline'){primary=`${p.length} vertices`;secondary='open polyline'}
  return <div className="object-metrics"><div className="metric-highlight"><span>{primary}</span><small>{secondary}</small></div><div className="coordinate-inputs"><label>X ({unit})<input type="number" step="0.5" value={Number(fromMm(p[0].x/4,unit).toFixed(2))} onChange={e=>setPoint('x',Number(e.target.value))}/></label><label>Y ({unit})<input type="number" step="0.5" value={Number(fromMm(p[0].y/4,unit).toFixed(2))} onChange={e=>setPoint('y',Number(e.target.value))}/></label></div></div>
}
function LayerPanel({project,setActive,updateLayer,addLayer,removeLayer,moveLayer}:{project:Project;setActive:(id:string)=>void;updateLayer:(id:string,patch:Partial<Layer>)=>void;addLayer:()=>void;removeLayer:(id:string)=>void;moveLayer:(id:string,direction:number)=>void}) {
  return <div className="inspector-content layer-panel"><div className="layer-intro"><span className="section-label">ORGANISE YOUR DESIGN</span><p>Draw on one layer at a time. Top layers appear first.</p></div><div className="layer-list">{[...project.layers].reverse().map(layer=>{const actualIndex=project.layers.findIndex(l=>l.id===layer.id),count=project.shapes.filter(s=>s.layerId===layer.id).length;return <div key={layer.id} className={`layer-row ${project.activeLayer===layer.id?'active':''} ${!layer.visible?'is-hidden':''}`}><button className="layer-main" onClick={()=>setActive(layer.id)}><span className="layer-colour" style={{background:layer.color}}/><span><strong>{layer.name}</strong><small>{count} object{count===1?'':'s'}{layer.locked?' · locked':''}</small></span></button><button className="icon-button" onClick={()=>updateLayer(layer.id,{visible:!layer.visible})} aria-label={`${layer.visible?'Hide':'Show'} ${layer.name}`}>{layer.visible?<Eye size={16}/>:<EyeOff size={16}/>}</button><button className="icon-button" onClick={()=>updateLayer(layer.id,{locked:!layer.locked})} aria-label={`${layer.locked?'Unlock':'Lock'} ${layer.name}`}>{layer.locked?<Lock size={16}/>:<Unlock size={16}/>}</button><div className="layer-row-actions"><button onClick={()=>moveLayer(layer.id,1)} disabled={actualIndex===project.layers.length-1}><ArrowUp size={13}/>Up</button><button onClick={()=>moveLayer(layer.id,-1)} disabled={actualIndex===0}><ArrowDown size={13}/>Down</button><button className="layer-delete" onClick={()=>removeLayer(layer.id)}><Trash2 size={13}/>Delete</button></div></div>})}</div><button className="add-layer-button" onClick={addLayer}><Plus size={17}/>Add a layer</button><div className="fabrication-note"><Layers size={18}/><p><strong>Teacher tip</strong>Use Cut paths for outlines, Engrave for surface marks, and Creative for colour experiments.</p></div></div>
}
function ExportButton({icon,title,subtitle,detail,onClick}:{icon:ReactNode;title:string;subtitle:string;detail:string;onClick:()=>void}) {return <button className="export-option" onClick={onClick}><span className="export-option-icon">{icon}</span><span><strong>{title}</strong><b>{subtitle}</b><small>{detail}</small></span><Download size={17}/></button>}
function Modal({children,onClose,label,wide=false}:{children:ReactNode;onClose:()=>void;label:string;wide?:boolean}) {
  const dialogRef=useRef<HTMLDivElement>(null)
  useEffect(()=>{const previous=document.activeElement as HTMLElement;dialogRef.current?.focus();const trap=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose();if(e.key!=='Tab')return;const focusable=dialogRef.current?.querySelectorAll<HTMLElement>('button, input, select, [tabindex="0"]');if(!focusable?.length)return;const first=focusable[0],last=focusable[focusable.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()};if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}};document.addEventListener('keydown',trap);return()=>{document.removeEventListener('keydown',trap);previous?.focus()}},[onClose])
  return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><div ref={dialogRef} className={`modal ${wide?'modal-wide':''}`} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}><button className="modal-close icon-button" onClick={onClose} aria-label="Close dialog"><X size={21}/></button>{children}</div></div>
}
