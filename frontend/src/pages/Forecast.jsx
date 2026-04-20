import { useState, useEffect } from 'react'
import * as Recharts from 'recharts'
import { Sun, Wind, MapPin } from 'lucide-react'
import client from '../api/client'
import './Forecast.css'

const {
  ComposedChart, Area, Line, AreaChart,
  XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, ReferenceArea,
} = Recharts

// ─── Cities ───────────────────────────────────────────────────
const CITIES = {
  'Austin':      { lat: 30.2672, lon: -97.7431 },
  'Dallas':      { lat: 32.7767, lon: -96.7970 },
  'Chicago':     { lat: 41.8781, lon: -87.6298 },
  'New York':    { lat: 40.7128, lon: -74.0060 },
  'Los Angeles': { lat: 34.0522, lon: -118.2437 },
}
const CITY_NAMES = Object.keys(CITIES)

// ─── Utilities ────────────────────────────────────────────────
function formatHour(isoStr) {
  if (!isoStr) return ''
  const part = (isoStr.includes('T') ? isoStr.split('T')[1] : isoStr) || ''
  const h = parseInt(part.slice(0, 2), 10)
  if (isNaN(h)) return ''
  if (h === 0)  return '12AM'
  if (h === 12) return '12PM'
  return h < 12 ? `${h}AM` : `${h - 12}PM`
}

function heatColor(pct) {
  const f = Math.min(Math.max(pct / 100, 0), 1)
  const r = Math.round(13  * (1 - f))
  const g = Math.round(31  + (255 - 31)  * f)
  const b = Math.round(23  + (135 - 23)  * f)
  return `rgb(${r},${g},${b})`
}

function peakLabel(values, times) {
  if (!values?.length || !times?.length) return null
  const idx = values.reduce((mi, v, i, a) => (v > a[mi] ? i : mi), 0)
  return formatHour(times[idx])
}

// ─── Heatmap ──────────────────────────────────────────────────
function HeatmapTimeline({ forecastData }) {
  const [hovered, setHovered] = useState(null)
  if (!forecastData?.forecast || !forecastData?.best_window) return null

  const { hours = [], forecast, best_window: bw } = forecastData
  const blocks = forecast.map((val, i) => ({
    i,
    hour:   hours[24 + i] ?? '',
    label:  formatHour(hours[24 + i] ?? ''),
    pct:    val * 100,
    inBest: (24 + i) >= bw.start_hour && (24 + i) <= bw.end_hour,
  }))

  const bsi = Math.max(0, bw.start_hour - 24)
  const bei = Math.min(23, bw.end_hour - 24)

  return (
    <div className="hm-outer">
      <div
        className="hm-best-span"
        style={{ left: `${(bsi / 24) * 100}%`, width: `${((bei - bsi + 1) / 24) * 100}%` }}
        aria-hidden="true"
      >
        ⚡ Cleanest Window
      </div>

      <div className="hm-row">
        {blocks.map((b, i) => (
          <div
            key={i}
            className={`hm-block ${b.inBest ? 'hm-best' : ''}`}
            style={{ background: heatColor(b.pct) }}
            onMouseEnter={() => setHovered(i)}
            onMouseLeave={() => setHovered(null)}
          >
            {i % 4 === 0 && <span className="hm-tick">{b.label}</span>}

            {hovered === i && (
              <div className={`hm-tip ${i > 17 ? 'hm-tip-left' : ''}`}>
                <div className="hmt-time">{b.label}</div>
                <div className="hmt-pct">{b.pct.toFixed(0)}% renewable</div>
                <div className="hmt-ci">≈{Math.round(500 - b.pct * 4)} gCO₂/kWh</div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Weather card ─────────────────────────────────────────────
function WeatherCard({ title, data, times, gradId, strokeColor, unit, Icon, peak }) {
  const chartData = data.map((v, i) => ({ i, v, label: formatHour(times[i] ?? '') }))
  return (
    <div className="wcard">
      <div className="wcard-head">
        <div className="wcard-title">
          <Icon size={15} strokeWidth={1.5} style={{ color: strokeColor }} />
          <span>{title}</span>
        </div>
        {peak && (
          <span className="peak-badge" style={{ '--pc': strokeColor }}>
            PEAK AT {peak}
          </span>
        )}
      </div>
      <div className="wcard-chart">
        <ResponsiveContainer width="100%" height={160}>
          <AreaChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor={strokeColor} stopOpacity={0.3} />
                <stop offset="95%" stopColor={strokeColor} stopOpacity={0}   />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: 'var(--text-muted)', fontSize: 9, fontFamily: 'var(--font-mono)' }}
              axisLine={false}
              tickLine={false}
              interval={5}
            />
            <YAxis
              tick={{ fill: 'var(--text-muted)', fontSize: 9 }}
              axisLine={false}
              tickLine={false}
              width={30}
            />
            <Tooltip
              contentStyle={{
                background: 'var(--surface-elevated)',
                border: '1px solid var(--border)',
                borderRadius: '3px',
                fontSize: '11px',
                color: 'var(--text-primary)',
                padding: '7px 11px',
              }}
              formatter={(v) => [`${typeof v === 'number' ? v.toFixed(1) : v} ${unit}`]}
              labelStyle={{ color: 'var(--text-muted)', fontSize: '10px', marginBottom: '3px' }}
            />
            <Area
              type="monotone"
              dataKey="v"
              stroke={strokeColor}
              strokeWidth={1.5}
              fill={`url(#${gradId})`}
              dot={false}
              activeDot={{ r: 3, fill: strokeColor, strokeWidth: 0 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

function FcTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const validItems = payload.filter(p => p.value != null)
  if (!validItems.length) return null
  return (
    <div className="fc-tip">
      {validItems.map(p => (
        <div key={p.dataKey} className="fc-tip-row">
          <span className="fc-tip-dot" style={{ background: p.color }} />
          <span style={{ color: p.dataKey === 'actual' ? 'var(--accent-green)' : 'var(--accent-amber)' }}>
            {p.value?.toFixed(1)}%
          </span>
          <span className="fc-tip-name">{p.dataKey === 'actual' ? 'actual' : 'forecast'}</span>
        </div>
      ))}
    </div>
  )
}

const X_TICKS = [0, 6, 12, 18, 24, 30, 36, 42]

export default function Forecast() {
  const [city,     setCity]     = useState('Austin')
  const [coords,   setCoords]   = useState(CITIES['Austin'])
  const [query,    setQuery]    = useState('Austin')
  const [showSugg, setShowSugg] = useState(false)
  const [fcData,   setFcData]   = useState(null)
  const [wxData,   setWxData]   = useState(null)
  const [loading,  setLoading]  = useState(true)
  const [error,    setError]    = useState(null)

  useEffect(() => {
    setLoading(true)
    setError(null)
    const { lat, lon } = coords
    const cityStateMap = { 'Austin': 'TX', 'Dallas': 'TX', 'Chicago': 'IL', 'New York': 'NY', 'Los Angeles': 'CA' }
    const state = cityStateMap[city] || 'TX'
    
    Promise.all([
      client.get(`/api/forecast?lat=${lat}&lon=${lon}&state=${state}`),
      client.get(`/api/weather?lat=${lat}&lon=${lon}`),
    ]).then(([{ data: fc }, { data: wx }]) => {
      setFcData(fc)
      setWxData(wx)
      setLoading(false)
    }).catch(err => {
      console.error("Forecast API Error:", err)
      setError("Grid modeling service unavailable. Check API keys.")
      setLoading(false)
    })
  }, [coords, city])

  const selectCity = (name) => {
    setCity(name); setQuery(name); setCoords(CITIES[name]); setShowSugg(false)
  }

  const suggestions = CITY_NAMES.filter(c =>
    c.toLowerCase().includes(query.toLowerCase()) && c !== city
  )

  const chartData = fcData
    ? fcData.hours.map((h, i) => ({
        i,
        label:    formatHour(h),
        actual:   i < 24  ? +(fcData.actual[i]        * 100).toFixed(1) : null,
        forecast: i >= 24 ? +(fcData.forecast[i - 24] * 100).toFixed(1) : null,
      }))
    : []

  const nextSolar   = wxData?.shortwave_radiation?.slice(24, 48) ?? []
  const nextWind    = wxData?.windspeed_10m?.slice(24, 48)       ?? []
  const nextTimes   = wxData?.times?.slice(24, 48)               ?? []
  const solarPeak   = peakLabel(nextSolar, nextTimes)
  const windPeak    = peakLabel(nextWind,  nextTimes)

  if (loading) {
    return (
      <div className="fc-loading">
        <div className="fc-spinner" />
        <p>Modeling grid forecast…</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="fc-error-state" style={{ padding: '100px', textAlign: 'center' }}>
        <h2 style={{ color: 'var(--accent-red)', marginBottom: '16px' }}>OFFLINE</h2>
        <p style={{ color: 'var(--text-muted)' }}>{error}</p>
      </div>
    )
  }

  return (
    <div className="forecast-page">
      <div className="loc-bar">
        <MapPin size={13} className="loc-pin" />
        <div
          className="loc-search"
          onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setShowSugg(false) }}
        >
          <input
            className="loc-input"
            value={query}
            onChange={e => { setQuery(e.target.value); setShowSugg(true) }}
            onFocus={() => setShowSugg(true)}
            placeholder="Search city…"
            spellCheck={false}
          />
          {showSugg && suggestions.length > 0 && (
            <div className="loc-dropdown">
              {suggestions.map(c => (
                <button key={c} className="loc-opt" onMouseDown={() => selectCity(c)}>
                  {c}
                </button>
              ))}
            </div>
          )}
        </div>
        <span className="loc-meta">
          {coords.lat.toFixed(2)}°N · {Math.abs(coords.lon).toFixed(2)}°W
        </span>
      </div>

      <section className="fc-sect">
        <div className="fc-head">
          <p className="fc-tag">THE NEXT 24 HOURS</p>
          <div className="fc-legend">
            <span className="leg-dot green" />
            <span>Actual</span>
            <span className="leg-dash amber" />
            <span>Forecast</span>
            {fcData?.best_window && <><span className="leg-band" /><span>Best window</span></>}
          </div>
        </div>

        <div className="fc-chart-box">
          <ResponsiveContainer width="100%" height={280}>
            <ComposedChart data={chartData} margin={{ top: 12, right: 20, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="fcGreen" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#00FF87" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="#00FF87" stopOpacity={0}    />
                </linearGradient>
              </defs>

              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />

              <XAxis
                dataKey="i"
                type="number"
                domain={[0, 47]}
                ticks={X_TICKS}
                tickFormatter={(i) => chartData[Math.round(i)]?.label ?? ''}
                tick={{ fill: 'var(--text-muted)', fontSize: 10, fontFamily: 'var(--font-mono)' }}
                axisLine={{ stroke: 'var(--border)' }}
                tickLine={false}
              />
              <YAxis
                domain={[0, 100]}
                tickFormatter={(v) => `${v}%`}
                tick={{ fill: 'var(--text-muted)', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                width={38}
              />

              {fcData?.best_window && (
                <ReferenceArea
                  x1={fcData.best_window.start_hour}
                  x2={fcData.best_window.end_hour}
                  fill="rgba(0,255,135,0.07)"
                  stroke="rgba(0,255,135,0.22)"
                  strokeWidth={1}
                />
              )}

              <ReferenceLine
                x={23.5}
                stroke="rgba(90,122,114,0.65)"
                strokeDasharray="4 3"
                strokeWidth={1}
                label={{
                  value: 'NOW',
                  position: 'insideTopLeft',
                  fill: 'var(--text-muted)',
                  fontSize: 9,
                  dy: -8,
                }}
              />

              <Tooltip content={<FcTooltip />} cursor={{ stroke: 'var(--border)', strokeWidth: 1 }} />

              <Area
                type="monotone"
                dataKey="actual"
                stroke="#00FF87"
                strokeWidth={2}
                fill="url(#fcGreen)"
                dot={false}
                animationDuration={1200}
              />
              <Line
                type="monotone"
                dataKey="forecast"
                stroke="#FFB800"
                strokeWidth={2}
                strokeDasharray="6 3"
                dot={false}
                animationDuration={1200}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="fc-sect">
        <p className="fc-tag">BEST TIME TO USE ELECTRICITY</p>
        <p className="fc-sub">Next 24 hours · Block color = renewable intensity</p>
        <HeatmapTimeline forecastData={fcData} />
      </section>

      <section className="fc-sect fc-sect-last">
        <p className="fc-tag">SOLAR &amp; WIND POTENTIAL</p>
        <p className="fc-sub">Next 24 hours from {city}</p>
        <div className="wx-cards">
          <WeatherCard
            title="Solar Radiation"
            data={nextSolar}
            times={nextTimes}
            gradId="solarFill"
            strokeColor="#FFB800"
            unit="W/m²"
            Icon={Sun}
            peak={solarPeak}
          />
          <WeatherCard
            title="Wind Speed"
            data={nextWind}
            times={nextTimes}
            gradId="windFill"
            strokeColor="#00D4FF"
            unit="km/h"
            Icon={Wind}
            peak={windPeak}
          />
        </div>
      </section>
    </div>
  )
}
