import type { StatusKey } from '../types'

export type TakeawayKey =
  | 'above_limit'
  | 'below_limit'
  | 'improving'
  | 'degrading'
  | 'stable'
  | 'in_range'
  | 'na'

/**
 * Returns a key for styling (color) based on takeaway.
 * above_limit=red, below_limit=amber, improving=green, degrading=red, stable=blue/muted, in_range=green, na=muted
 */
export function getTrendTakeawayKey(
  status: StatusKey,
  latestValue: number,
  prevValue: number | null,
  upIsGood: boolean
): TakeawayKey {
  if (status === 'high') return 'above_limit'
  if (status === 'low') return 'below_limit'
  if (status === 'na' || status === 'qualitative') return 'na'
  if (prevValue == null || prevValue === 0) return 'in_range'
  const diff = latestValue - prevValue
  const pct = Math.abs((diff / prevValue) * 100)
  if (pct <= 3) return 'stable'
  if (diff > 0) return upIsGood ? 'improving' : 'degrading'
  return upIsGood ? 'degrading' : 'improving'
}

/**
 * Returns a short, plain-language takeaway for a trend widget.
 * Used for layperson/doctor clarity (no medical advice).
 */
export function getTrendTakeaway(
  status: StatusKey,
  latestValue: number,
  prevValue: number | null,
  upIsGood: boolean
): string {
  if (status === 'high') return 'Above limit'
  if (status === 'low') return 'Below limit'
  if (status === 'na' || status === 'qualitative') return 'No reference range'
  if (prevValue == null || prevValue === 0) return 'In range'
  const diff = latestValue - prevValue
  const pct = Math.abs((diff / prevValue) * 100)
  if (pct <= 3) return 'Stable'
  if (diff > 0) return upIsGood ? 'Improving' : 'Degrading'
  return upIsGood ? 'Degrading' : 'Improving'
}
