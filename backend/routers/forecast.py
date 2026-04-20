from fastapi import APIRouter, Query, HTTPException
import httpx
import numpy as np
from sklearn.linear_model import LinearRegression

router = APIRouter()


def _synthetic_renewable(solar: float, wind: float) -> float:
    return (solar / 1000) * 0.4 + (wind / 30) * 0.3 + 0.15


@router.get("/api/forecast")
async def forecast(
    lat: float = Query(..., description="Latitude"),
    lon: float = Query(..., description="Longitude"),
):
    async with httpx.AsyncClient(timeout=15) as client:
        resp = await client.get(
            "http://localhost:8000/api/weather",
            params={"lat": lat, "lon": lon},
        )
        if resp.status_code != 200:
            raise HTTPException(status_code=502, detail="Weather fetch failed")
        wx = resp.json()

    solar = wx.get("shortwave_radiation", [])
    wind = wx.get("windspeed_10m", [])
    times = wx.get("times", [])

    if len(solar) < 48 or len(wind) < 48:
        raise HTTPException(status_code=502, detail="Insufficient weather data")

    renewable = [_synthetic_renewable(solar[i], wind[i]) for i in range(48)]

    # train on hours 0-24, predict 24-48
    X_train = np.array([[solar[i], wind[i]] for i in range(24)])
    y_train = np.array([renewable[i] for i in range(24)])
    X_pred = np.array([[solar[i], wind[i]] for i in range(24, 48)])

    model = LinearRegression()
    model.fit(X_train, y_train)
    predictions = np.clip(model.predict(X_pred), 0.0, 1.0).tolist()

    # best 6-hour window by mean predicted renewable %
    best_start = max(range(18), key=lambda i: np.mean(predictions[i : i + 6]))
    best_end = best_start + 6
    best_label = f"{times[24 + best_start]} – {times[24 + best_end - 1]}"

    return {
        "hours": times,
        "actual": [round(v, 4) for v in renewable[:24]],
        "forecast": [round(v, 4) for v in predictions],
        "best_window": {
            "start_hour": 24 + best_start,
            "end_hour": 24 + best_end - 1,
            "label": best_label,
        },
    }
