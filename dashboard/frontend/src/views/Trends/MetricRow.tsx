import type { TestDataPoint } from '../../hooks/useHealthData'
import { classifyStatus } from '../../utils/classify'
import { sortPointsByDate } from '../../utils/dateSort'
import { UP_IS_GOOD } from '../../utils/metricGroups'

interface Props {
  name: string
  points: TestDataPoint[]
  onSelect: (name: string) => void
}

export default function MetricRow({ name, points, onSelect }: Props) {
  const sorted = sortPointsByDate(points)
  const latest = sorted[sorted.length - 1]
  const prev   = sorted.length > 1 ? sorted[sorted.length - 2] : null

  const status   = classifyStatus(String(latest.value), latest.ref, '')
  const valColor = status === 'high' ? 'var(--red)' : status === 'low' ? 'var(--yellow)' : 'var(--green)'

  let trendArrow = ''
  let trendClass = 'flat'
  if (prev) {
    const diff = latest.value - prev.value
    const pct  = Math.abs(diff / prev.value * 100)
    if (pct > 3) {
      trendArrow = diff > 0 ? `↑ ${pct.toFixed(0)}%` : `↓ ${pct.toFixed(0)}%`
      const upGood = UP_IS_GOOD.has(name)
      trendClass = diff > 0 ? (upGood ? 'down' : 'up') : (upGood ? 'up' : 'down')
    }
  }

  const shortName = name.length > 32 ? name.slice(0, 30) + '…' : name
  const yearsAvail = [...new Set(points.map(p => p.year))].sort().join(', ')

  return (
    <div
      className="metric-row"
      title={`${name} · Available: ${yearsAvail}`}
      onClick={() => onSelect(name)}
    >
      <span className={`metric-dot ${status === 'qualitative' ? 'na' : status}`} />
      <span className="metric-name">{shortName}</span>
      <span className="metric-vals">
        <span className="metric-latest" style={{ color: valColor }}>{latest.value}</span>
        <span className="metric-unit">{latest.unit}</span>
        {trendArrow && (
          <span className={`metric-trend ${trendClass}`}>{trendArrow}</span>
        )}
      </span>
    </div>
  )
}
