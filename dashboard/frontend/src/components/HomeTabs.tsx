import type { ViewKey } from '../types'
import Logo from './Logo'

interface TabItem {
  key: ViewKey
  label: string
  featured?: boolean
}

const TABS: TabItem[] = [
  { key: 'overview', label: 'Overview' },
  { key: 'ingest', label: 'Add Reports' },
  { key: 'trends', label: 'Trends' },
  { key: 'tests', label: 'All Tests' },
  { key: 'analysis', label: 'AI Analysis', featured: true },
]

interface Props {
  activeView: ViewKey
  onNavigate: (view: ViewKey) => void
  profile: string
  profiles: string[]
  onProfileChange: (profile: string) => void
  onProfilesRefetch?: () => void
}

export default function HomeTabs({
  activeView,
  onNavigate,
  profile,
  profiles,
  onProfileChange,
  onProfilesRefetch,
}: Props) {
  return (
    <header className="home-header">
      <div className="home-header-top">
        <div className="home-logo">
          <Logo size={32} className="home-logo-icon" />
          <div className="home-logo-text">
            <h1>HealthTrack</h1>
            <p>Lab Report Dashboard</p>
          </div>
        </div>
        <div className="home-profile-wrap">
          <label className="home-profile-label" htmlFor="home-profile-select">Profile</label>
          <select
            id="home-profile-select"
            className="home-profile-select"
            value={profile}
            onChange={(e) => {
              const val = e.target.value
              if (val === '__new__') {
                const name = window.prompt('New profile name (letters, numbers, underscore, hyphen)')
                if (!name || !/^[a-zA-Z0-9_-]+$/.test(name)) return
                fetch('/api/profiles', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ name }),
                })
                  .then(r => r.json())
                  .then((data: { ok?: boolean; profile?: string; error?: string }) => {
                    if (data.ok && data.profile) {
                      onProfilesRefetch?.()
                      onProfileChange(data.profile)
                      window.dispatchEvent(new CustomEvent('health-data-refresh'))
                    }
                  })
                return
              }
              onProfileChange(val)
            }}
            title="Switch profile"
          >
            {profiles.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
            <option value="__new__">+ New profile…</option>
          </select>
        </div>
      </div>
      <nav className="home-tabs" role="tablist" aria-label="Main sections">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={activeView === tab.key}
            aria-controls={`panel-${tab.key}`}
            id={`tab-${tab.key}`}
            className={`home-tab ${activeView === tab.key ? 'active' : ''} ${tab.featured ? 'featured' : ''}`}
            onClick={() => onNavigate(tab.key)}
          >
            {tab.featured && <span className="home-tab-badge">AI</span>}
            <span className="home-tab-label">{tab.label}</span>
          </button>
        ))}
      </nav>
    </header>
  )
}
