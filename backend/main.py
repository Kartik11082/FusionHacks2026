from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

from routers import energy_mix, weather, carbon, forecast, insights

load_dotenv()

app = FastAPI(title="GridSense API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(energy_mix.router)
app.include_router(weather.router)
app.include_router(carbon.router)
app.include_router(forecast.router)
app.include_router(insights.router)


@app.get("/health")
async def health():
    return {"status": "ok"}
