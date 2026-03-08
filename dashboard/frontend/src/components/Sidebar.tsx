import type { ViewKey } from '../types'
import Logo from './Logo'

interface NavItem {
  key: ViewKey
  label: string
}

const NAV_ITEMS: NavItem[] = [
  { key: 'overview', label: 'Overview' },
  { key: 'ingest',   label: 'Add Reports' },
  { key: 'trends',   label: 'Trends' },
  { key: 'tests',    label: 'All Tests' },
  { key: 'analysis', label: 'AI Analysis' },
]

interface Props {
  activeView: ViewKey
  onNavigate: (view: ViewKey) => void
  profile: string
  profiles: string[]
  onProfileChange: (profile: string) => void
  onProfilesRefetch?: () => void
}

export default function Sidebar({ activeView, onNavigate, profile, profiles, onProfileChange, onProfilesRefetch }: Props) {
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <Logo size={36} className="sidebar-logo-icon" />
        <div className="sidebar-logo-text">
          <h1>HealthTrack</h1>
          <p>Lab Report Dashboard</p>
        </div>
      </div>
      <div className="sidebar-profile">
        <label className="sidebar-profile-label" htmlFor="profile-select">Profile</label>
        <select
          id="profile-select"
          className="sidebar-profile-select"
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
          title="Switch profile (separate report sets)"
        >
          {profiles.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
          <option value="__new__">+ New profile…</option>
        </select>
      </div>
      <nav className="sidebar-nav">
        <div className="nav-label">Views</div>
        {NAV_ITEMS.map(item => (
          <div
            key={item.key}
            className={`nav-item${activeView === item.key ? ' active' : ''}`}
            onClick={() => onNavigate(item.key)}
          >
            <span className="dot" />
            {item.label}
          </div>
        ))}
      </nav>
    </aside>
  )
}
