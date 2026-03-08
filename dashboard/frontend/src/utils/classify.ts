import type { StatusKey } from '../types'

export function parseRefRange(ref: string | undefined | null): [number, number] | null {
  if (!ref) return null
  const m = ref.match(/([\d.]+)\s*[-–]\s*([\d.]+)/)
  if (m) return [parseFloat(m[1]), parseFloat(m[2])]
  const lt = ref.match(/^[<≤]\s*([\d.]+)/)
  if (lt) return [0, parseFloat(lt[1])]
  const gt = ref.match(/^[>≥]\s*([\d.]+)/)
  if (gt) return [parseFloat(gt[1]), parseFloat(gt[1]) * 2]
  return null
}

export function classifyStatus(
  value: string | undefined,
  referenceRange: string | undefined,
  statusFlag: string | undefined,
): StatusKey {
  if (statusFlag && statusFlag.trim() !== '') {
    const s = statusFlag.toLowerCase().trim()
    if (s === 'h' || s === 'high' || s === 'abnormal') return 'high'
    if (s === 'l' || s === 'low') return 'low'
    if (s === 'n' || s === 'normal') return 'normal'
  }
  const val = value ? value.trim() : ''
  if (!val || isNaN(parseFloat(val))) return 'qualitative'
  const range = parseRefRange(referenceRange)
  if (!range) return 'na'
  const fval = parseFloat(val)
  if (fval < range[0]) return 'low'
  if (fval > range[1]) return 'high'
  return 'normal'
}
