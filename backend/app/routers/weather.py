from typing import Optional
from fastapi import APIRouter, HTTPException, Query
from app.services.weather import fetch_weather_risk, TAMIL_NADU_LOCATIONS

router = APIRouter(prefix="/api/weather", tags=["Weather Risk Intelligence"])


@router.get("/presets")
def get_location_presets():
    return {"presets": TAMIL_NADU_LOCATIONS}


@router.get("/risk")
async def get_weather_risk(
    lat: float = Query(default=11.0168, ge=-90, le=90),
    lon: float = Query(default=76.9558, ge=-180, le=180),
    location: Optional[str] = Query(default="Coimbatore, Tamil Nadu"),
):
    try:
        return await fetch_weather_risk(latitude=lat, longitude=lon, location_name=location or "")
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Unable to reach Open-Meteo live weather service: {exc}",
        )
