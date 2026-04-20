import os
from collections import defaultdict
from fastapi import APIRouter, Query, HTTPException
import httpx

router = APIRouter()

CARBON_INTENSITY = {
    "COL": 820, "NG": 490, "OIL": 650,
    "NUC": 12, "SUN": 20, "WND": 11,
    "WAT": 24, "GEO": 38,
}
RENEWABLES = {"SUN", "WND", "WAT", "GEO"}


@router.get("/api/energy-mix")
async def energy_mix(state: str = Query(..., description="EIA respondent code, e.g. TX")):
    api_key = os.getenv("EIA_API_KEY")
    if not api_key or api_key == "your_key_here":
        raise HTTPException(status_code=503, detail="EIA_API_KEY not configured")

    url = "https://api.eia.gov/v2/electricity/rto/fuel-type-data/data/"
    params = {
        "api_key": api_key,
        "frequency": "hourly",
        "data[]": "value",
        "facets[respondent][]": state.upper(),
        "sort[0][column]": "period",
        "sort[0][direction]": "desc",
        "length": 24,
    }

    async with httpx.AsyncClient(timeout=15) as client:
        resp = await client.get(url, params=params)
        if resp.status_code != 200:
            print(f"EIA API Error: {resp.status_code} - {resp.text}")
            raise HTTPException(status_code=resp.status_code, detail=f"EIA API error: {resp.text}")
        raw = resp.json()

    print(f"\n[EIA TELEMETRY] {state.upper()}")
    print(f"  ├─ Status: {resp.status_code}")
    print(f"  └─ Data Points: {len(raw.get('response', {}).get('data', []))}")

    rows = raw.get("response", {}).get("data", [])

    by_fuel: dict[str, list] = defaultdict(list)
    for row in rows:
        fuel = (row.get("fueltype") or "UNK").upper()
        val = row.get("value") or 0
        try:
            val = float(val)
        except (TypeError, ValueError):
            val = 0.0
        by_fuel[fuel].append({"period": row.get("period"), "fueltype": fuel, "value": val})

    total_mwh = sum(
        sum(r["value"] for r in recs) for recs in by_fuel.values()
    )
    renewable_mwh = sum(
        sum(r["value"] for r in recs)
        for fuel, recs in by_fuel.items()
        if fuel in RENEWABLES
    )
    renewable_pct = round(renewable_mwh / total_mwh * 100, 1) if total_mwh else 0.0

    # weighted carbon intensity estimate
    carbon_sum = 0.0
    for fuel, recs in by_fuel.items():
        mwh = sum(r["value"] for r in recs)
        carbon_sum += mwh * CARBON_INTENSITY.get(fuel, 500)
    carbon_intensity_estimate = round(carbon_sum / total_mwh, 1) if total_mwh else 0.0

    return {
        "state": state.upper(),
        "by_fueltype": dict(by_fuel),
        "renewable_pct": renewable_pct,
        "carbon_intensity_estimate": carbon_intensity_estimate,
        "total_mwh": round(total_mwh, 1)
    }
