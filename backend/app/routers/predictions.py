import io
import uuid
from typing import Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session
from PIL import Image

from app.auth import get_current_user
from app.config import MAX_UPLOAD_SIZE_BYTES, UPLOAD_DIR
from app.data.class_names import CLASS_NAMES, parse_crop_name
from app.data.diseases import get_disease_info
from app.database import get_db
from app.models import User, FarmPlot, ScanRecord
from app.services.inference import model_service
from app.services.vision import analyze_leaf_image

router = APIRouter(prefix="/api/predictions", tags=["Predictions & AI Model"])


@router.get("/model/status")
def get_model_status():
    return model_service.get_status()


@router.get("/classes")
def get_classes():
    return {"classes": CLASS_NAMES, "total": len(CLASS_NAMES)}


def serialize_scan(scan: ScanRecord, plot_name: Optional[str] = None) -> dict:
    disease_details = get_disease_info(scan.predicted_class) if scan.predicted_class else None
    return {
        "id": scan.id,
        "plot_id": scan.plot_id,
        "plot_name": plot_name if plot_name is not None else (scan.plot.name if scan.plot else None),
        "image_url": f"/uploads/{scan.image_filename}",
        "heatmap_url": f"/uploads/{scan.heatmap_filename}" if scan.heatmap_filename else None,
        "prediction_mode": scan.prediction_mode,
        "model_used": scan.model_used,
        "predicted_class": scan.predicted_class,
        "crop_name": scan.crop_name,
        "is_healthy": scan.is_healthy,
        "confidence": scan.confidence,
        "top_predictions": scan.top_predictions,
        "leaf_coverage_pct": scan.leaf_coverage_pct,
        "affected_area_pct": scan.affected_area_pct,
        "green_health_score": scan.green_health_score,
        "severity_level": scan.severity_level,
        "severity_score": scan.severity_score,
        "explanation_method": scan.explanation_method,
        "image_quality_note": scan.image_quality_note,
        "notes": scan.notes,
        "feedback": scan.feedback,
        "created_at": scan.created_at,
        "disease_details": disease_details,
    }


@router.post("/analyze")
async def analyze_leaf(
    file: UploadFile = File(...),
    plot_id: Optional[int] = Form(default=None),
    notes: str = Form(default=""),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Please upload a valid image file (JPG, PNG, WEBP).")

    raw_bytes = await file.read()
    if len(raw_bytes) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(raw_bytes) > MAX_UPLOAD_SIZE_BYTES:
        raise HTTPException(status_code=400, detail="Image exceeds the 10 MB upload limit.")

    try:
        image = Image.open(io.BytesIO(raw_bytes)).convert("RGB")
    except Exception:
        raise HTTPException(status_code=400, detail="Could not decode image file.")

    # Verify optional plot belongs to current user
    linked_plot = None
    if plot_id is not None:
        linked_plot = db.query(FarmPlot).filter(FarmPlot.id == plot_id, FarmPlot.user_id == current_user.id).first()
        if not linked_plot:
            raise HTTPException(status_code=404, detail="Selected farm plot was not found.")

    # 1. Run REAL Keras CNN inference if model + TensorFlow are available.
    # Never fabricate a disease class if model is missing!
    ml_result, gradcam_map = model_service.predict(image)
    model_used = ml_result is not None
    is_healthy = None
    predicted_class = None
    crop_name = linked_plot.crop_type if linked_plot else None
    confidence = None
    top_predictions = None

    if ml_result is not None:
        predicted_class = ml_result["class"]
        crop_name = parse_crop_name(predicted_class)
        is_healthy = "healthy" in predicted_class.lower()
        confidence = ml_result["confidence"]
        top_predictions = ml_result["top_predictions"]

    # 2. Run genuine OpenCV leaf tissue segmentation, lesion %, severity & heatmap overlay
    vision_metrics, heatmap_img = analyze_leaf_image(
        image=image,
        gradcam_map=gradcam_map,
        is_healthy_prediction=is_healthy,
    )

    # Save uploaded original image and generated heatmap overlay
    scan_uuid = uuid.uuid4().hex
    img_filename = f"{scan_uuid}_orig.jpg"
    heat_filename = f"{scan_uuid}_heat.png"
    image.save(UPLOAD_DIR / img_filename, format="JPEG", quality=92)
    heatmap_img.save(UPLOAD_DIR / heat_filename, format="PNG")

    record = ScanRecord(
        user_id=current_user.id,
        plot_id=linked_plot.id if linked_plot else None,
        image_filename=img_filename,
        heatmap_filename=heat_filename,
        prediction_mode="keras_cnn" if model_used else "cv_only",
        model_used=model_used,
        predicted_class=predicted_class,
        crop_name=crop_name,
        is_healthy=is_healthy,
        confidence=confidence,
        top_predictions=top_predictions,
        leaf_coverage_pct=vision_metrics["leaf_coverage_pct"],
        affected_area_pct=vision_metrics["affected_area_pct"],
        green_health_score=vision_metrics["green_health_score"],
        severity_level=vision_metrics["severity_level"],
        severity_score=vision_metrics["severity_score"],
        explanation_method=vision_metrics["explanation_method"],
        image_quality_note=vision_metrics["image_quality_note"],
        notes=notes.strip(),
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    payload = serialize_scan(record, plot_name=linked_plot.name if linked_plot else None)
    payload["vision_metrics"] = vision_metrics
    payload["model_status"] = model_service.get_status()
    return payload
