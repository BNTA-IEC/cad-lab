import type { Point, Shape } from '../types'

export const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
export const dist = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y)
export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
export const angleDeg = (a: Point, b: Point) => (Math.atan2(-(b.y - a.y), b.x - a.x) * 180 / Math.PI + 360) % 360

export function snapPoint(p: Point, origin: Point | undefined, grid: boolean, angles: boolean, shift = false): Point {
  let next = { ...p }
  if (grid) next = { x: Math.round(next.x / 10) * 10, y: Math.round(next.y / 10) * 10 }
  if (origin && (angles || shift)) {
    const length = dist(origin, next)
    const step = shift ? 45 : 15
    const theta = Math.round(angleDeg(origin, next) / step) * step
    const rad = theta * Math.PI / 180
    next = { x: origin.x + Math.cos(rad) * length, y: origin.y - Math.sin(rad) * length }
  }
  return next
}

export function pathData(points: Point[], closed = false, smooth = true) {
  if (!points.length) return ''
  if (points.length < 3 || !smooth) return `M ${points.map(p => `${p.x} ${p.y}`).join(' L ')}${closed ? ' Z' : ''}`
  let d = `M ${points[0].x} ${points[0].y}`
  for (let i = 1; i < points.length - 1; i++) {
    const mid = { x: (points[i].x + points[i + 1].x) / 2, y: (points[i].y + points[i + 1].y) / 2 }
    d += ` Q ${points[i].x} ${points[i].y} ${mid.x} ${mid.y}`
  }
  const last = points[points.length - 1]
  d += ` L ${last.x} ${last.y}`
  return d + (closed ? ' Z' : '')
}

function pointSegmentDistance(p: Point, a: Point, b: Point) {
  const length2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2
  if (!length2) return dist(p, a)
  const t = clamp(((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / length2, 0, 1)
  return dist(p, { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) })
}

export function hitShape(shape: Shape, p: Point, tolerance = 12) {
  const pts = shape.points
  if (pts.length < 2) return false
  if (shape.kind === 'circle') return Math.abs(dist(p, pts[0]) - dist(pts[0], pts[1])) < tolerance || (!!shape.fill && dist(p, pts[0]) < dist(pts[0], pts[1]))
  if (shape.kind === 'texture') {
    const x1 = Math.min(pts[0].x, pts[1].x), x2 = Math.max(pts[0].x, pts[1].x)
    const y1 = Math.min(pts[0].y, pts[1].y), y2 = Math.max(pts[0].y, pts[1].y)
    return p.x >= x1 && p.x <= x2 && p.y >= y1 && p.y <= y2
  }
  for (let i = 1; i < pts.length; i++) if (pointSegmentDistance(p, pts[i - 1], pts[i]) < tolerance) return true
  return shape.closed && pointSegmentDistance(p, pts[pts.length - 1], pts[0]) < tolerance
}

export function interiorAngle(vertex: Point, a: Point, b: Point) {
  const aa = angleDeg(vertex, a), bb = angleDeg(vertex, b)
  return Math.abs(((bb - aa + 540) % 360) - 180)
}

export function shapeSegments(shape: Shape) {
  const segments: { a: Point; b: Point }[] = []
  if (shape.kind === 'line' || shape.kind === 'path') {
    for (let i = 1; i < shape.points.length; i++) segments.push({ a: shape.points[i - 1], b: shape.points[i] })
    if (shape.closed && shape.points.length > 2) segments.push({ a: shape.points[shape.points.length - 1], b: shape.points[0] })
  }
  if (shape.kind === 'texture' && shape.points.length > 1) {
    const [pa, pb] = shape.points
    const x1 = Math.min(pa.x, pb.x), x2 = Math.max(pa.x, pb.x)
    const y1 = Math.min(pa.y, pb.y), y2 = Math.max(pa.y, pb.y)
    const step = shape.texture === 'dots' ? 20 : 16
    if (shape.texture === 'diagonal' || shape.texture === 'crosshatch') {
      for (let x = x1 - (y2 - y1); x < x2; x += step) {
        const xa = Math.max(x1, x), ya = y1 + Math.max(0, x1 - x)
        const xb = Math.min(x2, x + (y2 - y1)), yb = y1 + (xb - x)
        if (xb > xa) segments.push({ a: { x: xa, y: ya }, b: { x: xb, y: yb } })
      }
    }
    if (shape.texture === 'crosshatch') {
      for (let x = x1; x < x2 + (y2 - y1); x += step) {
        const xa = Math.max(x1, x - (y2 - y1)), ya = y1 + (x - xa)
        const xb = Math.min(x2, x), yb = y1 + (x - xb)
        if (xb > xa) segments.push({ a: { x: xa, y: ya }, b: { x: xb, y: yb } })
      }
    }
    if (shape.texture === 'waves') {
      for (let y = y1 + 8; y < y2; y += step) {
        let prev = { x: x1, y }
        for (let x = x1 + 4; x <= x2; x += 4) {
          const next = { x, y: y + Math.sin((x - x1) / 10) * 4 }
          segments.push({ a: prev, b: next }); prev = next
        }
      }
    }
  }
  return segments
}

export function bounds(points: Point[]) {
  const xs = points.map(p => p.x), ys = points.map(p => p.y)
  return { x1: Math.min(...xs), y1: Math.min(...ys), x2: Math.max(...xs), y2: Math.max(...ys) }
}
