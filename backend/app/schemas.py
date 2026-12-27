from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field


class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: str = Field(..., min_length=5, max_length=255)
    password: str = Field(..., min_length=6, max_length=128)
    farm_name: str = ""
    location: str = "Coimbatore, Tamil Nadu"
    latitude: float = 11.0168
    longitude: float = 76.9558
    preferred_language: str = "en"


class LoginRequest(BaseModel):
    email: str
    password: str


class UpdateProfileRequest(BaseModel):
    name: Optional[str] = None
    farm_name: Optional[str] = None
    location: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    preferred_language: Optional[str] = None


class UserResponse(BaseModel):
    id: int
    name: str
    email: str
    farm_name: str
    location: str
    latitude: float
    longitude: float
    preferred_language: str
    created_at: datetime

    class Config:
        from_attributes = True


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class PlotCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=140)
    crop_type: str = Field(..., min_length=1, max_length=80)
    area_acres: float = Field(default=1.0, gt=0)
    soil_type: str = "Loamy"
    notes: str = ""


class PlotUpdate(BaseModel):
    name: Optional[str] = None
    crop_type: Optional[str] = None
    area_acres: Optional[float] = Field(default=None, gt=0)
    soil_type: Optional[str] = None
    notes: Optional[str] = None


class PlotResponse(BaseModel):
    id: int
    name: str
    crop_type: str
    area_acres: float
    soil_type: str
    notes: str
    created_at: datetime
    scan_count: int = 0
    latest_severity: Optional[str] = None

    class Config:
        from_attributes = True


class FeedbackRequest(BaseModel):
    feedback: str = Field(..., pattern="^(correct|incorrect)$")


class ScanResponse(BaseModel):
    id: int
    plot_id: Optional[int]
    plot_name: Optional[str] = None
    image_url: str
    heatmap_url: Optional[str]
    prediction_mode: str
    model_used: bool
    predicted_class: Optional[str]
    crop_name: Optional[str]
    is_healthy: Optional[bool]
    confidence: Optional[float]
    top_predictions: Optional[List[Dict[str, Any]]]
    leaf_coverage_pct: float
    affected_area_pct: float
    green_health_score: float
    severity_level: str
    severity_score: float
    explanation_method: str
    image_quality_note: str
    notes: str
    feedback: Optional[str]
    created_at: datetime
    disease_details: Optional[Dict[str, Any]] = None
