import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Sidebar   from './components/Layout/Sidebar'
import Topbar    from './components/Layout/Topbar'
import StatusBar from './components/Layout/StatusBar'
import Home      from './pages/Home'
import Forecast  from './pages/Forecast'
import Map       from './pages/Map'
import Insights  from './pages/Insights'
import Splash    from './components/Splash'
import './App.css'

const PAGE_TITLES = {
  home: "THE PULSE",
  forecast: "TOMORROW'S GRID",
  map: "STATE BREAKDOWN",
  ai: "AI BRIEFING"
}

export default function App() {
  const [activeNav, setActiveNav] = useState('home')
  const [showSplash, setShowSplash] = useState(true)

  const pageVariants = {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -20 }
  }

  const pageTransition = {
    duration: 0.4,
    ease: "easeOut"
  }

  return (
    <>
      <AnimatePresence>
        {showSplash && <Splash onComplete={() => setShowSplash(false)} />}
      </AnimatePresence>

      <div className="app-shell">
        <Sidebar activeNav={activeNav} onNavChange={setActiveNav} />

        <div className="app-main">
          <Topbar title={PAGE_TITLES[activeNav]} />

          <main className="app-content">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeNav}
                variants={pageVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                transition={pageTransition}
                style={{ height: '100%' }}
              >
                {activeNav === 'home'     && <Home />}
                {activeNav === 'forecast' && <Forecast />}
                {activeNav === 'map'      && <Map />}
                {activeNav === 'ai'       && <Insights />}
              </motion.div>
            </AnimatePresence>
          </main>

          <StatusBar />
        </div>
      </div>
    </>
  )
}
