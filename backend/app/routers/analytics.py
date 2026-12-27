from collections import Counter, defaultdict
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.data.diseases import get_disease_info
from app.database import get_db
from app.models import User, FarmPlot, ScanRecord

router = APIRouter(prefix="/api/analytics", tags=["Crop Health Analytics"])


@router.get("/summary")
def get_analytics_summary(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    scans = (
        db.query(ScanRecord)
        .filter(ScanRecord.user_id == current_user.id)
        .order_by(ScanRecord.created_at.asc())
        .all()
    )
    plots_count = db.query(FarmPlot).filter(FarmPlot.user_id == current_user.id).count()

    total_scans = len(scans)
    if total_scans == 0:
        return {
            "total_scans": 0,
            "plots_count": plots_count,
            "model_classified_scans": 0,
            "cv_only_scans": 0,
            "healthy_scans": 0,
            "avg_confidence_pct": None,
            "avg_green_health_score": 0.0,
            "avg_affected_area_pct": 0.0,
            "feedback_correct": 0,
            "feedback_incorrect": 0,
            "feedback_accuracy_pct": None,
            "severity_distribution": [],
            "disease_distribution": [],
            "crop_distribution": [],
            "timeline": [],
        }

    model_scans = [s for s in scans if s.model_used and s.confidence is not None]
    healthy_scans = sum(1 for s in scans if s.is_healthy is True or (s.model_used is False and s.severity_level in ("None", "Low")))
    avg_confidence_pct = (
        round((sum(s.confidence for s in model_scans) / len(model_scans)) * 100.0, 1)
        if model_scans
        else None
    )
    avg_green_health = round(sum(s.green_health_score for s in scans) / total_scans, 1)
    avg_affected = round(sum(s.affected_area_pct for s in scans) / total_scans, 1)

    feedback_correct = sum(1 for s in scans if s.feedback == "correct")
    feedback_incorrect = sum(1 for s in scans if s.feedback == "incorrect")
    feedback_total = feedback_correct + feedback_incorrect
    feedback_accuracy_pct = round((feedback_correct / feedback_total) * 100.0, 1) if feedback_total > 0 else None

    severity_counter = Counter(s.severity_level for s in scans)
    disease_counter = Counter(s.predicted_class for s in scans if s.predicted_class)
    crop_counter = Counter(s.crop_name or "Unspecified" for s in scans)

    # Group by date for health trend line chart
    daily_buckets = defaultdict(list)
    for s in scans:
        day_key = s.created_at.strftime("%Y-%m-%d")
        daily_buckets[day_key].append(s)

    timeline = []
    for day_key in sorted(daily_buckets.keys())[-14:]:
        items = daily_buckets[day_key]
        timeline.append({
            "date": day_key,
            "scans": len(items),
            "avg_health_score": round(sum(i.green_health_score for i in items) / len(items), 1),
            "avg_affected_pct": round(sum(i.affected_area_pct for i in items) / len(items), 1),
        })

    return {
        "total_scans": total_scans,
        "plots_count": plots_count,
        "model_classified_scans": len(model_scans),
        "cv_only_scans": total_scans - len(model_scans),
        "healthy_scans": healthy_scans,
        "avg_confidence_pct": avg_confidence_pct,
        "avg_green_health_score": avg_green_health,
        "avg_affected_area_pct": avg_affected,
        "feedback_correct": feedback_correct,
        "feedback_incorrect": feedback_incorrect,
        "feedback_accuracy_pct": feedback_accuracy_pct,
        "severity_distribution": [{"name": k, "value": v} for k, v in severity_counter.items()],
        "disease_distribution": [
            {"class_name": k, "name": get_disease_info(k)["name"], "count": v}
            for k, v in disease_counter.most_common(8)
        ],
        "crop_distribution": [{"crop": k, "count": v} for k, v in crop_counter.most_common(8)],
        "timeline": timeline,
    }
