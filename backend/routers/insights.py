import os
from fastapi import APIRouter, HTTPException, Header
from pydantic import BaseModel
from typing import Optional
import httpx

router = APIRouter()

class InsightRequest(BaseModel):
    state: str
    carbon_intensity: float
    renewable_pct: float
    top_source: str
    best_window_label: str

@router.post("/api/insights")
async def get_insights(
    req: InsightRequest, 
    x_groq_key: Optional[str] = Header(None)
):
    system_prompt = (
        "You are GridSense, an AI energy analyst. Respond in exactly 3 parts separated by ||| : "
        "(1) one sharp headline under 8 words "
        "(2) two sentence analysis of the current grid state "
        "(3) one actionable tip for reducing carbon footprint right now. "
        "Be direct, data-driven, urgent but not alarmist."
    )

    user_prompt = (
        f"State: {req.state}\n"
        f"Carbon Intensity: {req.carbon_intensity} gCO2/kWh\n"
        f"Renewable Percentage: {req.renewable_pct}%\n"
        f"Top Energy Source: {req.top_source}\n"
        f"Best Usage Window: {req.best_window_label}"
    )

    # Use Groq if key is provided (either via Header or Env)
    groq_key = x_groq_key or os.getenv("GROQ_API_KEY")
    if not groq_key:
        raise HTTPException(status_code=503, detail="Groq API key not configured. Please add it in settings.")

    url = "https://api.groq.com/openai/v1/chat/completions"
    headers = {
        "Authorization": f"Bearer {groq_key}",
        "Content-Type": "application/json"
    }
    payload = {
        "model": "llama-3.3-70b-versatile",
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt}
        ],
        "max_tokens": 300
    }
    
    async with httpx.AsyncClient(timeout=30.0) as client:
        try:
            resp = await client.post(url, headers=headers, json=payload)
            if resp.status_code != 200:
                raise HTTPException(status_code=resp.status_code, detail=f"Groq API error: {resp.text}")
            
            data = resp.json()
            content = data["choices"][0]["message"]["content"]
            parsed = parse_ai_response(content)
            
            print(f"\n[AI INSIGHTS - GROQ]")
            print(f"  ├─ Headline: {parsed['headline']}")
            print(f"  └─ Action:   {parsed['tip'][:60]}...")
            
            return parsed
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))

def parse_ai_response(content: str):
    parts = [p.strip() for p in content.split("|||")]
    if len(parts) < 3:
        return {
            "headline": "Grid Intelligence Update",
            "analysis": content,
            "tip": "Check real-time data before high-energy tasks."
        }
    return {
        "headline": parts[0],
        "analysis": parts[1],
        "tip": parts[2]
    }
