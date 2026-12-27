from typing import Dict, Any, List
import httpx

TAMIL_NADU_LOCATIONS = [
    {"name": "Coimbatore, Tamil Nadu", "latitude": 11.0168, "longitude": 76.9558},
    {"name": "Chennai, Tamil Nadu", "latitude": 13.0827, "longitude": 80.2707},
    {"name": "Madurai, Tamil Nadu", "latitude": 9.9252, "longitude": 78.1198},
    {"name": "Thanjavur, Tamil Nadu", "latitude": 10.7870, "longitude": 79.1378},
    {"name": "Salem, Tamil Nadu", "latitude": 11.6643, "longitude": 78.1460},
    {"name": "Erode, Tamil Nadu", "latitude": 11.3410, "longitude": 77.7172},
    {"name": "Tiruchirappalli, Tamil Nadu", "latitude": 10.7905, "longitude": 78.7047},
    {"name": "Ooty (Nilgiris), Tamil Nadu", "latitude": 11.4102, "longitude": 76.6950},
]

WEATHER_CODE_LABELS = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Foggy",
    48: "Rime fog",
    51: "Light drizzle",
    53: "Moderate drizzle",
    55: "Dense drizzle",
    61: "Light rain",
    63: "Moderate rain",
    65: "Heavy rain",
    80: "Light rain showers",
    81: "Moderate rain showers",
    82: "Violent rain showers",
    95: "Thunderstorm",
}


def _risk_level(score: int) -> str:
    if score >= 75:
        return "High"
    if score >= 45:
        return "Moderate"
    return "Low"


def compute_disease_risks(temp_c: float, humidity: float, precip_mm: float, wind_kmh: float) -> List[Dict[str, Any]]:
    """
    Transparent rule-based agronomic disease pressure scoring driven strictly
    by live meteorological conditions from Open-Meteo.
    """
    # 1. Late / Early Blight (Fungal / Oomycete) — thrives on high humidity, rain, moderate temp
    blight = 15
    if humidity >= 80:
        blight += 40
    elif humidity >= 65:
        blight += 22
    if 15 <= temp_c <= 28:
        blight += 22
    elif 12 <= temp_c <= 32:
        blight += 10
    if precip_mm >= 2.0:
        blight += 20
    elif precip_mm > 0:
        blight += 10
    blight = min(100, blight)

    # 2. Powdery Mildew / Leaf Mold — warm temps + high humidity + calm wind
    mildew = 10
    if humidity >= 70:
        mildew += 35
    elif humidity >= 55:
        mildew += 20
    if 20 <= temp_c <= 31:
        mildew += 25
    if wind_kmh < 10:
        mildew += 15
    mildew = min(100, mildew)

    # 3. Bacterial Spot — warm + wet splash conditions
    bacterial = 10
    if temp_c >= 24:
        bacterial += 30
    elif temp_c >= 19:
        bacterial += 15
    if humidity >= 75:
        bacterial += 25
    if precip_mm >= 1.5:
        bacterial += 25
    elif precip_mm > 0:
        bacterial += 12
    bacterial = min(100, bacterial)

    # 4. Rust & Scab — cool-to-mild moist conditions
    rust = 10
    if 14 <= temp_c <= 25:
        rust += 32
    if humidity >= 75:
        rust += 30
    elif humidity >= 60:
        rust += 15
    if precip_mm > 0:
        rust += 18
    rust = min(100, rust)

    # 5. Spider Mites / Whitefly (Viral Vector) — hot, dry, low rain
    vector = 10
    if temp_c >= 30:
        vector += 40
    elif temp_c >= 26:
        vector += 22
    if humidity <= 50:
        vector += 30
    elif humidity <= 65:
        vector += 15
    if precip_mm == 0:
        vector += 15
    vector = min(100, vector)

    return [
        {
            "id": "blight",
            "name": "Early & Late Blight",
            "name_ta": "முன்கூட்டிய & தாமத இலைக்கருகல்",
            "score": blight,
            "level": _risk_level(blight),
            "crops": ["Tomato", "Potato", "Corn"],
            "advisory": "Avoid overhead irrigation; inspect lower leaves and consider protectant fungicide before rain."
            if blight >= 45
            else "Low blight pressure. Keep routine monitoring.",
            "advisory_ta": "மேல்நிலை நீர்ப்பாசனத்தை தவிர்க்கவும்; மழைக்கு முன் கீழ் இலைகளை பரிசோதிக்கவும்."
            if blight >= 45
            else "குறைந்த இலைக்கருகல் அபாயம். வழக்கமான கண்காணிப்பைத் தொடரவும்.",
        },
        {
            "id": "mildew",
            "name": "Powdery Mildew & Leaf Mold",
            "name_ta": "சாம்பல் பூஞ்சை & இலை பூஞ்சை",
            "score": mildew,
            "level": _risk_level(mildew),
            "crops": ["Squash", "Cherry", "Tomato"],
            "advisory": "Improve canopy airflow via pruning and check leaf undersides for white/olive fungal patches."
            if mildew >= 45
            else "Airflow and humidity conditions are currently unfavorable for mildew.",
            "advisory_ta": "கவாத்து செய்து காற்றோட்டத்தை அதிகரிக்கவும்; இலைகளின் அடிப்பகுதியை கண்காணிக்கவும்."
            if mildew >= 45
            else "சாம்பல் பூஞ்சை பரவ வாய்ப்பு குறைவு.",
        },
        {
            "id": "bacterial",
            "name": "Bacterial Leaf Spot",
            "name_ta": "பாக்டீரியா இலைப்புள்ளி",
            "score": bacterial,
            "level": _risk_level(bacterial),
            "crops": ["Tomato", "Bell Pepper", "Peach"],
            "advisory": "Avoid working in wet foliage; switch to drip watering to reduce splash spread."
            if bacterial >= 45
            else "Low bacterial splash risk today.",
            "advisory_ta": "ஈரமான செடிகளில் வேலை செய்வதை தவிர்க்கவும்; சொட்டு நீர்ப்பாசனத்தைப் பயன்படுத்தவும்."
            if bacterial >= 45
            else "இன்று பாக்டீரியா பரவும் அபாயம் குறைவு.",
        },
        {
            "id": "rust",
            "name": "Rust & Scab",
            "name_ta": "துரு & சொறி நோய்",
            "score": rust,
            "level": _risk_level(rust),
            "crops": ["Corn", "Apple"],
            "advisory": "Monitor leaves after morning dew for orange-brown pustules or olive scab spots."
            if rust >= 45
            else "Low rust/scab pressure under current conditions.",
            "advisory_ta": "காலை பனிக்குப் பிறகு இலைகளில் ஆரஞ்சு-பழுப்பு துருப் புள்ளிகளைக் கவனிக்கவும்."
            if rust >= 45
            else "தற்போதைய வானிலையில் துரு நோய் அபாயம் குறைவு.",
        },
        {
            "id": "vector",
            "name": "Mites & Whitefly Vectors",
            "name_ta": "சிலந்திப் பேன் & வெள்ளை ஈக்கள்",
            "score": vector,
            "level": _risk_level(vector),
            "crops": ["Tomato", "Citrus", "Bell Pepper"],
            "advisory": "Warm dry weather favors mites and whiteflies; place yellow sticky traps and inspect undersides."
            if vector >= 45
            else "Cooler or wetter conditions suppress vector outbreaks.",
            "advisory_ta": "வெப்பமான வறண்ட வானிலையில் மஞ்சள் ஒட்டும் பொறிகளை வைக்கவும்."
            if vector >= 45
            else "பூச்சிப் பரவல் அபாயம் குறைவாக உள்ளது.",
        },
    ]


async def fetch_weather_risk(latitude: float, longitude: float, location_name: str = "") -> Dict[str, Any]:
    url = "https://api.open-meteo.com/v1/forecast"
    params = {
        "latitude": latitude,
        "longitude": longitude,
        "current": "temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,wind_speed_10m,weather_code",
        "daily": "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,relative_humidity_2m_mean",
        "timezone": "auto",
        "forecast_days": 7,
    }

    async with httpx.AsyncClient(timeout=12.0) as client:
        resp = await client.get(url, params=params)
        resp.raise_for_status()
        data = resp.json()

    current = data.get("current", {})
    temp_c = float(current.get("temperature_2m", 0.0))
    humidity = float(current.get("relative_humidity_2m", 0.0))
    precip_mm = float(current.get("precipitation", 0.0))
    wind_kmh = float(current.get("wind_speed_10m", 0.0))
    w_code = int(current.get("weather_code", 0))

    risks = compute_disease_risks(temp_c, humidity, precip_mm, wind_kmh)
    overall_score = round(sum(r["score"] for r in risks) / len(risks))

    daily_raw = data.get("daily", {})
    forecast = []
    dates = daily_raw.get("time", [])
    for i, d in enumerate(dates):
        t_max = float(daily_raw.get("temperature_2m_max", [0] * len(dates))[i])
        t_min = float(daily_raw.get("temperature_2m_min", [0] * len(dates))[i])
        rain = float(daily_raw.get("precipitation_sum", [0] * len(dates))[i])
        hum = float(daily_raw.get("relative_humidity_2m_mean", [humidity] * len(dates))[i])
        code = int(daily_raw.get("weather_code", [0] * len(dates))[i])
        day_risks = compute_disease_risks((t_max + t_min) / 2.0, hum, rain, wind_kmh)
        day_peak = max(day_risks, key=lambda x: x["score"])
        forecast.append({
            "date": d,
            "temp_max": t_max,
            "temp_min": t_min,
            "humidity_mean": round(hum, 1),
            "precipitation_mm": round(rain, 1),
            "condition": WEATHER_CODE_LABELS.get(code, "Variable"),
            "peak_risk_name": day_peak["name"],
            "peak_risk_name_ta": day_peak["name_ta"],
            "peak_risk_score": day_peak["score"],
            "peak_risk_level": day_peak["level"],
        })

    return {
        "source": "Open-Meteo Live Weather API",
        "location": location_name or f"{latitude:.4f}, {longitude:.4f}",
        "latitude": latitude,
        "longitude": longitude,
        "timezone": data.get("timezone", "auto"),
        "current": {
            "temperature_c": temp_c,
            "apparent_temperature_c": float(current.get("apparent_temperature", temp_c)),
            "humidity_pct": humidity,
            "precipitation_mm": precip_mm,
            "wind_speed_kmh": wind_kmh,
            "condition": WEATHER_CODE_LABELS.get(w_code, "Variable"),
            "weather_code": w_code,
            "time": current.get("time"),
        },
        "overall_risk_score": overall_score,
        "overall_risk_level": _risk_level(overall_score),
        "disease_risks": risks,
        "forecast": forecast,
        "presets": TAMIL_NADU_LOCATIONS,
    }
