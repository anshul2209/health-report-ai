import { useState, useMemo, Component } from 'react'
import type { ReactNode } from 'react'
import type { ViewKey, StatusKey } from './types'
import Sidebar from './components/Sidebar'
import { useHealthData } from './hooks/useHealthData'
import Overview from './views/Overview'
import Trends from './views/Trends/index'
import AllTests from './views/AllTests'
import AIAnalysis from './views/AIAnalysis'
import DataIngest from './views/DataIngest'

// Error boundary to catch runtime crashes and show a message instead of blank screen
class ErrorBoundary extends Component<{ children: ReactNode }, { error: string | null }> {
  state = { error: null }
  static getDerivedStateFromError(e: Error) { return { error: e.message } }
  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: 40, color: 'var(--red)', fontFamily: 'monospace', whiteSpace: 'pre-wrap' }}>
          <strong>Render error:</strong>{'\n'}{this.state.error}
        </div>
      )
    }
    return this.props.children
  }
}

export default function App() {
  const { data, loading, error } = useHealthData()
  const [activeView, setActiveView] = useState<ViewKey>('overview')
  const [activeYear, setActiveYear] = useState<string>('')
  const [jumpStatus, setJumpStatus] = useState<StatusKey | null>(null)

  const years = useMemo(() => Object.keys(data).sort(), [data])
  const effectiveYear = activeYear || years[years.length - 1] || ''

  function handleNavigate(view: ViewKey) {
    if (view !== 'tests') setJumpStatus(null)
    setActiveView(view)
  }

  if (loading) {
    return (
      <div className="app">
        <div style={{ margin: 'auto', padding: 40 }} className="loading">
          <div className="spinner" />
          Loading health data…
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="app">
        <div style={{ margin: 'auto', padding: 40, color: 'var(--red)' }}>
          Failed to load data: {error}
        </div>
      </div>
    )
  }

  return (
    <div className="app">
      <Sidebar activeView={activeView} onNavigate={handleNavigate} />
      <main className="main">
        <ErrorBoundary>
          {activeView === 'overview' && (
            <Overview
              data={data}
              onNavigateToTrends={() => handleNavigate('trends')}
            />
          )}
          {activeView === 'trends' && (
            <Trends data={data} />
          )}
          {activeView === 'tests' && (
            <AllTests
              data={data}
              years={years}
              activeYear={effectiveYear}
              onYearChange={(y: string) => setActiveYear(y)}
              jumpStatus={jumpStatus}
              onJumpConsumed={() => setJumpStatus(null)}
            />
          )}
          {activeView === 'ingest' && (
            <DataIngest />
          )}
          {activeView === 'analysis' && (
            <AIAnalysis />
          )}
        </ErrorBoundary>
      </main>
    </div>
  )
}
