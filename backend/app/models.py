from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text, JSON
from sqlalchemy.orm import relationship
from app.database import Base


def utcnow():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    farm_name = Column(String(160), default="", nullable=False)
    location = Column(String(160), default="Coimbatore, Tamil Nadu", nullable=False)
    latitude = Column(Float, default=11.0168, nullable=False)
    longitude = Column(Float, default=76.9558, nullable=False)
    preferred_language = Column(String(8), default="en", nullable=False)
    created_at = Column(DateTime, default=utcnow, nullable=False)

    plots = relationship("FarmPlot", back_populates="owner", cascade="all, delete-orphan")
    scans = relationship("ScanRecord", back_populates="owner", cascade="all, delete-orphan")


class FarmPlot(Base):
    __tablename__ = "farm_plots"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(140), nullable=False)
    crop_type = Column(String(80), nullable=False)
    area_acres = Column(Float, default=1.0, nullable=False)
    soil_type = Column(String(80), default="Loamy", nullable=False)
    notes = Column(Text, default="", nullable=False)
    created_at = Column(DateTime, default=utcnow, nullable=False)

    owner = relationship("User", back_populates="plots")
    scans = relationship("ScanRecord", back_populates="plot")


class ScanRecord(Base):
    __tablename__ = "scans"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    plot_id = Column(Integer, ForeignKey("farm_plots.id", ondelete="SET NULL"), nullable=True, index=True)

    image_filename = Column(String(255), nullable=False)
    heatmap_filename = Column(String(255), nullable=True)

    # Prediction source: 'keras_cnn' (real model) or 'cv_only' (no model loaded)
    prediction_mode = Column(String(32), nullable=False, default="keras_cnn")
    model_used = Column(Boolean, default=False, nullable=False)

    predicted_class = Column(String(160), nullable=True, index=True)
    crop_name = Column(String(80), nullable=True, index=True)
    is_healthy = Column(Boolean, nullable=True)
    confidence = Column(Float, nullable=True)
    top_predictions = Column(JSON, nullable=True)

    # Real OpenCV leaf analysis metrics
    leaf_coverage_pct = Column(Float, default=0.0, nullable=False)
    affected_area_pct = Column(Float, default=0.0, nullable=False)
    green_health_score = Column(Float, default=0.0, nullable=False)
    severity_level = Column(String(32), default="Unknown", nullable=False)
    severity_score = Column(Float, default=0.0, nullable=False)
    explanation_method = Column(String(48), default="opencv_lesion_attention", nullable=False)
    image_quality_note = Column(String(160), default="Good", nullable=False)

    notes = Column(Text, default="", nullable=False)
    feedback = Column(String(16), nullable=True)  # 'correct' | 'incorrect'
    created_at = Column(DateTime, default=utcnow, nullable=False, index=True)

    owner = relationship("User", back_populates="scans")
    plot = relationship("FarmPlot", back_populates="scans")
