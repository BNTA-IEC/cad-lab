export type Point = { x: number; y: number }
export type Tool = 'select' | 'pen' | 'line' | 'rect' | 'circle' | 'angle' | 'scraper' | 'eraser'
export type Medium = 'pen' | 'pencil' | 'marker' | 'chalk'
export type ShapeKind = 'path' | 'line' | 'rect' | 'circle' | 'angle'

export type Shape = {
  id: string
  layerId: string
  kind: ShapeKind
  points: Point[]
  x?: number
  y?: number
  width?: number
  height?: number
  cx?: number
  cy?: number
  r?: number
  stroke: string
  strokeWidth: number
  opacity: number
  medium: Medium
}

export type Layer = {
  id: string
  name: string
  visible: boolean
  locked: boolean
}

export type DocumentSettings = {
  name: string
  width: number
  height: number
}

export type BrushSettings = {
  color: string
  width: number
  hardness: number
  medium: Medium
}

export const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`
export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const fmt = (n: number) => Number(n.toFixed(3))

export function pathFromPoints(points: Point[]) {
  if (!points.length) return ''
  if (points.length === 1) return `M ${fmt(points[0].x)} ${fmt(points[0].y)} l 0.01 0`
  if (points.length === 2) return `M ${fmt(points[0].x)} ${fmt(points[0].y)} L ${fmt(points[1].x)} ${fmt(points[1].y)}`
  let d = `M ${fmt(points[0].x)} ${fmt(points[0].y)}`
  for (let i = 1; i < points.length - 1; i++) {
    const mid = { x: (points[i].x + points[i + 1].x) / 2, y: (points[i].y + points[i + 1].y) / 2 }
    d += ` Q ${fmt(points[i].x)} ${fmt(points[i].y)} ${fmt(mid.x)} ${fmt(mid.y)}`
  }
  const last = points[points.length - 1]
  return `${d} L ${fmt(last.x)} ${fmt(last.y)}`
}

export function translateShape(shape: Shape, dx: number, dy: number): Shape {
  const moved = { ...shape, points: shape.points.map((p) => ({ x: p.x + dx, y: p.y + dy })) }
  if (shape.kind === 'rect') return { ...moved, x: (shape.x ?? 0) + dx, y: (shape.y ?? 0) + dy }
  if (shape.kind === 'circle') return { ...moved, cx: (shape.cx ?? 0) + dx, cy: (shape.cy ?? 0) + dy }
  return moved
}

export function shapeBounds(shape: Shape) {
  if (shape.kind === 'circle') {
    const cx = shape.cx ?? 0, cy = shape.cy ?? 0, r = shape.r ?? 0
    return { x: cx - r, y: cy - r, width: r * 2, height: r * 2 }
  }
  if (shape.kind === 'rect') return { x: shape.x ?? 0, y: shape.y ?? 0, width: shape.width ?? 0, height: shape.height ?? 0 }
  const xs = shape.points.map((p) => p.x), ys = shape.points.map((p) => p.y)
  const x = Math.min(...xs), y = Math.min(...ys)
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y }
}

function pointSegmentDistance(p: Point, a: Point, b: Point) {
  const dx = b.x - a.x, dy = b.y - a.y
  if (dx === 0 && dy === 0) return distance(p, a)
  const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy), 0, 1)
  return distance(p, { x: a.x + t * dx, y: a.y + t * dy })
}

export function hitShape(shape: Shape, point: Point, tolerance = 3) {
  const threshold = Math.max(tolerance, shape.strokeWidth)
  if (shape.kind === 'circle') return Math.abs(distance(point, { x: shape.cx ?? 0, y: shape.cy ?? 0 }) - (shape.r ?? 0)) <= threshold
  let points = shape.points
  if (shape.kind === 'rect') {
    const x = shape.x ?? 0, y = shape.y ?? 0, w = shape.width ?? 0, h = shape.height ?? 0
    points = [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }, { x, y }]
  }
  if (points.length === 1) return distance(point, points[0]) <= threshold
  return points.slice(1).some((p, i) => pointSegmentDistance(point, points[i], p) <= threshold)
}

export function angleData(points: Point[]) {
  if (points.length < 3) return null
  const [v, a, b] = points
  const a1 = Math.atan2(a.y - v.y, a.x - v.x), a2 = Math.atan2(b.y - v.y, b.x - v.x)
  let delta = a2 - a1
  while (delta > Math.PI) delta -= Math.PI * 2
  while (delta < -Math.PI) delta += Math.PI * 2
  const radius = Math.min(14, distance(v, a) / 2, distance(v, b) / 2)
  const start = { x: v.x + Math.cos(a1) * radius, y: v.y + Math.sin(a1) * radius }
  const end = { x: v.x + Math.cos(a1 + delta) * radius, y: v.y + Math.sin(a1 + delta) * radius }
  const mid = a1 + delta / 2
  return {
    degrees: Math.abs(delta * 180 / Math.PI),
    arc: `M ${fmt(start.x)} ${fmt(start.y)} A ${fmt(radius)} ${fmt(radius)} 0 0 ${delta > 0 ? 1 : 0} ${fmt(end.x)} ${fmt(end.y)}`,
    label: { x: v.x + Math.cos(mid) * (radius + 8), y: v.y + Math.sin(mid) * (radius + 8) },
  }
}

function shapeAttributes(shape: Shape) {
  const dash = shape.medium === 'chalk' ? '1.2 0.8' : shape.medium === 'pencil' ? '0.3 0.35' : undefined
  return `stroke="${shape.stroke}" stroke-width="${shape.strokeWidth}" stroke-opacity="${shape.opacity}" fill="none" stroke-linecap="round" stroke-linejoin="round"${dash ? ` stroke-dasharray="${dash}"` : ''}`
}

export function shapeToSvg(shape: Shape) {
  const attrs = shapeAttributes(shape)
  if (shape.kind === 'circle') return `<circle cx="${fmt(shape.cx ?? 0)}" cy="${fmt(shape.cy ?? 0)}" r="${fmt(shape.r ?? 0)}" ${attrs}/>`
  if (shape.kind === 'rect') return `<rect x="${fmt(shape.x ?? 0)}" y="${fmt(shape.y ?? 0)}" width="${fmt(shape.width ?? 0)}" height="${fmt(shape.height ?? 0)}" ${attrs}/>`
  return `<path d="${pathFromPoints(shape.points)}" ${attrs}/>`
}

export function exportSvg(shapes: Shape[], layers: Layer[], doc: DocumentSettings) {
  const groups = layers.filter((l) => l.visible).map((layer) => {
    const content = shapes.filter((s) => s.layerId === layer.id && s.kind !== 'angle').map(shapeToSvg).join('\n    ')
    return `  <g id="${layer.name.replace(/[^a-z0-9_-]/gi, '-')}" data-layer="${layer.name}">\n    ${content}\n  </g>`
  }).join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${doc.width}mm" height="${doc.height}mm" viewBox="0 0 ${doc.width} ${doc.height}">\n  <title>${doc.name}</title>\n  <desc>Vector paths in millimetres. Measurement guides excluded.</desc>\n${groups}\n</svg>`
}
