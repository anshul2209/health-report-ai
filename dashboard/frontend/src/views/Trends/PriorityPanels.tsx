import type { TestDataPoint } from '../../hooks/useHealthData'
import { METRIC_GROUPS, TEST_TO_GROUP } from '../../utils/metricGroups'
import MetricRow from './MetricRow'

interface Props {
  allTestData: Record<string, TestDataPoint[]>
  onSelectTest: (name: string) => void
}

export default function PriorityPanels({ allTestData, onSelectTest }: Props) {
  const allNames = Object.keys(allTestData)

  return (
    <div className="priority-panels">
      {METRIC_GROUPS.map(group => {
        const tests = group.tests.filter(name => {
          const pts = allTestData[name]
          return pts && pts.length > 0
        })
        if (tests.length === 0) return null

        return (
          <div key={group.key} className="priority-panel">
            <div className="priority-panel-header">
              <span className="priority-panel-icon">{group.icon}</span>
              <span className="priority-panel-title">{group.label}</span>
            </div>
            <div className="metric-rows">
              {tests.map(name => (
                <MetricRow
                  key={name}
                  name={name}
                  points={allTestData[name]}
                  onSelect={onSelectTest}
                />
              ))}
            </div>
          </div>
        )
      })}
      {(() => {
        const other = allNames.filter(name => !TEST_TO_GROUP[name])
        if (other.length === 0) return null
        return (
          <div key="other" className="priority-panel">
            <div className="priority-panel-header">
              <span className="priority-panel-icon">📊</span>
              <span className="priority-panel-title">Other</span>
            </div>
            <div className="metric-rows">
              {other.map(name => (
                <MetricRow
                  key={name}
                  name={name}
                  points={allTestData[name]}
                  onSelect={onSelectTest}
                />
              ))}
            </div>
          </div>
        )
      })()}
    </div>
  )
}
