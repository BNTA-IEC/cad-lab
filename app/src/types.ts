export type Point = { x: number; y: number }
export type Unit = 'mm' | 'cm' | 'in' | 'px'
export type Tool = 'select' | 'line' | 'draw' | 'rect' | 'circle' | 'ellipse' | 'bezier' | 'polyline' | 'angle' | 'eraser' | 'texture' | 'pan'
export type ShapeKind = 'line' | 'path' | 'rect' | 'circle' | 'ellipse' | 'bezier' | 'polyline' | 'angle' | 'texture'
export type Brush = 'pencil' | 'pen' | 'marker' | 'crayon' | 'watercolor'
export type TextureKind = 'diagonal' | 'crosshatch' | 'dots' | 'waves'
export type Grade = 'Primary' | 'Middle' | 'High'

export type Shape = {
  id: string
  kind: ShapeKind
  points: Point[]
  color: string
  width: number
  hardness: number
  opacity: number
  brush: Brush
  layerId: string
  fill?: string
  closed?: boolean
  texture?: TextureKind
  visible?: boolean
  groupId?: string
}

export type Layer = {
  id: string
  name: string
  color: string
  visible: boolean
  locked: boolean
}

export type Project = {
  name: string
  grade: Grade
  shapes: Shape[]
  layers: Layer[]
  activeLayer: string
  unit?: Unit
  widthMm?: number
  heightMm?: number
}

export const CANVAS = { width: 800, height: 500, pxPerMm: 4 }
export const projectWidth = (project: Project) => project.widthMm ?? CANVAS.width / CANVAS.pxPerMm
export const projectHeight = (project: Project) => project.heightMm ?? CANVAS.height / CANVAS.pxPerMm
