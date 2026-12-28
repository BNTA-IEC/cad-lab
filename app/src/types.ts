export type Point = { x: number; y: number }
export type Tool = 'select' | 'line' | 'draw' | 'circle' | 'angle' | 'eraser' | 'texture'
export type ShapeKind = 'line' | 'path' | 'circle' | 'angle' | 'texture'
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
}

export const CANVAS = { width: 800, height: 500, pxPerMm: 4 }
