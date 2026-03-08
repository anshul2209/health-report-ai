import { useState, useMemo, useEffect, useCallback, Component } from 'react'
import type { ReactNode } from 'react'
import type { ViewKey, StatusKey } from './types'
import HomeTabs from './components/HomeTabs'
import { useHealthData } from './hooks/useHealthData'
import Overview from './views/Overview'
import Trends from './views/Trends/index'
import AllTests from './views/AllTests'
import AIAnalysis from './views/AIAnalysis'
import DataIngest from './views/DataIngest'

const PROFILE_STORAGE_KEY = 'health-profile'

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
  const [profile, setProfileState] = useState<string>(() => {
    try {
      const s = localStorage.getItem(PROFILE_STORAGE_KEY)
      return s && /^[a-zA-Z0-9_-]+$/.test(s) ? s : 'default'
    } catch {
      return 'default'
    }
  })
  const [profiles, setProfiles] = useState<string[]>(['default'])

  const refetchProfiles = useCallback(() => {
    fetch('/api/profiles')
      .then(r => r.ok ? r.json() : [])
      .then((list: string[]) => Array.isArray(list) && list.length ? list : ['default'])
      .then(setProfiles)
      .catch(() => setProfiles(['default']))
  }, [])

  useEffect(() => {
    refetchProfiles()
  }, [refetchProfiles])

  const setProfile = useCallback((p: string) => {
    if (!/^[a-zA-Z0-9_-]+$/.test(p)) return
    setProfileState(p)
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, p)
    } catch {
      // ignore storage errors
    }
  }, [])

  const { data, loading, error } = useHealthData(profile)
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
      <HomeTabs
        activeView={activeView}
        onNavigate={handleNavigate}
        profile={profile}
        profiles={profiles}
        onProfileChange={setProfile}
        onProfilesRefetch={refetchProfiles}
      />
      <main className="main" id={`panel-${activeView}`} role="tabpanel" aria-labelledby={`tab-${activeView}`}>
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
            <DataIngest profile={profile} />
          )}
          {activeView === 'analysis' && (
            <AIAnalysis profile={profile} />
          )}
        </ErrorBoundary>
      </main>
    </div>
  )
}
