import os
from datetime import datetime, timezone
from fastapi import APIRouter, Query, HTTPException
import httpx

router = APIRouter()

@router.get("/api/carbon")
async def carbon(
    zone: str = Query(..., description="Electricity Maps zone, e.g. US-TEX")
):
    api_key = os.getenv("ELECTRICITY_MAPS_KEY")
    if not api_key or api_key == "your_key_here":
        raise HTTPException(status_code=503, detail="ELECTRICITY_MAPS_KEY not configured")

    url = "https://api.electricitymap.org/v3/carbon-intensity/latest"
    headers = {"auth-token": api_key}

    async with httpx.AsyncClient(timeout=10) as client:
        resp = await client.get(url, params={"zone": zone}, headers=headers)
        if resp.status_code != 200:
            print(f"Electricity Maps API Error: {resp.status_code} - {resp.text}")
            raise HTTPException(status_code=resp.status_code, detail=f"Electricity Maps API error: {resp.text}")
        data = resp.json()

    print(f"\n[CARBON INTENSITY] {zone}")
    print(f"  ├─ Intensity: {data.get('carbonIntensity')} gCO2/kWh")
    print(f"  └─ Fossil %:  {data.get('fossilFuelPercentage')}%")

    return {
        "carbonIntensity": data.get("carbonIntensity"),
        "fossilFuelPercentage": data.get("fossilFuelPercentage"),
        "datetime": data.get("datetime", datetime.now(timezone.utc).isoformat()),
    }
