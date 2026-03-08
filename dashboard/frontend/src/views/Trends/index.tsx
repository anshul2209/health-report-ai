import { useState, useMemo } from 'react'
import type { AllData } from '../../types'
import { useAllTestData } from '../../hooks/useHealthData'
import TrendWidgetGroups from './TrendWidgetGroups'

interface Props {
  data: AllData
}

function getDateRangeLabel(data: AllData): string {
  const years = Object.keys(data).filter(Boolean).sort()
  if (years.length === 0) return 'No data'
  if (years.length === 1) return years[0]
  return `${years[0]} – ${years[years.length - 1]}`
}

export default function Trends({ data }: Props) {
  const allTestData = useAllTestData(data)
  const [search, setSearch] = useState('')
  const [columns, setColumns] = useState<2 | 4>(4)

  const dateRangeLabel = useMemo(() => getDateRangeLabel(data), [data])

  const trendableTestData = useMemo(() => {
    const out: Record<string, typeof allTestData[string]> = {}
    Object.entries(allTestData).forEach(([name, points]) => {
      if (points.length >= 2) out[name] = points
    })
    return out
  }, [allTestData])

  const trendableNames = useMemo(() => Object.keys(trendableTestData).sort(), [trendableTestData])

  return (
    <>
      <div className="trends-v2-header page-header">
        <div>
          <h2>Trends</h2>
          <p className="trends-v2-daterange">Data from lab reports: {dateRangeLabel}</p>
        </div>
      </div>

      <p className="trends-v2-intro">
        See how your markers change over time. Each card shows a short trend and whether the latest change is improving, stable, or worsening. Green = moving in a good direction; red = above or below the usual range or worsening.
      </p>

      <div className="trends-v2-legend" role="figure" aria-label="How to read status badges">
        <span className="trends-v2-legend-title">Status badges:</span>
        <span className="trends-v2-legend-item"><span className="trends-v2-legend-dot improving" /> Improving</span>
        <span className="trends-v2-legend-item"><span className="trends-v2-legend-dot stable" /> Stable</span>
        <span className="trends-v2-legend-item"><span className="trends-v2-legend-dot degrading" /> Worsening</span>
        <span className="trends-v2-legend-item"><span className="trends-v2-legend-dot above" /> Above limit</span>
        <span className="trends-v2-legend-item"><span className="trends-v2-legend-dot below" /> Below limit</span>
      </div>

      <div className="trend-search-row">
        <div className="trend-search-wrap">
          <span className="search-icon" aria-hidden>🔍</span>
          <input
            type="text"
            placeholder="Search by name (e.g. cholesterol, vitamin D, liver…)"
            value={search}
            onChange={e => setSearch(e.target.value)}
            aria-label="Search metrics by name"
          />
          {search.length > 0 && (
            <button
              type="button"
              className="trend-search-clear"
              onClick={() => setSearch('')}
              aria-label="Clear search"
            >
              ×
            </button>
          )}
        </div>
        <div className="trend-column-toggle" role="group" aria-label="Widgets per row">
          <span className="trend-column-label">Layout</span>
          <button
            type="button"
            className={`trend-column-btn ${columns === 2 ? 'active' : ''}`}
            onClick={() => setColumns(2)}
            aria-pressed={columns === 2}
            title="2 widgets per row"
          >
            <span className="trend-column-icon" aria-hidden>
              <span /><span />
            </span>
            <span>2 per row</span>
          </button>
          <button
            type="button"
            className={`trend-column-btn ${columns === 4 ? 'active' : ''}`}
            onClick={() => setColumns(4)}
            aria-pressed={columns === 4}
            title="4 widgets per row"
          >
            <span className="trend-column-icon" aria-hidden>
              <span /><span /><span /><span />
            </span>
            <span>4 per row</span>
          </button>
        </div>
      </div>

      {trendableNames.length === 0 ? (
        <div className="trends-v2-empty search-results">
          <span className="trend-empty-icon" aria-hidden>📈</span>
          <p className="trend-empty-title">No trend data yet</p>
          <p className="trend-empty-hint">
            Add results from at least two different reports (or years) to see trends over time.
          </p>
        </div>
      ) : (
        <TrendWidgetGroups
          allTestData={trendableTestData}
          searchQuery={search}
          onClearSearch={() => setSearch('')}
          columns={columns}
          collapsible={true}
          defaultExpandedCount={2}
        />
      )}
    </>
  )
}
