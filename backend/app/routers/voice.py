from typing import Optional
from fastapi import APIRouter
from pydantic import BaseModel

from app.data.diseases import list_all_diseases
from app.services.weather import TAMIL_NADU_LOCATIONS

router = APIRouter(prefix="/api/voice", tags=["Voice Assistant"])


class VoiceInterpretRequest(BaseModel):
    transcript: str
    language: str = "en"


TAMIL_LOCATION_ALIASES = {
    "கோயம்புத்தூர்": "Coimbatore, Tamil Nadu",
    "கோவை": "Coimbatore, Tamil Nadu",
    "சென்னை": "Chennai, Tamil Nadu",
    "மதுரை": "Madurai, Tamil Nadu",
    "தஞ்சாவூர்": "Thanjavur, Tamil Nadu",
    "சேலம்": "Salem, Tamil Nadu",
    "ஈரோடு": "Erode, Tamil Nadu",
    "திருச்சி": "Tiruchirappalli, Tamil Nadu",
    "ஊட்டி": "Ooty (Nilgiris), Tamil Nadu",
    "trichy": "Tiruchirappalli, Tamil Nadu",
    "nilgiris": "Ooty (Nilgiris), Tamil Nadu",
}


@router.post("/interpret")
def interpret_voice_command(payload: VoiceInterpretRequest):
    text = (payload.transcript or "").strip()
    lower = text.lower()

    if not text:
        return {
            "action": "none",
            "route": None,
            "query": None,
            "language_switch": None,
            "location_match": None,
            "disease_match": None,
            "spoken_reply": "I did not catch that. Please try speaking again.",
            "spoken_reply_ta": "குரல் தெளிவாகக் கேட்கவில்லை. மீண்டும் பேசவும்.",
        }

    # 1. Language switch commands
    if any(k in lower for k in ["switch to tamil", "tamil language", "speak tamil"]) or lower in ("tamil", "தமிழ்") or "தமிழில்" in lower:
        return {
            "action": "switch_language",
            "route": None,
            "query": None,
            "language_switch": "ta",
            "location_match": None,
            "disease_match": None,
            "spoken_reply": "Switched interface language to Tamil.",
            "spoken_reply_ta": "இப்போது தமிழ் மொழிக்கு மாற்றப்பட்டுள்ளது.",
        }
    if any(k in lower for k in ["switch to english", "english language", "speak english"]) or lower in ("english", "ஆங்கிலம்"):
        return {
            "action": "switch_language",
            "route": None,
            "query": None,
            "language_switch": "en",
            "location_match": None,
            "disease_match": None,
            "spoken_reply": "Switched interface language to English.",
            "spoken_reply_ta": "ஆங்கில மொழிக்கு மாற்றப்பட்டுள்ளது.",
        }

    # 2. Check Tamil Nadu weather location match + weather keywords
    matched_location: Optional[str] = None
    for alias, canonical in TAMIL_LOCATION_ALIASES.items():
        if alias in lower:
            matched_location = canonical
            break
    if not matched_location:
        for preset in TAMIL_NADU_LOCATIONS:
            city = preset["name"].split(",")[0].split("(")[0].strip().lower()
            if city in lower:
                matched_location = preset["name"]
                break

    weather_keywords = ["weather", "rain", "humidity", "temperature", "forecast", "risk", "வானிலை", "மழை", "ஈரப்பதம்", "அபாயம்"]
    if matched_location or any(k in lower for k in weather_keywords):
        loc = matched_location or "Coimbatore, Tamil Nadu"
        return {
            "action": "navigate",
            "route": f"/weather?location={loc}",
            "query": loc,
            "language_switch": None,
            "location_match": loc,
            "disease_match": None,
            "spoken_reply": f"Opening live weather disease risk for {loc}.",
            "spoken_reply_ta": f"{loc} பகுதிக்கான நேரடி வானிலை நோய் அபாயத்தைத் திறக்கிறேன்.",
        }

    # 3. Direct navigation intents
    nav_rules = [
        (["scan", "scanner", "camera", "upload leaf", "check leaf", "ஸ்கேன்", "பரிசோதனை", "இலை"], "/scan", "Opening leaf scanner.", "இலைப் பரிசோதனையாளரைத் திறக்கிறேன்."),
        (["history", "past scan", "records", "வரலாறு", "பதிவு"], "/history", "Opening detection history.", "கண்டறிதல் வரலாற்றைத் திறக்கிறேன்."),
        (["analytic", "chart", "graph", "report", "stat", "பகுப்பாய்வு", "அறிக்கை"], "/analytics", "Opening crop health analytics.", "பயிர் நலப் பகுப்பாய்வைத் திறக்கிறேன்."),
        (["plot", "field", "farm", "acre", "நிலம்", "விளைநிலம்", "வயல்"], "/plots", "Opening farm plots.", "விளைநிலங்கள் பக்கத்தைத் திறக்கிறேன்."),
        (["dashboard", "home", "overview", "முகப்பு", "டாஷ்போர்டு"], "/", "Opening farmer dashboard.", "விவசாயி கட்டுப்பாட்டு அறையைத் திறக்கிறேன்."),
    ]
    for keywords, route, en_msg, ta_msg in nav_rules:
        if any(k in lower for k in keywords):
            return {
                "action": "navigate",
                "route": route,
                "query": None,
                "language_switch": None,
                "location_match": None,
                "disease_match": None,
                "spoken_reply": en_msg,
                "spoken_reply_ta": ta_msg,
            }

    # 4. Match against all 39 diseases / crops in the Knowledge Base
    diseases = list_all_diseases()
    best_match = None
    best_score = 0
    tokens = [w for w in lower.replace(",", " ").split() if len(w) >= 2]
    for item in diseases:
        haystack = f"{item['name']} {item['name_ta']} {item['crop']} {item['crop_ta']}".lower()
        score = sum(1 for tok in tokens if tok in haystack)
        if item["name"].lower() in lower or item["name_ta"].lower() in lower:
            score += 5
        if score > best_score:
            best_score = score
            best_match = item

    if best_match and best_score >= 1:
        search_term = best_match["name"] if payload.language == "en" else best_match["crop"]
        return {
            "action": "search_knowledge",
            "route": f"/knowledge?search={best_match['name']}",
            "query": search_term,
            "language_switch": None,
            "location_match": None,
            "disease_match": best_match,
            "spoken_reply": f"Found {best_match['name']}. {best_match['description']}",
            "spoken_reply_ta": f"{best_match['name_ta']} கண்டறியப்பட்டது. {best_match['description_ta']}",
        }

    # 5. Fallback: search knowledge library with spoken query
    return {
        "action": "search_knowledge",
        "route": f"/knowledge?search={text}",
        "query": text,
        "language_switch": None,
        "location_match": None,
        "disease_match": None,
        "spoken_reply": f"Searching disease library for {text}.",
        "spoken_reply_ta": f"{text} என்பதற்கான நோய் தகவல்களைத் தேடுகிறேன்.",
    }
