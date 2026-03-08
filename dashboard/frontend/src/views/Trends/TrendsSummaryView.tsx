import type { TestDataPoint } from '../../hooks/useHealthData'
import { classifyStatus } from '../../utils/classify'
import { KEY_METRICS, METRIC_ONE_LINERS } from '../../utils/metricGroups'
import { sortPointsByDate } from '../../utils/dateSort'
import TrendWidget from './TrendWidget'

interface Props {
  allTestData: Record<string, TestDataPoint[]>
  dateRangeLabel: string
  onPrint: () => void
}

export default function TrendsSummaryView({
  allTestData,
  dateRangeLabel,
  onPrint,
}: Props) {
  const trendableNames = Object.keys(allTestData).filter(
    name => (allTestData[name]?.length ?? 0) >= 2
  )

  const needsAttention: { name: string; status: string; value: number; unit: string; ref: string }[] = []
  trendableNames.forEach(name => {
    const points = allTestData[name]
    if (!points?.length) return
    const sorted = sortPointsByDate(points)
    const latest = sorted[sorted.length - 1]
    const status = classifyStatus(String(latest.value), latest.ref, '')
    if (status === 'high' || status === 'low') {
      needsAttention.push({
        name,
        status,
        value: latest.value,
        unit: latest.unit,
        ref: latest.ref,
      })
    }
  })

  const keyMetrics = KEY_METRICS.filter(
    name => allTestData[name]?.length >= 2
  ).slice(0, 12)

  const inRangeCount = trendableNames.length - needsAttention.length

  return (
    <div className="trends-summary">
      <div className="trends-summary-strip" role="status">
        <span className="trends-summary-strip-in">
          {inRangeCount} in range
        </span>
        {needsAttention.length > 0 && (
          <span className="trends-summary-strip-review">
            {needsAttention.length} need review
          </span>
        )}
      </div>

      {needsAttention.length > 0 && (
        <section className="trends-needs-attention" aria-label="Metrics needing review">
          <h3 className="trends-needs-attention-title">Needs attention</h3>
          <ul className="trends-needs-attention-list">
            {needsAttention.map(({ name, status, value, unit, ref }) => (
              <li key={name} className={`trends-needs-attention-item trends-needs-attention-${status}`}>
                <div className="trends-needs-attention-row">
                  <span className="trends-needs-attention-name">{name}</span>
                  <span className="trends-needs-attention-value">
                    {value} {unit}
                    {ref && (
                      <span className="trends-needs-attention-ref"> (Ref: {ref})</span>
                    )}
                  </span>
                </div>
                {METRIC_ONE_LINERS[name] && (
                  <span className="trends-needs-attention-oneliner">{METRIC_ONE_LINERS[name]}</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="trends-for-doctor" aria-label="Summary for your doctor">
        <div className="trends-for-doctor-header">
          <h3 className="trends-for-doctor-title">For your doctor</h3>
          <p className="trends-for-doctor-daterange">Data from lab reports: {dateRangeLabel}</p>
          <button
            type="button"
            className="trends-print-btn"
            onClick={onPrint}
            aria-label="Print summary for visit"
          >
            Print summary for visit
          </button>
        </div>
        <div className="trends-key-metrics-grid">
          {keyMetrics.map(name => (
            <TrendWidget
              key={name}
              name={name}
              points={allTestData[name]}
            />
          ))}
        </div>
      </section>

      <p className="trends-data-source">
        Data from lab reports · {dateRangeLabel} · Not a substitute for medical advice
      </p>
    </div>
  )
}
