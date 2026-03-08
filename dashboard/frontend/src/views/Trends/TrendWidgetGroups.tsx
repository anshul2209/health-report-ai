import { useState, useMemo } from 'react'
import type React from 'react'
import type { TestDataPoint } from '../../hooks/useHealthData'
import { METRIC_GROUPS, TEST_TO_GROUP } from '../../utils/metricGroups'
import { HEALTH_SIGNALS_LABELS } from '../../utils/overviewCopy'
import TrendWidget from './TrendWidget'

interface Props {
  allTestData: Record<string, TestDataPoint[]>
  searchQuery: string
  onClearSearch?: () => void
  columns?: 2 | 4
  collapsible?: boolean
  defaultExpandedCount?: number
}

export default function TrendWidgetGroups({
  allTestData,
  searchQuery,
  onClearSearch,
  columns = 4,
  collapsible = false,
  defaultExpandedCount = 2,
}: Props) {
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(() => {
    if (!collapsible) return new Set([...METRIC_GROUPS.map(g => g.key), 'other'])
    return new Set(METRIC_GROUPS.slice(0, defaultExpandedCount).map(g => g.key))
  })

  const toggleGroup = (key: string) => {
    setExpandedGroups(prev => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const allGroupKeys = useMemo(() => {
    const trendable = Object.keys(allTestData).filter(
      name => (allTestData[name]?.length ?? 0) >= 2
    )
    const keys = METRIC_GROUPS.map(g => g.key)
    if (trendable.some(name => !TEST_TO_GROUP[name])) keys.push('other')
    return keys
  }, [allTestData])

  const expandAll = () => setExpandedGroups(new Set(allGroupKeys))
  const collapseAll = () => setExpandedGroups(new Set())

  const q = searchQuery.toLowerCase().trim()
  const hasSearch = q.length > 0

  const trendableNames = Object.keys(allTestData).filter(
    name => (allTestData[name]?.length ?? 0) >= 2
  )

  const matchesSearch = (name: string) => !hasSearch || name.toLowerCase().includes(q)

  const sections: React.ReactElement[] = []

  METRIC_GROUPS.forEach(group => {
    const tests = group.tests.filter(
      name => allTestData[name]?.length >= 2 && matchesSearch(name)
    )
    if (tests.length === 0) return

    const isExpanded = expandedGroups.has(group.key)

    const sectionLabel = HEALTH_SIGNALS_LABELS[group.key] ?? group.label

    sections.push(
      <section key={group.key} className={`trend-widget-group trend-widget-group-v2 ${collapsible ? 'trend-widget-group-collapsible' : ''}`}>
        <h3
          className="trend-widget-group-title"
          {...(collapsible && {
            role: 'button',
            tabIndex: 0,
            'aria-expanded': isExpanded,
            onClick: () => toggleGroup(group.key),
            onKeyDown: (e: React.KeyboardEvent) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                toggleGroup(group.key)
              }
            },
          })}
        >
          <span className="trend-widget-group-icon" aria-hidden>{group.icon}</span>
          {sectionLabel}
          {collapsible && (
            <span className="trend-widget-group-chevron" aria-hidden>
              {isExpanded ? '▼' : '▶'}
            </span>
          )}
        </h3>
        {(!collapsible || isExpanded) && (
          <div className="trend-widget-grid">
            {tests.map(name => (
              <TrendWidget
                key={name}
                name={name}
                points={allTestData[name]}
              />
            ))}
          </div>
        )}
      </section>
    )
  })

  const other = trendableNames.filter(
    name => !TEST_TO_GROUP[name] && matchesSearch(name)
  )
  if (other.length > 0) {
    const isExpanded = expandedGroups.has('other')
    sections.push(
      <section key="other" className={`trend-widget-group trend-widget-group-v2 ${collapsible ? 'trend-widget-group-collapsible' : ''}`}>
        <h3
          className="trend-widget-group-title"
          {...(collapsible && {
            role: 'button',
            tabIndex: 0,
            'aria-expanded': isExpanded,
            onClick: () => toggleGroup('other'),
            onKeyDown: (e: React.KeyboardEvent) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                toggleGroup('other')
              }
            },
          })}
        >
          <span className="trend-widget-group-icon" aria-hidden>📊</span>
          Other markers
          {collapsible && (
            <span className="trend-widget-group-chevron" aria-hidden>
              {isExpanded ? '▼' : '▶'}
            </span>
          )}
        </h3>
        {(!collapsible || isExpanded) && (
          <div className="trend-widget-grid">
            {other.map(name => (
              <TrendWidget
                key={name}
                name={name}
                points={allTestData[name]}
              />
            ))}
          </div>
        )}
      </section>
    )
  }

  return (
    <div className={`trend-widget-groups trend-widget-cols-${columns}`}>
      {sections.length > 0 && (
        <div className="trend-expand-collapse" role="group" aria-label="Expand or collapse sections">
          <button
            type="button"
            className="trend-expand-collapse-btn"
            onClick={expandAll}
            aria-label="Expand all categories"
          >
            Expand all
          </button>
          <button
            type="button"
            className="trend-expand-collapse-btn"
            onClick={collapseAll}
            aria-label="Collapse all categories"
          >
            Collapse all
          </button>
        </div>
      )}
      {sections.length > 0 ? (
        sections
      ) : (
        <div className="trend-empty-state">
          <span className="trend-empty-icon" aria-hidden>🔍</span>
          <p className="trend-empty-title">
            {hasSearch ? 'No metrics match your search' : 'No trend data yet'}
          </p>
          <p className="trend-empty-hint">
            {hasSearch
              ? 'Try a different term or clear the search to see all metrics.'
              : 'Add results from at least two different reports (or years) to see trends.'}
          </p>
          {hasSearch && onClearSearch && (
            <button
              type="button"
              className="trend-empty-clear-btn"
              onClick={onClearSearch}
            >
              Clear search
            </button>
          )}
        </div>
      )}
    </div>
  )
}
