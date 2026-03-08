import type { TestDataPoint } from '../../hooks/useHealthData'
import { classifyStatus, parseRefRange } from '../../utils/classify'
import { UP_IS_GOOD, METRIC_ONE_LINERS } from '../../utils/metricGroups'
import { getTrendTakeaway, getTrendTakeawayKey } from '../../utils/trendTakeaway'
import { onePointPerYear, sortPointsByDate } from '../../utils/dateSort'

const SPARKLINE_WIDTH = 280
const SPARKLINE_HEIGHT = 72
const PAD = 6
const PAD_X = 26
const PAD_TOP = 18
const CHART_HEIGHT = SPARKLINE_HEIGHT - PAD_TOP - PAD
const REF_LABEL_MARGIN = 8

function formatPointValue(v: number): string {
  return Number.isInteger(v) ? String(v) : v.toFixed(1)
}

interface Props {
  name: string
  points: TestDataPoint[]
}

function YearOnYearChart({ points, refRange }: { points: TestDataPoint[]; refRange: [number, number] | null }) {
  const chartPoints = onePointPerYear(points)
  if (chartPoints.length < 1) return null

  const values = chartPoints.map(p => p.value)
  const dataMin = Math.min(...values)
  const dataMax = Math.max(...values)
  const refMin = refRange ? refRange[0] : dataMin
  const refMax = refRange ? refRange[1] : dataMax
  const min = Math.min(dataMin, refMin)
  const max = Math.max(dataMax, refMax)
  const range = max - min || 1
  const w = SPARKLINE_WIDTH - PAD_X * 2
  const h = CHART_HEIGHT

  const x = (i: number) =>
    chartPoints.length > 1 ? PAD_X + (i / (chartPoints.length - 1)) * w : PAD_X + w / 2
  const y = (v: number) => PAD_TOP + h - ((v - min) / range) * h

  const d = chartPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${x(i)} ${y(p.value)}`).join(' ')

  const xStart = PAD_X
  const xEnd = SPARKLINE_WIDTH - PAD_X
  const xRefLeft = PAD_X - REF_LABEL_MARGIN
  const xRefRight = SPARKLINE_WIDTH - PAD_X + REF_LABEL_MARGIN

  return (
    <div className="trend-widget-chart">
      <svg
        className="trend-widget-sparkline"
        viewBox={`0 0 ${SPARKLINE_WIDTH} ${SPARKLINE_HEIGHT}`}
        preserveAspectRatio="none"
        style={{ overflow: 'visible' }}
        aria-hidden
      >
        {/* Reference range: lower limit (dotted) */}
        {refRange && (
          <>
            <line
              x1={xStart}
              y1={y(refRange[0])}
              x2={xEnd}
              y2={y(refRange[0])}
              className="trend-widget-ref-line trend-widget-ref-low"
              strokeDasharray="4 3"
            />
            <line
              x1={xStart}
              y1={y(refRange[1])}
              x2={xEnd}
              y2={y(refRange[1])}
              className="trend-widget-ref-line trend-widget-ref-high"
              strokeDasharray="4 3"
            />
            <text
              x={xRefLeft}
              y={y(refRange[0])}
              textAnchor="end"
              dominantBaseline="middle"
              className="trend-widget-ref-value trend-widget-ref-low"
            >
              {formatPointValue(refRange[0])}
            </text>
            <text
              x={xRefRight}
              y={y(refRange[1])}
              textAnchor="start"
              dominantBaseline="middle"
              className="trend-widget-ref-value trend-widget-ref-high"
            >
              {formatPointValue(refRange[1])}
            </text>
          </>
        )}
        <path
          d={d}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {chartPoints.map((p, i) => {
          const cx = x(i)
          const cy = y(p.value)
          return (
            <g key={p.year}>
              <circle
                cx={cx}
                cy={cy}
                r={3.5}
                fill="var(--bg)"
                stroke="var(--accent)"
                strokeWidth="1.5"
              />
              <text
                x={cx}
                y={cy - 7}
                textAnchor="middle"
                dominantBaseline="auto"
                className="trend-widget-point-value"
              >
                {formatPointValue(p.value)}
              </text>
            </g>
          )
        })}
      </svg>
      <div className="trend-widget-years" aria-hidden>
        {chartPoints.map(p => (
          <span key={p.year} className="trend-widget-year">
            {p.year}
          </span>
        ))}
      </div>
    </div>
  )
}

export default function TrendWidget({ name, points }: Props) {
  const sorted = sortPointsByDate(points)
  const latest = sorted[sorted.length - 1]
  const prev = sorted.length > 1 ? sorted[sorted.length - 2] : null

  const chartPoints = onePointPerYear(points)
  const years = [...new Set(points.map(p => p.year))].sort().join(', ')
  // Use earliest year's reference range for band and status so the trend uses one consistent range across labs
  const refRange = chartPoints.length ? parseRefRange(chartPoints[0].ref) : null
  const statusRef = chartPoints[0]?.ref ?? latest.ref
  const status = classifyStatus(String(latest.value), statusRef, '')
  const takeaway = getTrendTakeaway(status, latest.value, prev?.value ?? null, UP_IS_GOOD.has(name))
  const takeawayKey = getTrendTakeawayKey(status, latest.value, prev?.value ?? null, UP_IS_GOOD.has(name))

  return (
    <div
      className="trend-widget"
      title={`${name} · ${years}`}
    >
      <div className="trend-widget-tooltip" role="tooltip">
        <div className="trend-widget-tooltip-name">{name}</div>
        {latest.ref && (
          <div className="trend-widget-tooltip-ref">Ref: {latest.ref}</div>
        )}
        <div className="trend-widget-tooltip-table">
          {chartPoints.map(p => (
            <div key={p.year} className="trend-widget-tooltip-row">
              <span>{p.year}</span>
              <span>{formatPointValue(p.value)} {latest.unit}</span>
            </div>
          ))}
        </div>
      </div>
      <span className={`trend-widget-dot ${status === 'qualitative' ? 'na' : status}`} />
      <div className="trend-widget-sparkline-wrap">
        <YearOnYearChart points={points} refRange={refRange} />
      </div>
      <span className="trend-widget-name">{name}</span>
      <span className={`trend-widget-takeaway trend-widget-takeaway-${takeawayKey}`}>{takeaway}</span>
      {METRIC_ONE_LINERS[name] && (
        <span className="trend-widget-oneliner">{METRIC_ONE_LINERS[name]}</span>
      )}
    </div>
  )
}
