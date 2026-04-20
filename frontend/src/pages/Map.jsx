import { useState, useEffect } from 'react'
import { ComposableMap, Geographies, Geography } from 'react-simple-maps'
import { BarChart, Bar, Cell, XAxis, ResponsiveContainer } from 'recharts'
import { motion, AnimatePresence } from 'framer-motion'
import client from '../api/client'
import './Map.css'

const GEO_URL = 'https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json'

const STATE_ABBR = {
  'Alabama':'AL','Alaska':'AK','Arizona':'AZ','Arkansas':'AR','California':'CA',
  'Colorado':'CO','Connecticut':'CT','Delaware':'DE','Florida':'FL','Georgia':'GA',
  'Hawaii':'HI','Idaho':'ID','Illinois':'IL','Indiana':'IN','Iowa':'IA',
  'Kansas':'KS','Kentucky':'KY','Louisiana':'LA','Maine':'ME','Maryland':'MD',
  'Massachusetts':'MA','Michigan':'MI','Minnesota':'MN','Mississippi':'MS',
  'Missouri':'MO','Montana':'MT','Nebraska':'NE','Nevada':'NV',
  'New Hampshire':'NH','New Jersey':'NJ','New Mexico':'NM','New York':'NY',
  'North Carolina':'NC','North Dakota':'ND','Ohio':'OH','Oklahoma':'OK',
  'Oregon':'OR','Pennsylvania':'PA','Rhode Island':'RI','South Carolina':'SC',
  'South Dakota':'SD','Tennessee':'TN','Texas':'TX','Utah':'UT',
  'Vermont':'VT','Virginia':'VA','Washington':'WA','West Virginia':'WV',
  'Wisconsin':'WI','Wyoming':'WY',
}
const ABBR_NAME = Object.fromEntries(Object.entries(STATE_ABBR).map(([k,v])=>[v,k]))
const STATE_ABBRS = Object.values(STATE_ABBR).sort()

function renewableColor(pct) {
  if (pct < 20) return '#FF4444'
  if (pct < 40) return '#FFB800'
  if (pct < 60) return '#7FD4A0'
  if (pct < 80) return '#00CC6A'
  return '#00FF87'
}

const FUEL_COLORS = {
  Wind: '#00FF87', Solar: '#FFB800',
  Hydro: '#00D4FF', Gas: '#FF8C00', Coal: '#FF4444',
}

function MapTooltip({ tooltip, stateData }) {
  if (!tooltip.visible || !tooltip.abbr) return null
  const d = stateData[tooltip.abbr]
  if (!d) return null

  const pct   = d.renewable_pct
  const color = renewableColor(pct)
  const left  = Math.min(tooltip.x + 18, window.innerWidth - 270)
  const top   = Math.min(Math.max(tooltip.y - 60, 8), window.innerHeight - 310)

  // Map backend fuel types to readable names for chart
  const fuelMap = { 'SUN': 'Solar', 'WND': 'Wind', 'WAT': 'Hydro', 'NG': 'Gas', 'COL': 'Coal' }
  const chartData = d.by_fueltype ? Object.entries(d.by_fueltype).map(([fuel, recs]) => ({
    name: fuelMap[fuel] || fuel,
    value: recs.reduce((sum, r) => sum + (r.value || 0), 0)
  })).sort((a, b) => b.value - a.value).slice(0, 4) : []

  return (
    <div className="tt" style={{ left, top }}>
      <div className="tt-name">{ABBR_NAME[tooltip.abbr] ?? tooltip.abbr}</div>
      <span className="tt-badge" style={{ color, borderColor: color }}>
        {pct}% Renewable
      </span>

      <div className="tt-rows">
        <div className="tt-row">
          <span className="tt-key">Carbon intensity</span>
          <span className="tt-val">{d.carbon_intensity_estimate} gCO₂/kWh</span>
        </div>
        <div className="tt-row">
          <span className="tt-key">Total Production</span>
          <span className="tt-val">{Math.round(d.total_mwh / 1000)} GWh</span>
        </div>
      </div>

      <p className="tt-chart-lbl">Leading sources</p>
      <div style={{ height: 70, width: '100%' }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 2, right: 0, bottom: 0, left: -10 }}
          >
            <Bar dataKey="value" radius={[2,2,0,0]} maxBarSize={36}>
              {chartData.map((entry, i) => (
                <Cell key={i} fill={FUEL_COLORS[entry.name] ?? '#5A7A72'} fillOpacity={0.88} />
              ))}
            </Bar>
            <XAxis
              dataKey="name"
              tick={{ fontSize: 8.5, fill: '#5A7A72', fontFamily: 'Space Grotesk' }}
              axisLine={false}
              tickLine={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

const LB_VARS = {
  hidden:  { opacity: 0, x: -18 },
  visible: (i) => ({
    opacity: 1, x: 0,
    transition: { delay: i * 0.08, duration: 0.38, ease: [0.16,1,0.3,1] },
  }),
}

function LbRow({ rank, abbr, pct, colorMode, idx }) {
  const color  = colorMode === 'clean' ? renewableColor(pct) : '#FF4444'
  const rClr   = colorMode === 'clean' ? 'var(--accent-green)' : 'var(--accent-red)'
  return (
    <motion.div className="lb-row" custom={idx} initial="hidden" animate="visible" variants={LB_VARS}>
      <span className="lb-rank" style={{ color: rClr }}>#{rank}</span>
      <span className="lb-name">{ABBR_NAME[abbr] ?? abbr}</span>
      <span className="lb-abbr">{abbr}</span>
      <div className="lb-track">
        <motion.div
          className="lb-fill"
          style={{ background: color }}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ delay: idx * 0.08 + 0.22, duration: 0.55, ease: 'easeOut' }}
        />
      </div>
      <span className="lb-pct" style={{ color }}>{pct}%</span>
    </motion.div>
  )
}

export default function Map() {
  const [stateData, setStateData] = useState({})
  const [revealed,  setRevealed]  = useState(new Set())
  const [tooltip,   setTooltip]   = useState({ visible: false, x: 0, y: 0, abbr: null })
  const [loading,   setLoading]   = useState(true)
  const [error,     setError]     = useState(null)

  useEffect(() => {
    const fetches = STATE_ABBRS.map(abbr =>
      client.get(`/api/energy-mix?state=${abbr}`)
        .then(r => ({ abbr, data: r.data }))
        .catch(() => ({ abbr, data: null }))
    )
    Promise.all(fetches).then(results => {
      const map = {}
      let hasData = false
      results.forEach(({ abbr, data }) => { 
        if (data) {
          map[abbr] = data 
          hasData = true
        }
      })
      if (!hasData) setError("Telemetry data unavailable. Check API keys.")
      setStateData(map)
      setLoading(false)
    })
  }, [])

  useEffect(() => {
    if (loading) return
    const ids = []
    const batchSize = 4
    const validAbbrs = STATE_ABBRS.filter(a => stateData[a])
    for (let b = 0; b * batchSize < validAbbrs.length; b++) {
      const batch = validAbbrs.slice(b * batchSize, (b + 1) * batchSize)
      const id = setTimeout(() => {
        setRevealed(prev => {
          const next = new Set(prev)
          batch.forEach(a => next.add(a))
          return next
        })
      }, 100 + b * 50)
      ids.push(id)
    }
    return () => ids.forEach(clearTimeout)
  }, [loading, stateData])

  const handleEnter = (abbr, evt) => setTooltip({ visible: true,  x: evt.clientX, y: evt.clientY, abbr })
  const handleMove  = (evt)       => setTooltip(p => ({ ...p, x: evt.clientX, y: evt.clientY }))
  const handleLeave = ()          => setTooltip({ visible: false, x: 0, y: 0, abbr: null })

  const ranked = STATE_ABBRS
    .filter(a => stateData[a])
    .map(a => ({ abbr: a, pct: stateData[a].renewable_pct }))
    .sort((a, b) => b.pct - a.pct)
  
  const top5    = ranked.slice(0, 5)
  const bottom5 = ranked.slice(-5).reverse()

  const LEGEND = [
    ['0–20%',   '#FF4444'],
    ['20–40%',  '#FFB800'],
    ['40–60%',  '#7FD4A0'],
    ['60–80%',  '#00CC6A'],
    ['80–100%', '#00FF87'],
  ]

  if (error) {
    return (
      <div className="map-error-state" style={{ padding: '100px', textAlign: 'center' }}>
        <h2 style={{ color: 'var(--accent-red)', marginBottom: '16px' }}>TELEMETRY OFFLINE</h2>
        <p style={{ color: 'var(--text-muted)' }}>{error}</p>
      </div>
    )
  }

  return (
    <div className="map-page">
      <header className="map-header">
        <div>
          <h1 className="map-tag">US GRID COMPARISON</h1>
          <p className="map-sub">Renewable energy share by state · Live infrastructure telemetry</p>
        </div>
        <div className="map-legend">
          {LEGEND.map(([label, color]) => (
            <div key={label} className="leg-item">
              <span className="leg-sw" style={{ background: color }} />
              <span className="leg-lbl">{label}</span>
            </div>
          ))}
          <span className="leg-unit">RENEWABLE %</span>
        </div>
      </header>

      <div className="map-canvas">
        <AnimatePresence>
          {loading && (
            <motion.div 
              className="map-loader"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <div className="map-spinner" />
              <p>Calibrating grid nodes…</p>
            </motion.div>
          )}
        </AnimatePresence>
        
        <ComposableMap
          projection="geoAlbersUsa"
          style={{ width: '100%', height: 'auto' }}
        >
          <Geographies geography={GEO_URL}>
            {({ geographies }) =>
              geographies.map(geo => {
                const abbr  = STATE_ABBR[geo.properties.name]
                if (!abbr) return null
                const data  = stateData[abbr]
                const isRev = revealed.has(abbr)
                const fill  = isRev && data ? renewableColor(data.renewable_pct) : '#0D1517'

                return (
                  <Geography
                    key={geo.rsmKey}
                    geography={geo}
                    stroke="#080C0E"
                    strokeWidth={0.7}
                    style={{
                      default: { fill, outline: 'none', transition: 'fill 0.6s cubic-bezier(0.16, 1, 0.3, 1)' },
                      hover:   { fill, outline: 'none', filter: 'brightness(1.2) drop-shadow(0 0 6px rgba(0,255,135,0.4))', cursor: 'pointer' },
                      pressed: { fill, outline: 'none' },
                    }}
                    onMouseEnter={(evt) => abbr && handleEnter(abbr, evt)}
                    onMouseMove={handleMove}
                    onMouseLeave={handleLeave}
                  />
                )
              })
            }
          </Geographies>
        </ComposableMap>
      </div>

      <MapTooltip tooltip={tooltip} stateData={stateData} />

      {!loading && ranked.length > 0 && (
        <section className="leaderboard">
          <p className="lb-section-tag">LEADERBOARD</p>
          <div className="lb-cols">
            <div className="lb-col">
              <h2 className="lb-col-head green">TOP 5 CLEANEST</h2>
              {top5.map((s, i) => (
                <LbRow key={s.abbr} rank={i + 1} abbr={s.abbr} pct={s.pct} colorMode="clean" idx={i} />
              ))}
            </div>
            <div className="lb-divider" />
            <div className="lb-col">
              <h2 className="lb-col-head red">BOTTOM 5 DIRTIEST</h2>
              {bottom5.map((s, i) => (
                <LbRow key={s.abbr} rank={ranked.length - i} abbr={s.abbr} pct={s.pct} colorMode="dirty" idx={i} />
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
