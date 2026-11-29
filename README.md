# GridSense
A dashboard that shows the carbon intensity and renewable share of U.S. power grids, suggests the best hours to use electricity, and writes a short AI briefing on current grid conditions.

**Context:** FusionHacks 2026 · **Stack:** Python, FastAPI, httpx, scikit-learn, uv, React, Vite, Recharts, react-simple-maps, Framer Motion, EIA API, Electricity Maps API, Open-Meteo, Groq (Llama 3.3 70B)

## Summary
- How clean grid electricity is changes by hour and by region, and the data is spread across several public APIs.
- Combine those sources into one dashboard that answers "how clean is the grid right now, and when is the best time to use power?"
- Built a FastAPI backend with one router per data source (EIA hourly fuel mix, Electricity Maps carbon intensity, Open-Meteo weather) plus a forecast router and an LLM insights router. Built a React front end with a live overview, a 24-hour forecast, a U.S. state map and an AI insights page.
- Five API routes under `/api` and four front-end pages: live carbon intensity and fuel mix, the best 6-hour usage window for the next day, renewable share by state with a top-5 leaderboard, and a three-part AI briefing.

## How it works
- `/api/energy-mix?state=` pulls the most recent hourly EIA fuel-type generation records, computes renewable share (solar, wind, hydro, geothermal), and estimates carbon intensity from per-fuel gCO2/kWh factors.
- `/api/carbon?zone=` returns the latest carbon intensity and fossil-fuel share from Electricity Maps.
- `/api/forecast?lat=&lon=` gets 48 hours of solar radiation and wind speed from Open-Meteo, converts them to a renewable-potential index, fits a linear regression on the first 24 hours, projects the next 24, and returns the best 6-hour window.
- `/api/insights` sends the current state, intensity, renewable share, top source and best window to Groq (`llama-3.3-70b-versatile`) and returns a headline, a two-sentence analysis and one tip.
- The front end calls the backend at `http://localhost:8000`. The Groq key can come from the backend `.env` or from the Settings modal, which keeps it in browser storage and sends it as an `X-Groq-Key` header.

## Layout
```
backend/
  main.py              FastAPI app, CORS for localhost:5173, /health
  routers/             energy_mix, carbon, weather, forecast, insights
  pyproject.toml       uv project (Python 3.12+)
frontend/
  src/pages/           Home, Forecast, Map, Insights
  src/components/      sidebar, top bar, status bar, settings modal, splash, skeletons
  src/api/client.js    axios client (base URL http://localhost:8000)
  src/styles/tokens.css  design tokens
```

## Run it
Create `backend/.env` with your keys:
```
EIA_API_KEY=your_eia_key
ELECTRICITY_MAPS_KEY=your_electricity_maps_key
GROQ_API_KEY=your_groq_key
```
Keys come from eia.gov/opendata, electricitymaps.com and console.groq.com.

Backend (keep it on port 8000, since the front end and the forecast route both call that address):
```bash
cd backend
uv sync
uv run uvicorn main:app --reload --port 8000
```
Frontend:
```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
```
