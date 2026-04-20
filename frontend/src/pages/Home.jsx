import { useState, useEffect } from 'react'
import { animate } from 'framer-motion'
import * as Recharts from 'recharts'
import { Wind, Sun, Droplets, Thermometer } from 'lucide-react'
import client from '../api/client'
import Skeleton from '../components/Skeleton'
import './Home.css'

const { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } = Recharts;

// ─── Constants ────────────────────────────────────────────────
const RENEWABLES = new Set(['SUN', 'WND', 'WAT', 'GEO'])

const FUEL_META = {
  SUN: { name: 'Solar',      Icon: Sun,         colorKey: 'amber' },
  WND: { name: 'Wind',       Icon: Wind,        colorKey: 'green' },
  WAT: { name: 'Hydro',      Icon: Droplets,    colorKey: 'green' },
  GEO: { name: 'Geothermal', Icon: Thermometer, colorKey: 'green' },
}

const COLOR_VAR  = { green: 'var(--accent-green)', amber: 'var(--accent-amber)', red: 'var(--accent-red)' }
const GLOW_VAR   = { green: 'var(--glow-green)',   amber: 'var(--glow-amber)',   red: 'var(--glow-red)'   }

const RINGS = [
  { size: 280, delay: 0    },
  { size: 430, delay: 0.75 },
  { size: 590, delay: 1.5  },
  { size: 750, delay: 2.25 },
]

// ─── Components ───────────────────────────────────────────────
function ErrorCard({ message = "Signal lost. Check API Configuration." }) {
  return (
    <div className="card-error">
      <div className="error-dot" />
      <span className="error-text">{message}</span>
    </div>
  )
}

function StatCard({ label, value, unit, sub, color, loading, error }) {
  const displayVal = useCountUp(loading || error ? 0 : parseFloat(value) || 0)
  
  if (error) return <ErrorCard />
  if (loading) return (
    <div className="card" style={{ '--accent': color }}>
      <Skeleton width="60px" height="12px" />
      <Skeleton width="80%" height="40px" />
      <Skeleton width="100%" height="12px" />
    </div>
  )

  return (
    <article className="card" style={{ '--accent': color }}>
      <span className="card-label">{label}</span>
      <span className={`card-num ${color.includes('green') ? 'green' : color.includes('amber') ? 'amber' : 'red'}`}>
        {value?.toString().includes('.') ? displayVal.toFixed(1) : displayVal}
        <span className="card-unit">{unit}</span>
      </span>
      <span className="card-sub">{sub}</span>
    </article>
  )
}

// ─── Helpers ──────────────────────────────────────────────────
function ciColor(ci)   { return ci < 200 ? 'green' : ci <= 400 ? 'amber' : 'red' }
function ciVerdict(ci) { return ci < 200 ? 'CLEAN' : ci <= 400 ? 'MODERATE' : 'HEAVY' }

function getTopRenewable(byFueltype) {
  if (!byFueltype) return null
  let top = null, topVal = 0
  Object.entries(byFueltype).forEach(([fuel, recs]) => {
    if (!RENEWABLES.has(fuel)) return
    const sum = recs.reduce((s, r) => s + (r.value || 0), 0)
    if (sum > topVal) { topVal = sum; top = fuel }
  })
  return top ? FUEL_META[top] : null
}

function buildChartData(byFueltype) {
  if (!byFueltype) return []
  const map = {}
  Object.entries(byFueltype).forEach(([fuel, recs]) => {
    recs.forEach(({ period, value = 0 }) => {
      if (!map[period]) map[period] = { period, total: 0, renewable: 0, sources: {} }
      map[period].total      += value
      map[period].sources[fuel] = (map[period].sources[fuel] || 0) + value
      if (RENEWABLES.has(fuel)) map[period].renewable += value
    })
  })
  return Object.values(map)
    .sort((a, b) => a.period.localeCompare(b.period))
    .map(p => {
      const renewable_pct = p.total > 0 ? +(p.renewable / p.total * 100).toFixed(1) : 0
      const domFuel = Object.entries(p.sources)
        .filter(([f]) => RENEWABLES.has(f))
        .sort((a, b) => b[1] - a[1])[0]?.[0]
      return { period: p.period, renewable_pct, dominant: FUEL_META[domFuel]?.name ?? null }
    })
}

function calcCO2Saved(total_mwh, ci) {
  const saved = Math.max(0, total_mwh * 1000 * (600 - ci)) / 1_000_000
  return saved >= 1000
    ? `${(saved / 1000).toFixed(1)}k`
    : saved.toFixed(0)
}

function useCountUp(target, ms = 1500) {
  const [val, setVal] = useState(0)
  useEffect(() => {
    if (target == null) return
    const ctrl = animate(0, target, {
      duration: ms / 1000,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setVal(v),
    })
    return ctrl.stop
  }, [target, ms])
  return val
}

function ChartTip({ active, payload }) {
  if (!active || !payload?.length) return null
  const { period, renewable_pct, dominant } = payload[0].payload
  const hour = period.split('T')[1] ? `${period.split('T')[1]}:00` : period.slice(-5)
  return (
    <div className="chart-tip">
      <div className="ct-time">{hour}</div>
      <div className="ct-val">{renewable_pct}% renewable</div>
      {dominant && <div className="ct-src">Leading: {dominant}</div>}
    </div>
  )
}

export default function Home() {
  const [carbon, setCarbon] = useState(null)
  const [mix,    setMix]    = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    setLoading(true)
    Promise.all([
      // Correct zone for ERCOT/Texas in Electricity Maps is often US-TEX-ERCO
      client.get('/api/carbon?zone=US-TEX-ERCO'),
      client.get('/api/energy-mix?state=ERCO'),
    ]).then(([{ data: c }, { data: m }]) => {
      setCarbon(c)
      setMix(m)
      setLoading(false)
      setError(false)
    }).catch((err) => {
      console.error("API Error:", err)
      setError(true)
      setLoading(false)
    })
  }, [])

  const ci      = carbon?.carbonIntensity ?? null
  const colorK  = ci != null ? ciColor(ci)   : 'amber'
  const verdict = ci != null ? ciVerdict(ci) : '...'
  const cssClr  = COLOR_VAR[colorK]
  const cssGlow = GLOW_VAR[colorK]
  const dispCI  = Math.round(useCountUp(ci))

  const chartData    = mix ? buildChartData(mix.by_fueltype) : []
  const topRenewable = mix ? getTopRenewable(mix.by_fueltype) : null
  const TopIcon      = topRenewable?.Icon ?? null
  const fossilPct    = mix ? (100 - (mix.renewable_pct ?? 0)).toFixed(1) : '—'
  const co2Saved     = mix ? calcCO2Saved(mix.total_mwh ?? 0, mix.carbon_intensity_estimate ?? 0) : '—'

  if (loading) {
    return (
      <div className="home-loader">
        {RINGS.map(r => (
          <div key={r.size} className="loader-ring" style={{ width: r.size / 4, height: r.size / 4 }} />
        ))}
        <p className="loader-text">Initializing Grid Telemetry…</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="home-error-state" style={{ padding: '100px', textAlign: 'center' }}>
        <h2 style={{ color: 'var(--accent-red)', marginBottom: '16px' }}>SYSTEM OFFLINE</h2>
        <p style={{ color: 'var(--text-muted)' }}>Unable to connect to telemetry nodes. Verify API configuration in settings.</p>
      </div>
    )
  }

  return (
    <div className="home">
      <section className="pulse">
        <div className="rings" aria-hidden="true">
          {RINGS.map(r => (
            <div
              key={r.size}
              className="ring"
              style={{
                width:           r.size,
                height:          r.size,
                marginLeft:      -r.size / 2,
                marginTop:       -r.size / 2,
                borderColor:     cssClr,
                animationDelay: `${r.delay}s`,
              }}
            />
          ))}
        </div>

        <div className="pulse-body">
          <p className="pulse-eyebrow">THE PULSE</p>
          <div className="pulse-ci" style={{ color: cssClr, textShadow: `${cssGlow}, ${cssGlow}` }}>
            {dispCI}
          </div>
          <p className="pulse-unit">grams of CO₂ per kilowatt-hour — right now</p>
          <p className="pulse-verdict" style={{ color: cssClr }}>
            Your grid is <strong>{verdict}</strong>
          </p>
        </div>
      </section>

      <section className="breakdown">
        <p className="sec-label">THE BREAKDOWN</p>
        <div className="cards">
          <StatCard 
            label="Renewable" 
            value={mix?.renewable_pct} 
            unit="%" 
            sub="of your grid is renewable" 
            color="var(--accent-green)" 
            loading={loading}
          />
          <StatCard 
            label="Fossil" 
            value={fossilPct} 
            unit="%" 
            sub="from coal & gas" 
            color="var(--accent-red)" 
            loading={loading}
          />
          <article className="card" style={{ '--accent': 'var(--accent-amber)' }}>
            <span className="card-label">Leading Source</span>
            <div className="card-source">
              {TopIcon && <TopIcon size={26} strokeWidth={1.5} style={{ color: 'var(--accent-amber)', flexShrink: 0 }} />}
              <span className="card-num amber" style={{ fontSize: 30 }}>{topRenewable?.name ?? '—'}</span>
            </div>
            <span className="card-sub">top renewable on the grid</span>
          </article>
          <StatCard 
            label="CO₂ Avoided" 
            value={co2Saved} 
            unit=" t/hr" 
            sub="vs all-fossil baseline" 
            color="var(--accent-green)" 
            loading={loading}
          />
        </div>
      </section>

      <section className="chart-section">
        <div className="chart-head">
          <p className="sec-label">THE LAST 24 HOURS</p>
          <p className="chart-desc">Renewable energy share over the last 24 hours</p>
        </div>
        <div className="chart-box">
          {loading ? (
            <Skeleton width="100%" height="260px" />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={chartData} margin={{ top: 10, right: 20, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="rg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#00FF87" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#00FF87" stopOpacity={0}    />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="period"
                  tickFormatter={(v) => {
                    const h = v.split('T')[1];
                    return h ? `${h}:00` : v.slice(-5);
                  }}
                  tick={{ fill: 'var(--text-muted)', fontSize: 10, fontFamily: 'var(--font-mono)' }}
                  axisLine={{ stroke: 'var(--border)' }}
                  tickLine={false}
                  interval={3}
                />
                <YAxis
                  domain={[0, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fill: 'var(--text-muted)', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  width={38}
                />
                <Tooltip content={<ChartTip />} cursor={{ stroke: 'var(--border)', strokeWidth: 1 }} />
                <Area
                  type="monotone"
                  dataKey="renewable_pct"
                  stroke="var(--accent-green)"
                  strokeWidth={2}
                  fill="url(#rg)"
                  animationDuration={1500}
                  dot={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>
    </div>
  )
}
