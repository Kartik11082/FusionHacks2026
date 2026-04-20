import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import './Topbar.css'

function FlapDigit({ digit }) {
  return (
    <div className="flap-container">
      <AnimatePresence mode="popLayout">
        <motion.span
          key={digit}
          initial={{ rotateX: 90, opacity: 0 }}
          animate={{ rotateX: 0, opacity: 1 }}
          exit={{ rotateX: -90, opacity: 0 }}
          transition={{ duration: 0.35, ease: "easeInOut" }}
          className="flap-digit"
        >
          {digit}
        </motion.span>
      </AnimatePresence>
    </div>
  )
}

export default function Topbar({ title }) {
  const [now, setNow] = useState(new Date())

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  const pad = (n) => String(n).padStart(2, '0')
  const hh = pad(now.getUTCHours())
  const mm = pad(now.getUTCMinutes())
  const ss = pad(now.getUTCSeconds())

  return (
    <header className="topbar">
      <div className="topbar-scanlines" aria-hidden="true" />

      <div className="topbar-left">
        <div className="topbar-logo" aria-label="GridSense">
          <span className="logo-grid">GRID</span>
          <span className="logo-sense">SENSE</span>
        </div>
        <div className="topbar-divider" />
        <AnimatePresence mode="wait">
          <motion.h2 
            key={title}
            className="page-title"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            transition={{ duration: 0.3 }}
          >
            {title}
          </motion.h2>
        </AnimatePresence>
      </div>

      <div className="topbar-right">
        <div className="live-badge" role="status">
          <span className="live-dot" />
          <span className="live-text">LIVE TELEMETRY</span>
        </div>

        <div className="topbar-clock" aria-label="Current UTC time">
          <div className="clock-digits">
            <FlapDigit digit={hh[0]} />
            <FlapDigit digit={hh[1]} />
            <span className="clock-sep">:</span>
            <FlapDigit digit={mm[0]} />
            <FlapDigit digit={mm[1]} />
            <span className="clock-sep">:</span>
            <FlapDigit digit={ss[0]} />
            <FlapDigit digit={ss[1]} />
          </div>
          <span className="clock-tz">UTC</span>
        </div>
      </div>
    </header>
  )
}
