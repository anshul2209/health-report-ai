import { useState } from 'react'
import type { TestDataPoint } from '../../hooks/useHealthData'
import { classifyStatus } from '../../utils/classify'
import { sortPointsByDate } from '../../utils/dateSort'
import { HEALTH_SIGNALS_LABELS } from '../../utils/overviewCopy'

interface Section {
  key: string
  icon: string
  label: string
  tests: string[]
}

interface Props {
  section: Section
  allTestData: Record<string, TestDataPoint[]>
}

function formatValue(v: number): string {
  return Number.isInteger(v) ? String(v) : v.toFixed(1)
}

export default function HealthSignalsCategory({ section, allTestData }: Props) {
  const [expanded, setExpanded] = useState(false)
  const testsWithData = section.tests.filter(name => allTestData[name]?.length > 0)
  if (testsWithData.length === 0) return null

  let status: 'green' | 'yellow' | 'red' = 'green'
  const markers: { name: string; value: number; unit: string; ref: string; status: 'normal' | 'high' | 'low' }[] = []
  testsWithData.forEach(name => {
    const points = allTestData[name]
    const sorted = sortPointsByDate(points)
    const latest = sorted[sorted.length - 1]
    const s = classifyStatus(String(latest.value), latest.ref, '')
    if (s === 'high' || s === 'low') status = 'red'
    else if (s === 'na' && status === 'green') status = 'yellow'
    markers.push({
      name,
      value: latest.value,
      unit: latest.unit,
      ref: latest.ref,
      status: s === 'high' ? 'high' : s === 'low' ? 'low' : 'normal',
    })
  })

  const label = HEALTH_SIGNALS_LABELS[section.key] ?? section.label

  return (
    <div className={`overview-v2-signals-category overview-v2-signals-${status}`}>
      <button
        type="button"
        className="overview-v2-signals-header"
        onClick={() => setExpanded(e => !e)}
        aria-expanded={expanded}
      >
        <span className="overview-v2-signals-dot" aria-hidden />
        <span className="overview-v2-signals-icon">{section.icon}</span>
        <span className="overview-v2-signals-label">{label}</span>
        <span className="overview-v2-signals-chevron">{expanded ? '▼' : '▶'}</span>
      </button>
      {expanded && (
        <ul className="overview-v2-signals-list">
          {markers.map(m => (
            <li key={m.name} className={`overview-v2-signals-marker overview-v2-marker-${m.status}`}>
              <span className="overview-v2-signals-marker-name">{m.name}</span>
              <span className="overview-v2-signals-marker-value">
                {formatValue(m.value)} {m.unit}
                {m.ref && <span className="overview-v2-signals-marker-ref"> · Ref: {m.ref}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
