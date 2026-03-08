import { useState, useEffect, useMemo } from 'react'
import type { AllData, StatusKey } from '../types'
import YearTabs from '../components/YearTabs'
import StatusBadge from '../components/StatusBadge'
import { getYearTests } from '../hooks/useHealthData'
import { classifyStatus } from '../utils/classify'

interface Props {
  data: AllData
  years: string[]
  activeYear: string
  onYearChange: (year: string) => void
  jumpStatus: StatusKey | null
  onJumpConsumed: () => void
}

const STATUS_OPTIONS: { key: StatusKey | 'all'; label: string }[] = [
  { key: 'all',    label: 'All' },
  { key: 'normal', label: 'Normal' },
  { key: 'high',   label: 'High' },
  { key: 'low',    label: 'Low' },
]

export default function AllTests({ data, years, activeYear, onYearChange, jumpStatus, onJumpConsumed }: Props) {
  const [activeStatus, setActiveStatus] = useState<StatusKey | 'all'>('all')
  const [activeSection, setActiveSection] = useState('All')

  // Consume jump request from parent (defer setState to avoid synchronous setState in effect)
  useEffect(() => {
    if (jumpStatus) {
      queueMicrotask(() => {
        setActiveStatus(jumpStatus)
        setActiveSection('All')
        onJumpConsumed()
      })
    }
  }, [jumpStatus]) // eslint-disable-line

  // Reset section filter when year changes (defer setState to avoid synchronous setState in effect)
  useEffect(() => {
    queueMicrotask(() => setActiveSection('All'))
  }, [activeYear])

  const tests = getYearTests(data, activeYear)

  const sections = useMemo(
    () => ['All', ...new Set(tests.map(t => t.section).filter(Boolean))].sort(),
    [tests],
  )

  const filtered = useMemo(() => {
    let result = activeSection === 'All' ? tests : tests.filter(t => t.section === activeSection)
    if (activeStatus !== 'all') {
      result = result.filter(t => classifyStatus(t.value, t.reference_range, t.status) === activeStatus)
    }
    return result
  }, [tests, activeSection, activeStatus])

  return (
    <>
      <div className="page-header">
        <h2>All Tests</h2>
        <p>Browse every extracted test result</p>
      </div>

      <YearTabs years={years} activeYear={activeYear} onSelect={onYearChange} />

      <div className="status-pills">
        {STATUS_OPTIONS.map(o => (
          <button
            key={o.key}
            className={`status-pill s-${o.key}${activeStatus === o.key ? ' active' : ''}`}
            onClick={() => setActiveStatus(o.key)}
          >
            {o.label}
          </button>
        ))}
      </div>

      <div className="pills">
        {sections.map(s => (
          <button
            key={s}
            className={`pill${s === activeSection ? ' active' : ''}`}
            onClick={() => setActiveSection(s)}
          >
            {s.replace(/^DEPARTMENT OF /i, '').replace(/,.*$/, '').trim()}
          </button>
        ))}
      </div>

      <div className="chart-card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Test Name</th>
                <th>Value</th>
                <th>Unit</th>
                <th>Reference</th>
                <th>Status</th>
                <th>Section</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: 'var(--muted)', padding: 32 }}>
                    No tests found
                  </td>
                </tr>
              ) : (
                filtered.map((t, i) => {
                  const status = classifyStatus(t.value, t.reference_range, t.status)
                  const sectionShort = (t.section || '')
                    .replace(/^DEPARTMENT OF /i, '')
                    .replace(/,.*$/, '')
                    .trim()
                    .slice(0, 30)
                  return (
                    <tr key={i}>
                      <td><strong>{t.name}</strong></td>
                      <td style={{ fontWeight: 600 }}>{t.value}</td>
                      <td style={{ color: 'var(--muted)' }}>{t.unit}</td>
                      <td style={{ color: 'var(--muted)', fontSize: 12 }}>{t.reference_range}</td>
                      <td><StatusBadge status={status} /></td>
                      <td style={{ color: 'var(--muted)', fontSize: 12 }}>{sectionShort}</td>
                      <td style={{ color: 'var(--muted)', fontSize: 12 }}>{t.report_date}</td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}
