import type { TestDataPoint } from '../hooks/useHealthData'
import type { HealthScoreDef } from './dashboardConfig'
import { classifyStatus } from './classify'
import { sortPointsByDate } from './dateSort'

export interface HealthScoreResult {
  id: string
  label: string
  description: string
  /** Short one-liner for the card */
  oneLiner: string
  /** 0–100: percentage of component metrics (with data) that are in range */
  score: number
  /** Number of component metrics that have at least one data point */
  metricsWithData: number
  /** Total component metrics used for this score */
  totalMetrics: number
  /** 'good' | 'fair' | 'attention' based on score bands */
  band: 'good' | 'fair' | 'attention'
  /** Display names of metrics that have data but are above/below range (for "what to focus on") */
  outOfRangeNames: string[]
}

/**
 * Compute a composite health score from the latest value of each component metric.
 * Score = % of component metrics (that have data) which are in reference range.
 */
export function computeHealthScore(
  def: HealthScoreDef,
  allTestData: Record<string, TestDataPoint[]>
): HealthScoreResult {
  let inRange = 0
  let withData = 0
  const outOfRangeNames: string[] = []
  const totalMetrics = def.metrics.length

  for (const name of def.metrics) {
    const points = allTestData[name]
    if (!points?.length) continue
    withData++
    const sorted = sortPointsByDate(points)
    const latest = sorted[sorted.length - 1]
    const status = classifyStatus(String(latest.value), latest.ref, '')
    if (status === 'normal') inRange++
    else if (status === 'high' || status === 'low') outOfRangeNames.push(name)
  }

  const score = withData === 0 ? 0 : Math.round((inRange / withData) * 100)
  const band: HealthScoreResult['band'] =
    score >= 80 ? 'good' : score >= 50 ? 'fair' : 'attention'

  return {
    id: def.id,
    label: def.label,
    description: def.description,
    oneLiner: def.oneLiner,
    score,
    metricsWithData: withData,
    totalMetrics,
    band,
    outOfRangeNames,
  }
}
