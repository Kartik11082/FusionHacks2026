import { Home, TrendingUp, Globe2, Cpu, Settings } from 'lucide-react'
import { useState } from 'react'
import SettingsModal from '../Settings/SettingsModal'
import './Sidebar.css'

const NAV = [
  { id: 'home', Icon: Home, label: 'Home' },
  { id: 'forecast', Icon: TrendingUp, label: 'Forecast' },
  { id: 'map', Icon: Globe2, label: 'Grid Map' },
  { id: 'ai', Icon: Cpu, label: 'AI Insights' },
]

export default function Sidebar({ activeNav, onNavChange }) {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)

  return (
    <>
      <aside className="sidebar">
        {/* Logo mark */}
        <div className="sidebar-logo" aria-label="GridSense">
          <div className="logo-mark">G</div>
        </div>

        {/* Primary nav */}
        <nav className="sidebar-nav" aria-label="Main navigation">
          {NAV.map(({ id, Icon, label }) => (
            <button
              key={id}
              className={`nav-btn ${activeNav === id ? 'active' : ''}`}
              onClick={() => onNavChange(id)}
              aria-label={label}
              data-label={label}
            >
              <Icon size={19} strokeWidth={1.5} />
            </button>
          ))}
        </nav>

        {/* Bottom settings */}
        <div className="sidebar-footer">
          <button
            className="nav-btn"
            aria-label="Settings"
            data-label="Settings"
            onClick={() => setIsSettingsOpen(true)}
          >
            <Settings size={17} strokeWidth={1.5} />
          </button>
        </div>
      </aside>

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />
    </>
  )
}
