import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BASE_DIR.parent
DATA_DIR = BASE_DIR / "data_store"
UPLOAD_DIR = BASE_DIR / "uploads"

DATA_DIR.mkdir(parents=True, exist_ok=True)
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

DATABASE_URL = os.getenv("DATABASE_URL", f"sqlite:///{(DATA_DIR / 'agrisentinel.db').as_posix()}")
JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "agrisentinel-dev-secret-change-in-production-2026")
JWT_ALGORITHM = "HS256"
JWT_EXPIRE_HOURS = int(os.getenv("JWT_EXPIRE_HOURS", "72"))

# Default model path checks AgriSentinelAI root, backend folder, and original reference folder
CANDIDATE_MODEL_PATHS = [
    os.getenv("MODEL_PATH", ""),
    str(PROJECT_ROOT / "plant_disease_recog_model_pwp.keras"),
    str(BASE_DIR / "plant_disease_recog_model_pwp.keras"),
    str(
        Path(r"c:\Users\Jenifer\Desktop\Engineering\HACKATHONS\DREAM2REALITY\CROP DISEASE DETECTION\plant-disease-detection-main\plant_disease_recog_model_pwp.keras")
    ),
]

def resolve_model_path() -> str:
    for p in CANDIDATE_MODEL_PATHS:
        if p and os.path.isfile(p):
            return p
    return str(PROJECT_ROOT / "plant_disease_recog_model_pwp.keras")

MODEL_PATH = resolve_model_path()
MODEL_DOWNLOAD_URL = "https://github.com/aashish254/plant-disease-detection/releases/download/v1.0.0/plant_disease_recog_model_pwp.keras"
MAX_UPLOAD_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB

ALLOWED_ORIGINS = [
    o.strip()
    for o in os.getenv(
        "ALLOWED_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,http://127.0.0.1:3000",
    ).split(",")
    if o.strip()
]
