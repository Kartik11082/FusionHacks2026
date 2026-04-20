import { useState, useEffect } from 'react'
import { RefreshCw } from 'lucide-react'
import './StatusBar.css'

export default function StatusBar() {
  const [now, setNow] = useState(new Date())

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  const pad = (n) => String(n).padStart(2, '0')
  const utcTime = `${pad(now.getUTCHours())}:${pad(now.getUTCMinutes())}:${pad(now.getUTCSeconds())} UTC`

  return (
    <footer className="statusbar">
      <div className="statusbar-left">
        <RefreshCw size={10} strokeWidth={2.5} />
        <span>Data refreshes every 60s</span>
      </div>

      <div className="statusbar-right">
        <span className="status-pip ok" aria-hidden="true" />
        <span>All systems nominal</span>
        <span className="sep" aria-hidden="true">·</span>
        <span className="statusbar-time" aria-live="polite">{utcTime}</span>
      </div>
    </footer>
  )
}
