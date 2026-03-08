import type { HealthScoreResult } from '../../utils/healthScore'
import { getHealthTodayStatus, getHealthTodaySummary, HEALTH_TODAY_LABELS } from '../../utils/overviewCopy'

const ICONS: Record<string, string> = {
  'cardiovascular-risk': '🫀',
  metabolic: '🍬',
  deficiency: '💊',
  'organ-health': '🫁',
}

interface Props {
  result: HealthScoreResult
}

export default function HealthTodayCard({ result }: Props) {
  const title = HEALTH_TODAY_LABELS[result.id] ?? result.label
  const status = getHealthTodayStatus(result)
  const summary = getHealthTodaySummary(result)
  const icon = ICONS[result.id] ?? '📊'

  return (
    <div
      className={`overview-v2-health-today-card overview-v2-band-${result.band}`}
      aria-label={`${title}: ${result.score}%, ${status}`}
    >
      <div className="overview-v2-health-today-bar" style={{ width: `${result.score}%` }} aria-hidden />
      <div className="overview-v2-health-today-content">
        <span className="overview-v2-health-today-icon" aria-hidden>{icon}</span>
        <span className="overview-v2-health-today-value">{result.score}%</span>
        <span className="overview-v2-health-today-title">{title}</span>
        <span className="overview-v2-health-today-status">{status}</span>
        <p className="overview-v2-health-today-summary">{summary}</p>
      </div>
    </div>
  )
}
