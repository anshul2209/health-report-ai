import { useMemo } from 'react'
import type { AllData } from '../../types'
import { useAllTestData } from '../../hooks/useHealthData'
import { KEY_METRICS, HEALTH_SCORES } from '../../utils/metricGroups'
import { classifyStatus } from '../../utils/classify'
import { sortPointsByDate } from '../../utils/dateSort'
import { computeHealthScore } from '../../utils/healthScore'
import { CORE_TREND_MARKERS, DASHBOARD_SECTIONS } from '../../utils/dashboardConfig'
import TrendWidget from '../Trends/TrendWidget'
import HealthTodayCard from './HealthTodayCard'
import AlertCard from './AlertCard'
import HealthSignalsCategory from './HealthSignalsCategory'
import HealthStory from './HealthStory'

interface Props {
  data: AllData
  onNavigateToTrends?: () => void
}

function getDateRangeLabel(data: AllData): string {
  const years = Object.keys(data).filter(Boolean).sort()
  if (years.length === 0) return 'No data'
  if (years.length === 1) return years[0]
  return `${years[0]} – ${years[years.length - 1]}`
}

const MAX_ALERTS = 5
const MAX_KEY_TRENDS = 8

export default function Overview({ data, onNavigateToTrends }: Props) {
  const allTestData = useAllTestData(data)

  const trendableTestData = useMemo(() => {
    const out: Record<string, typeof allTestData[string]> = {}
    Object.entries(allTestData).forEach(([name, points]) => {
      if (points.length >= 2) out[name] = points
    })
    return out
  }, [allTestData])

  const dateRangeLabel = useMemo(() => getDateRangeLabel(data), [data])
  const years = useMemo(() => Object.keys(data).filter(Boolean).sort(), [data])
  const yearCount = years.length

  const healthScoreResults = useMemo(
    () => HEALTH_SCORES.map(def => computeHealthScore(def, allTestData)),
    [allTestData]
  )

  const { needsAttention, priorityAlerts } = useMemo(() => {
    const needsAttention: { name: string; status: 'high' | 'low'; value: number; unit: string; ref: string; points: typeof allTestData[string] }[] = []
    const names = Object.keys(trendableTestData).sort()

    names.forEach(name => {
      const points = trendableTestData[name]
      if (!points?.length) return
      const sorted = sortPointsByDate(points)
      const latest = sorted[sorted.length - 1]
      const status = classifyStatus(String(latest.value), latest.ref, '')
      if (status === 'high') {
        needsAttention.push({ name, status: 'high', value: latest.value, unit: latest.unit, ref: latest.ref, points })
      } else if (status === 'low') {
        needsAttention.push({ name, status: 'low', value: latest.value, unit: latest.unit, ref: latest.ref, points })
      }
    })

    const priorityAlerts = needsAttention.slice(0, MAX_ALERTS)
    return { needsAttention, priorityAlerts }
  }, [trendableTestData])

  const coreTrendNames = useMemo(() => {
    const list: string[] = []
    for (const name of CORE_TREND_MARKERS) {
      if (trendableTestData[name]?.length >= 2) list.push(name)
      if (list.length >= MAX_KEY_TRENDS) break
    }
    if (list.length < MAX_KEY_TRENDS) {
      KEY_METRICS.forEach(n => {
        if (list.length >= MAX_KEY_TRENDS) return
        if (trendableTestData[n]?.length >= 2 && !list.includes(n)) list.push(n)
      })
    }
    return list.slice(0, MAX_KEY_TRENDS)
  }, [trendableTestData])

  const handlePrint = () => {
    const keyList = KEY_METRICS.filter(n => trendableTestData[n]?.length >= 2).slice(0, 12)
    const keyRows = keyList.map(name => {
      const points = trendableTestData[name]
      const sorted = [...points].sort((a, b) => String(a.date).localeCompare(String(b.date)))
      const latest = sorted[sorted.length - 1]
      return { name, value: latest.value, unit: latest.unit, ref: latest.ref }
    })

    const win = window.open('', '_blank')
    if (!win) return
    win.document.write(`
      <!DOCTYPE html>
      <html><head><title>Lab trends summary</title>
      <style>
        body { font-family: system-ui, sans-serif; padding: 24px; color: #1a1a1a; font-size: 14px; max-width: 600px; }
        h2 { margin: 0 0 4px 0; font-size: 18px; }
        .daterange { color: #666; margin-bottom: 20px; font-size: 13px; }
        h3 { font-size: 14px; margin: 16px 0 8px 0; color: #333; }
        ul { margin: 0; padding-left: 20px; }
        li { margin: 6px 0; }
        .high { color: #c00; }
        .low { color: #b8860b; }
        table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 13px; }
        th, td { text-align: left; padding: 6px 8px; border-bottom: 1px solid #eee; }
        th { color: #666; font-weight: 600; }
        .footer { margin-top: 24px; font-size: 12px; color: #666; }
      </style>
      </head><body>
      <h2>Lab trends summary</h2>
      <p class="daterange">Data from lab reports: ${dateRangeLabel}</p>
      ${needsAttention.length > 0 ? `
      <h3>Needs attention</h3>
      <ul>${needsAttention.map(({ name, status, value, unit, ref }) =>
        `<li class="${status}">${name}: ${value} ${unit}${ref ? ` (Ref: ${ref})` : ''}</li>`
      ).join('')}</ul>` : ''}
      <h3>Key metrics (latest)</h3>
      <table><thead><tr><th>Metric</th><th>Value</th><th>Ref</th></tr></thead><tbody>
      ${keyRows.map(({ name, value, unit, ref }) =>
        `<tr><td>${name}</td><td>${value} ${unit}</td><td>${ref || '–'}</td></tr>`
      ).join('')}
      </tbody></table>
      <p class="footer">Data from lab reports · Not a substitute for medical advice</p>
      </body></html>`)
    win.document.close()
    win.focus()
    setTimeout(() => { win.print(); win.close() }, 250)
  }

  const trendableNames = Object.keys(trendableTestData).sort()

  if (trendableNames.length === 0) {
    return (
      <>
        <div className="page-header">
          <h2>Overview</h2>
          <p>Summary of your lab trends</p>
        </div>
        <div className="search-results">
          <div style={{ padding: 20, textAlign: 'center', color: 'var(--muted)', fontSize: 13 }}>
            No trend data yet. Add results from at least two different reports (or years) to see the summary.
          </div>
        </div>
      </>
    )
  }

  const scoresWithData = healthScoreResults.filter(r => r.metricsWithData > 0)

  return (
    <>
      <div className="page-header overview-v2-header">
        <div>
          <h2>Overview</h2>
          <p className="overview-v2-daterange">Data from lab reports: {dateRangeLabel}</p>
        </div>
        <button
          type="button"
          className="trends-print-btn"
          onClick={handlePrint}
          aria-label="Print summary for visit"
        >
          Print summary for visit
        </button>
      </div>

      {/* 1. Your Health Today */}
      {scoresWithData.length > 0 && (
        <section className="overview-v2-section overview-v2-health-today" aria-label="Your health today">
          <h3 className="overview-v2-section-title">Your health today</h3>
          <p className="overview-v2-section-intro">A simple summary of your key health areas. Higher scores mean more markers are in a healthy range.</p>
          <div className="overview-v2-health-today-grid">
            {scoresWithData.map(result => (
              <HealthTodayCard key={result.id} result={result} />
            ))}
          </div>
        </section>
      )}

      {/* 2. What Needs Attention (max 5) */}
      {priorityAlerts.length > 0 && (
        <section id="needs-attention" className="overview-v2-section overview-v2-alerts" aria-label="What needs attention">
          <h3 className="overview-v2-section-title">What needs attention</h3>
          <p className="overview-v2-section-intro">Up to 5 priority items to discuss with your doctor. Each includes a plain explanation and what may help.</p>
          <div className="overview-v2-alerts-grid">
            {priorityAlerts.map(alert => (
              <AlertCard key={alert.name} alert={alert} />
            ))}
          </div>
          {needsAttention.length > MAX_ALERTS && (
            <p className="overview-v2-more-alerts">
              {needsAttention.length - MAX_ALERTS} more marker{needsAttention.length - MAX_ALERTS !== 1 ? 's' : ''} need attention. <button type="button" className="overview-v2-link" onClick={onNavigateToTrends}>View full report</button>
            </p>
          )}
        </section>
      )}

      {/* 3. Key Trends (8 core markers) */}
      {coreTrendNames.length > 0 && (
        <section className="overview-v2-section overview-v2-key-trends" aria-label="Key trends">
          <h3 className="overview-v2-section-title">Key trends</h3>
          <p className="overview-v2-section-intro">Most important biomarkers over time. Improving and stable are good; worsening or above/below limit may need a conversation with your doctor.</p>
          <div className="overview-v2-key-trends-grid">
            {coreTrendNames.map(name => (
              <TrendWidget
                key={name}
                name={name}
                points={trendableTestData[name]}
              />
            ))}
          </div>
        </section>
      )}

      {/* 4. Health Signals (traffic light by category) */}
      <section className="overview-v2-section overview-v2-signals" aria-label="Health signals">
        <h3 className="overview-v2-section-title">Health signals</h3>
        <p className="overview-v2-section-intro">Green = in range, red = needs attention. Tap a category to see its markers.</p>
        <div className="overview-v2-signals-grid">
          {DASHBOARD_SECTIONS.map(section => (
            <HealthSignalsCategory
              key={section.key}
              section={section}
              allTestData={allTestData}
            />
          ))}
        </div>
      </section>

      {/* 5. Your Health Story */}
      <HealthStory
        trendableData={trendableTestData}
        metricNames={[...CORE_TREND_MARKERS, ...KEY_METRICS]}
        yearCount={yearCount}
      />

      {/* 6. Progressive disclosure: View full report */}
      <div className="overview-v2-footer-actions">
        <button
          type="button"
          className="overview-v2-btn-full-report"
          onClick={onNavigateToTrends}
        >
          View full report
        </button>
      </div>

      <p className="trends-data-source">
        Data from lab reports · {dateRangeLabel} · Not a substitute for medical advice
      </p>
    </>
  )
}
