from fastapi import APIRouter, Query, HTTPException
import httpx

router = APIRouter()


@router.get("/api/weather")
async def weather(
    lat: float = Query(..., description="Latitude"),
    lon: float = Query(..., description="Longitude"),
):
    url = "https://api.open-meteo.com/v1/forecast"
    params = {
        "latitude": lat,
        "longitude": lon,
        "hourly": "shortwave_radiation,windspeed_10m,temperature_2m",
        "forecast_days": 2,
        "timezone": "auto",
    }

    async with httpx.AsyncClient(timeout=15) as client:
        resp = await client.get(url, params=params)
        if resp.status_code != 200:
            raise HTTPException(status_code=resp.status_code, detail="Open-Meteo API error")
        data = resp.json()

    print(f"\n[WEATHER TELEMETRY] {lat}, {lon}")
    print(f"  ├─ Solar Peak: {max(data.get('hourly', {}).get('shortwave_radiation', [0]))} W/m²")
    print(f"  └─ Wind Peak:  {max(data.get('hourly', {}).get('windspeed_10m', [0]))} km/h")

    hourly = data.get("hourly", {})
    return {
        "latitude": lat,
        "longitude": lon,
        "times": hourly.get("time", [])[:48],
        "shortwave_radiation": hourly.get("shortwave_radiation", [])[:48],
        "windspeed_10m": hourly.get("windspeed_10m", [])[:48],
        "temperature_2m": hourly.get("temperature_2m", [])[:48],
    }
