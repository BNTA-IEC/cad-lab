import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { CANVAS, type Brush, type Layer, type Point, type Shape, type TextureKind, type Tool } from '../types'
import { angleDeg, bounds, dist, hitShape, interiorAngle, pathData, snapPoint, uid } from '../lib/geometry'

type Interaction = {
  type: 'move' | 'handle' | 'draw'
  id?: string
  handle?: number
  start: Point
  original: Point[]
  historyStarted: boolean
}

type Props = {
  shapes: Shape[]
  layers: Layer[]
  activeLayer: string
  tool: Tool
  color: string
  width: number
  hardness: number
  opacity: number
  brush: Brush
  texture: TextureKind
  fill: string
  useFill: boolean
  closePath: boolean
  snapGrid: boolean
  snapAngles: boolean
  zoom: number
  selectedId: string | null
  onSelect: (id: string | null) => void
  onCommit: (shape: Shape) => void
  onBeginHistory: () => void
  onTransform: (id: string, points: Point[]) => void
  onDelete: (id: string) => void
  onCursor: (p: Point | null) => void
  onHint: (hint: string) => void
}

export default function DrawingCanvas(props: Props) {
  const svgRef = useRef<SVGSVGElement>(null)
  const interaction = useRef<Interaction | null>(null)
  const [draft, setDraft] = useState<Shape | null>(null)
  const [anglePoints, setAnglePoints] = useState<Point[]>([])
  const [angleCursor, setAngleCursor] = useState<Point | null>(null)
  const { shapes, layers, tool, selectedId } = props
  const orderedShapes = [...shapes].sort((a, b) => layers.findIndex(l => l.id === a.layerId) - layers.findIndex(l => l.id === b.layerId))

  const pointFromEvent = (e: ReactPointerEvent<SVGSVGElement>): Point => {
    const svg = svgRef.current!
    const point = svg.createSVGPoint(); point.x = e.clientX; point.y = e.clientY
    const transformed = point.matrixTransform(svg.getScreenCTM()!.inverse())
    return { x: Math.max(0, Math.min(CANVAS.width, transformed.x)), y: Math.max(0, Math.min(CANVAS.height, transformed.y)) }
  }

  const baseShape = (kind: Shape['kind'], points: Point[]): Shape => ({
    id: uid(), kind, points, color: props.color, width: props.width, hardness: props.hardness,
    opacity: props.opacity, brush: props.brush, layerId: props.activeLayer,
    fill: props.useFill ? props.fill : undefined, closed: kind === 'path' ? props.closePath : undefined,
    texture: kind === 'texture' ? props.texture : undefined,
  })

  const startHistory = (i: Interaction) => {
    if (!i.historyStarted) { props.onBeginHistory(); i.historyStarted = true }
  }

  const onPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    const p = pointFromEvent(e)
    e.currentTarget.setPointerCapture(e.pointerId)
    const layer = layers.find(l => l.id === props.activeLayer)
    if (tool !== 'select' && tool !== 'eraser' && layer?.locked) { props.onHint('This layer is locked. Unlock it to draw.'); return }

    if (tool === 'select') {
      const target = e.target as Element
      const handle = target.getAttribute('data-handle')
      const handleId = target.getAttribute('data-shape-id')
      if (handle !== null && handleId) {
        const shape = shapes.find(s => s.id === handleId)
        if (shape) {
          interaction.current = { type: 'handle', id: shape.id, handle: Number(handle), start: p, original: shape.points, historyStarted: false }
          return
        }
      }
      const shape = [...orderedShapes].reverse().find(s => {
        const l = layers.find(layer => layer.id === s.layerId)
        return l?.visible && !l.locked && hitShape(s, p)
      })
      props.onSelect(shape?.id || null)
      if (shape) interaction.current = { type: 'move', id: shape.id, start: p, original: shape.points, historyStarted: false }
      return
    }

    if (tool === 'eraser') {
      const shape = [...orderedShapes].reverse().find(s => { const layer = layers.find(l => l.id === s.layerId); return layer?.visible && !layer.locked && hitShape(s, p, 16) })
      if (shape) props.onDelete(shape.id)
      interaction.current = { type: 'move', start: p, original: [], historyStarted: true }
      return
    }

    if (tool === 'angle') {
      if (anglePoints.length === 0) { setAnglePoints([p]); props.onHint('Tap the end of the first arm.') }
      else if (anglePoints.length === 1) { setAnglePoints([anglePoints[0], p]); props.onHint('Tap the end of the second arm.') }
      else {
        props.onCommit(baseShape('angle', [anglePoints[0], anglePoints[1], p]))
        setAnglePoints([]); setAngleCursor(null); props.onHint('Angle added. Tap a new vertex to measure again.')
      }
      return
    }

    const kind = tool === 'line' ? 'line' : tool === 'circle' ? 'circle' : tool === 'texture' ? 'texture' : 'path'
    const start = snapPoint(p, undefined, props.snapGrid, false)
    interaction.current = { type: 'draw', start, original: [], historyStarted: true }
    setDraft(baseShape(kind, [start, start]))
  }

  const onPointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    const raw = pointFromEvent(e)
    props.onCursor(raw)
    const i = interaction.current
    if (tool === 'angle' && anglePoints.length) setAngleCursor(raw)
    if (!i) return
    if (tool === 'eraser') {
      const shape = [...orderedShapes].reverse().find(s => { const layer = layers.find(l => l.id === s.layerId); return layer?.visible && !layer.locked && hitShape(s, raw, 16) })
      if (shape) props.onDelete(shape.id)
      return
    }
    if (i.type === 'draw') {
      if (tool === 'draw') {
        setDraft(current => current && dist(current.points[current.points.length - 1], raw) > 1.8 ? { ...current, points: [...current.points, raw] } : current)
      } else {
        const end = snapPoint(raw, tool === 'line' ? i.start : undefined, props.snapGrid, props.snapAngles, e.shiftKey)
        setDraft(current => current ? { ...current, points: [i.start, end] } : current)
      }
      return
    }
    if (!i.id) return
    if (i.type === 'move') {
      const dx = raw.x - i.start.x, dy = raw.y - i.start.y
      if (Math.abs(dx) + Math.abs(dy) < 0.5) return
      startHistory(i)
      props.onTransform(i.id, i.original.map(p => ({ x: p.x + dx, y: p.y + dy })))
    } else if (i.type === 'handle' && i.handle !== undefined) {
      startHistory(i)
      const next = i.original.map(p => ({ ...p }))
      next[i.handle] = snapPoint(raw, i.handle > 0 && (shapes.find(s => s.id === i.id)?.kind === 'line') ? next[0] : undefined, props.snapGrid, props.snapAngles, e.shiftKey)
      props.onTransform(i.id, next)
    }
  }

  const onPointerUp = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (interaction.current?.type === 'draw' && draft) {
      const meaningful = draft.kind === 'path' ? draft.points.length > 2 : dist(draft.points[0], draft.points[1]) > 3
      if (meaningful) props.onCommit(draft)
    }
    interaction.current = null; setDraft(null)
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
  }

  const renderShape = (shape: Shape, _isDraft = false) => {
    const p = shape.points
    if (p.length < 2) return null
    const filter = shape.brush === 'watercolor' ? 'url(#watercolor)' : shape.brush === 'crayon' ? 'url(#crayon)' : undefined
    const common = {
      stroke: shape.color, strokeWidth: shape.width, opacity: shape.opacity * (0.55 + shape.hardness / 220),
      strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, filter,
      strokeDasharray: shape.brush === 'crayon' ? `${shape.width * 1.8} ${shape.width * .35}` : undefined,
    }
    if (shape.kind === 'circle') return <circle key={shape.id} cx={p[0].x} cy={p[0].y} r={dist(p[0], p[1])} fill={shape.fill || 'none'} {...common} />
    if (shape.kind === 'texture') {
      const x = Math.min(p[0].x, p[1].x), y = Math.min(p[0].y, p[1].y)
      const id = `live-texture-${shape.id}`
      return <g key={shape.id}><defs><pattern id={id} width="20" height="20" patternUnits="userSpaceOnUse">
        {(shape.texture === 'diagonal' || shape.texture === 'crosshatch') && <path d={`M-5 5L5-5M0 20L20 0M15 25L25 15${shape.texture === 'crosshatch' ? 'M0 0L20 20M-5 15L5 25M15-5L25 5' : ''}`} fill="none" stroke={shape.color} strokeWidth={shape.width}/>}
        {shape.texture === 'dots' && <circle cx="5" cy="5" r="2.2" fill={shape.color}/>}
        {shape.texture === 'waves' && <path d="M0 10Q5 2 10 10T20 10" fill="none" stroke={shape.color} strokeWidth={shape.width}/>}
      </pattern></defs><rect x={x} y={y} width={Math.abs(p[1].x - p[0].x)} height={Math.abs(p[1].y - p[0].y)} fill={`url(#${id})`} opacity={shape.opacity}/></g>
    }
    if (shape.kind === 'angle') return <AngleShape key={shape.id} shape={shape} />
    return <path key={shape.id} d={pathData(p, shape.closed, shape.kind === 'path')} fill={shape.fill || 'none'} {...common} />
  }

  const selected = shapes.find(s => s.id === selectedId)
  const anglePreview = anglePoints.length === 2 && angleCursor ? baseShape('angle', [anglePoints[0], anglePoints[1], angleCursor]) : null
  const viewWidth = CANVAS.width / props.zoom, viewHeight = CANVAS.height / props.zoom
  const viewBox = `${(CANVAS.width - viewWidth) / 2} ${(CANVAS.height - viewHeight) / 2} ${viewWidth} ${viewHeight}`

  return <svg
    ref={svgRef} id="drawing-canvas" className={`drawing-canvas tool-${tool}`} viewBox={viewBox}
    role="img" aria-label="Drawing workspace, 200 by 125 millimetres"
    onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp}
    onPointerCancel={onPointerUp} onPointerLeave={() => props.onCursor(null)}
  >
    <defs>
      <pattern id="small-grid" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" stroke="#e9e3db" strokeWidth="0.55"/></pattern>
      <pattern id="large-grid" width="50" height="50" patternUnits="userSpaceOnUse"><rect width="50" height="50" fill="url(#small-grid)"/><path d="M50 0H0V50" fill="none" stroke="#d8d0c5" strokeWidth="0.9"/></pattern>
      <filter id="watercolor"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="8" result="noise"/><feDisplacementMap in="SourceGraphic" in2="noise" scale="3"/><feGaussianBlur stdDeviation="0.35"/></filter>
      <filter id="crayon"><feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="4" result="noise"/><feDisplacementMap in="SourceGraphic" in2="noise" scale="1.8"/></filter>
      <pattern id="texture-diagonal" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M-4 4L4-4M0 16L16 0M12 20L20 12" stroke={props.color} strokeWidth={props.width}/></pattern>
      <pattern id="texture-crosshatch" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M-4 4L4-4M0 16L16 0M12 20L20 12M0 0L16 16M-4 12L4 20M12-4L20 4" stroke={props.color} strokeWidth={props.width}/></pattern>
      <pattern id="texture-dots" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r="2.2" fill={props.color}/></pattern>
      <pattern id="texture-waves" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M0 10Q5 2 10 10T20 10" fill="none" stroke={props.color} strokeWidth={props.width}/></pattern>
    </defs>
    <rect x="0" y="0" width={CANVAS.width} height={CANVAS.height} fill="#fffdf9"/>
    <rect x="0" y="0" width={CANVAS.width} height={CANVAS.height} fill="url(#large-grid)" pointerEvents="none"/>
    <rect x="1" y="1" width={CANVAS.width-2} height={CANVAS.height-2} fill="none" stroke="#cfc5b8" strokeWidth="2" pointerEvents="none"/>
    {orderedShapes.filter(s => layers.find(l => l.id === s.layerId)?.visible).map(s => renderShape(s))}
    {draft && renderShape(draft, true)}
    {draft && <DraftMeasurement shape={draft}/>}
    {anglePoints.length > 0 && <g className="angle-preview">
      <circle cx={anglePoints[0].x} cy={anglePoints[0].y} r="5" fill="#d9533f"/>
      {anglePoints.length > 1 && <line x1={anglePoints[0].x} y1={anglePoints[0].y} x2={anglePoints[1].x} y2={anglePoints[1].y} stroke="#d9533f" strokeWidth="2" strokeDasharray="6 4"/>}
      {angleCursor && anglePoints.length === 1 && <line x1={anglePoints[0].x} y1={anglePoints[0].y} x2={angleCursor.x} y2={angleCursor.y} stroke="#d9533f" strokeWidth="2" strokeDasharray="6 4"/>}
    </g>}
    {anglePreview && renderShape(anglePreview, true)}
    {selected && <Selection shape={selected} />}
    {shapes.length === 0 && !draft && <g pointerEvents="none" className="empty-canvas">
      <path d="M335 226h130M400 191v70" stroke="#d8cfc3" strokeWidth="3" strokeLinecap="round"/>
      <text x="400" y="290" textAnchor="middle" fill="#766e65" fontSize="18" fontWeight="600">Start with a line, circle, or curve</text>
      <text x="400" y="317" textAnchor="middle" fill="#92887d" fontSize="13">Every stroke stays editable</text>
    </g>}
  </svg>
}

function Selection({ shape }: { shape: Shape }) {
  const b = bounds(shape.points)
  const pad = 8
  return <g className="selection" pointerEvents="all">
    <rect x={b.x1-pad} y={b.y1-pad} width={Math.max(10,b.x2-b.x1+pad*2)} height={Math.max(10,b.y2-b.y1+pad*2)} fill="none" stroke="#d9533f" strokeWidth="1.5" strokeDasharray="5 4" pointerEvents="none"/>
    {shape.points.map((p, index) => (shape.kind !== 'path' || shape.points.length <= 40) && <circle
      key={index} cx={p.x} cy={p.y} r="6" fill="#fffdf9" stroke="#d9533f" strokeWidth="2.5"
      data-handle={index} data-shape-id={shape.id} className="edit-handle"
    />)}
  </g>
}

function AngleShape({ shape }: { shape: Shape }) {
  const [v, a, b] = shape.points
  const angle = interiorAngle(v, a, b)
  const start = angleDeg(v,a) * Math.PI/180, end = angleDeg(v,b) * Math.PI/180
  const r = Math.min(45, dist(v,a)/2, dist(v,b)/2)
  const p1 = { x:v.x+r*Math.cos(start), y:v.y-r*Math.sin(start) }
  const p2 = { x:v.x+r*Math.cos(end), y:v.y-r*Math.sin(end) }
  const sweep = ((angleDeg(v,b)-angleDeg(v,a)+360)%360) <= 180 ? 0 : 1
  return <g className="angle-shape" fill="none" stroke={shape.color} strokeWidth="1.8">
    <path d={`M${v.x},${v.y}L${a.x},${a.y}M${v.x},${v.y}L${b.x},${b.y}`} strokeDasharray="7 4"/>
    <path d={`M${p1.x},${p1.y}A${r},${r} 0 0 ${sweep} ${p2.x},${p2.y}`}/>
    <circle cx={v.x} cy={v.y} r="3" fill={shape.color}/>
    <text x={v.x+14} y={v.y-14} fill={shape.color} stroke="none" fontSize="15" fontWeight="700">{angle.toFixed(1)}°</text>
  </g>
}

function DraftMeasurement({ shape }: { shape: Shape }) {
  if (shape.points.length < 2 || shape.kind === 'path' || shape.kind === 'angle') return null
  const [a,b] = shape.points
  const label = shape.kind === 'circle' ? `r ${(dist(a,b)/4).toFixed(1)} mm` : shape.kind === 'line' ? `${(dist(a,b)/4).toFixed(1)} mm  ·  ${angleDeg(a,b).toFixed(0)}°` : `${(Math.abs(b.x-a.x)/4).toFixed(1)} × ${(Math.abs(b.y-a.y)/4).toFixed(1)} mm`
  return <g pointerEvents="none"><rect x={b.x+10} y={b.y-29} width={label.length*8+16} height="25" rx="5" fill="#172226" opacity="0.92"/><text x={b.x+18} y={b.y-12} fill="#fffdf9" fontSize="13" fontWeight="600">{label}</text></g>
}
