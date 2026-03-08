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
}

export default function Sidebar({ activeView, onNavigate }: Props) {
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <Logo size={36} className="sidebar-logo-icon" />
        <div className="sidebar-logo-text">
          <h1>HealthTrack</h1>
          <p>Lab Report Dashboard</p>
        </div>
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
