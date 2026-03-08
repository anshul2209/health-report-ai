import type { TestDataPoint } from '../../hooks/useHealthData'
import { parseRefRange } from '../../utils/classify'
import { getTrendTakeawayKey } from '../../utils/trendTakeaway'
import { sortPointsByDate } from '../../utils/dateSort'
import { ALERT_EXPLANATIONS, WHAT_HELPS } from '../../utils/overviewCopy'
import { UP_IS_GOOD } from '../../utils/metricGroups'

interface AlertItem {
  name: string
  status: 'high' | 'low'
  value: number
  unit: string
  ref: string
  points: TestDataPoint[]
}

interface Props {
  alert: AlertItem
}

function formatValue(v: number): string {
  return Number.isInteger(v) ? String(v) : v.toFixed(1)
}

function getTrendLabel(alert: AlertItem): string | null {
  const points = sortPointsByDate(alert.points)
  if (points.length < 2) return null
  const latest = points[points.length - 1]
  const prev = points[points.length - 2]
  const upIsGood = UP_IS_GOOD.has(alert.name)
  const key = getTrendTakeawayKey(alert.status, latest.value, prev.value, upIsGood)
  if (key === 'degrading' || (alert.status === 'high' && latest.value > prev.value)) return '↑ Increasing over recent tests'
  if (key === 'improving' || (alert.status === 'low' && latest.value < prev.value)) return '↓ Improving over recent tests'
  return null
}

export default function AlertCard({ alert }: Props) {
  const explanation = ALERT_EXPLANATIONS[alert.name] ?? 'This value is outside the usual reference range. Discuss with your doctor.'
  const trendLabel = getTrendLabel(alert)
  const whatHelps = WHAT_HELPS[alert.name]
  const refRange = parseRefRange(alert.ref)
  const hasRef = refRange !== null
  const pct = hasRef && refRange[0] !== refRange[1]
    ? Math.max(0, Math.min(100, ((alert.value - refRange[0]) / (refRange[1] - refRange[0])) * 100))
    : null

  return (
    <div className={`overview-v2-alert-card overview-v2-alert-${alert.status}`}>
      <div className="overview-v2-alert-bar" aria-hidden />
      <div className="overview-v2-alert-content">
        <div className="overview-v2-alert-header">
          <span className="overview-v2-alert-name">{alert.name}</span>
          <span className="overview-v2-alert-value">
            {formatValue(alert.value)} {alert.unit}
            <span className="overview-v2-alert-badge">{alert.status === 'high' ? 'High' : 'Low'}</span>
          </span>
        </div>
        {alert.ref && (
          <p className="overview-v2-alert-ref">Reference range: {alert.ref}</p>
        )}
        {hasRef && pct !== null && (
          <div className="overview-v2-ref-bar-wrap" role="presentation" aria-hidden>
            <div className="overview-v2-ref-bar-track">
              <div
                className="overview-v2-ref-bar-marker"
                style={{ left: `${Math.max(0, Math.min(100, pct))}%` }}
              />
            </div>
          </div>
        )}
        <p className="overview-v2-alert-explanation">{explanation}</p>
        {trendLabel && (
          <p className="overview-v2-alert-trend">{trendLabel}</p>
        )}
        {whatHelps && whatHelps.length > 0 && (
          <div className="overview-v2-alert-what-helps">
            <span className="overview-v2-alert-what-helps-title">What may help:</span>
            <ul>
              {whatHelps.map((tip, i) => (
                <li key={i}>{tip}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}
