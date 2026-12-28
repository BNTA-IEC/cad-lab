import type { Unit } from '../types'

export const MM_PER_INCH = 25.4
export const PX_PER_INCH = 96
export function fromMm(value: number, unit: Unit) {
  if (unit === 'cm') return value / 10
  if (unit === 'in') return value / MM_PER_INCH
  if (unit === 'px') return value / MM_PER_INCH * PX_PER_INCH
  return value
}
export function toMm(value: number, unit: Unit) {
  if (unit === 'cm') return value * 10
  if (unit === 'in') return value * MM_PER_INCH
  if (unit === 'px') return value / PX_PER_INCH * MM_PER_INCH
  return value
}
export const unitName = (unit: Unit) => ({ mm: 'Millimetres', cm: 'Centimetres', in: 'Inches', px: 'Pixels' })[unit]
