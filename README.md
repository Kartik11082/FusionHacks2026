# GridSense

Real-time energy grid intelligence platform. GridSense provides a high-fidelity dashboard for monitoring grid carbon intensity, renewable energy mix, and predictive analytics.

## Project Structure

```text
gridsense/
├── backend/   # FastAPI + Python (uv)
└── frontend/  # React + Vite (npm/pnpm)
```

## Getting Started

### Backend

```bash
cd backend
uv sync
uv run uvicorn main:app --reload
```

Runs on http://localhost:8000

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Runs on http://localhost:5173

## Environment Variables & API Keys

Copy `backend/.env` and fill in your API keys.

| Key | Source | Description |
|-----|--------|-------------|
| `EIA_API_KEY` | [eia.gov/opendata](https://www.eia.gov/opendata/register.php) | U.S. Energy Information Administration API |
| `ELECTRICITY_MAPS_KEY` | [electricitymaps.com](https://www.electricitymaps.com/free-tier) | Global grid carbon intensity data |
| `GROQ_API_KEY` | [console.groq.com](https://console.groq.com/) | Powers the AI Briefing (Llama 3.3) |

## Visual Features

- **Cyberpunk Aesthetic**: High-contrast dark mode with custom noise textures and glow effects.
- **Dynamic Visualizations**: Real-time charts, US choropleth maps, and split-flap clock animations.
- **Micro-interactions**: Framer Motion page transitions, staggered loading states, and hover-reactive UI components.
- **Mobile Optimized**: Adaptive layout that transforms the sidebar into a bottom navigation bar on mobile devices.
