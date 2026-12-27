from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import ALLOWED_ORIGINS, UPLOAD_DIR
from app.database import Base, engine
from app.services.inference import model_service
from app.routers import auth, predictions, scans, analytics, plots, weather, knowledge, voice

# Create database tables automatically on startup
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="AgriSentinel AI — Smart Crop Health & Disease Intelligence API",
    version="2.0.0",
    description=(
        "Production-grade crop health monitoring API preserving the original "
        "PlantVillage Keras CNN pipeline (160x160 RGB raw 0-255, 39 classes) "
        "with OpenCV lesion severity analysis, Grad-CAM / attention overlays, "
        "JWT auth, SQLite persistence, analytics, and live Open-Meteo disease risk."
    ),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve stored scan images and generated heatmap overlays
app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")

app.include_router(auth.router)
app.include_router(predictions.router)
app.include_router(scans.router)
app.include_router(analytics.router)
app.include_router(plots.router)
app.include_router(weather.router)
app.include_router(knowledge.router)
app.include_router(voice.router)


@app.get("/")
def root():
    return {
        "name": "AgriSentinel AI API",
        "version": "2.0.0",
        "status": "running",
        "model": model_service.get_status(),
    }


@app.get("/api/health")
def health():
    return {"status": "ok"}
