import csv
import io
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session, joinedload

from app.auth import get_current_user
from app.config import UPLOAD_DIR
from app.database import get_db
from app.models import User, ScanRecord
from app.schemas import FeedbackRequest
from app.routers.predictions import serialize_scan

router = APIRouter(prefix="/api/scans", tags=["Detection History"])


@router.get("")
def list_scans(
    search: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    plot_id: Optional[int] = Query(default=None),
    limit: int = Query(default=100, ge=1, le=500),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = (
        db.query(ScanRecord)
        .options(joinedload(ScanRecord.plot))
        .filter(ScanRecord.user_id == current_user.id)
    )
    if severity and severity.lower() != "all":
        q = q.filter(ScanRecord.severity_level.ilike(severity))
    if plot_id is not None:
        q = q.filter(ScanRecord.plot_id == plot_id)
    if search:
        term = f"%{search.strip()}%"
        q = q.filter(
            (ScanRecord.predicted_class.ilike(term))
            | (ScanRecord.crop_name.ilike(term))
            | (ScanRecord.notes.ilike(term))
        )

    scans = q.order_by(ScanRecord.created_at.desc()).limit(limit).all()
    return {"scans": [serialize_scan(s) for s in scans], "total": len(scans)}


@router.get("/export/csv")
def export_scans_csv(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    scans = (
        db.query(ScanRecord)
        .options(joinedload(ScanRecord.plot))
        .filter(ScanRecord.user_id == current_user.id)
        .order_by(ScanRecord.created_at.desc())
        .all()
    )

    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow([
        "Scan ID",
        "Date (UTC)",
        "Farm Plot",
        "Mode",
        "Crop",
        "Predicted Class",
        "Confidence (%)",
        "Severity",
        "Affected Area (%)",
        "Leaf Coverage (%)",
        "Green Health Score (%)",
        "Feedback",
        "Notes",
    ])
    for s in scans:
        writer.writerow([
            s.id,
            s.created_at.isoformat(),
            s.plot.name if s.plot else "",
            s.prediction_mode,
            s.crop_name or "",
            s.predicted_class or "N/A (CV tissue scan only)",
            f"{s.confidence * 100:.2f}" if s.confidence is not None else "",
            s.severity_level,
            f"{s.affected_area_pct:.2f}",
            f"{s.leaf_coverage_pct:.2f}",
            f"{s.green_health_score:.2f}",
            s.feedback or "",
            s.notes,
        ])

    buffer.seek(0)
    return StreamingResponse(
        iter([buffer.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=agrisentinel_scan_history.csv"},
    )


@router.get("/{scan_id}")
def get_scan(
    scan_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    scan = (
        db.query(ScanRecord)
        .options(joinedload(ScanRecord.plot))
        .filter(ScanRecord.id == scan_id, ScanRecord.user_id == current_user.id)
        .first()
    )
    if not scan:
        raise HTTPException(status_code=404, detail="Scan record not found.")
    return serialize_scan(scan)


@router.patch("/{scan_id}/feedback")
def submit_feedback(
    scan_id: int,
    payload: FeedbackRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    scan = db.query(ScanRecord).filter(ScanRecord.id == scan_id, ScanRecord.user_id == current_user.id).first()
    if not scan:
        raise HTTPException(status_code=404, detail="Scan record not found.")
    scan.feedback = payload.feedback
    db.commit()
    db.refresh(scan)
    return serialize_scan(scan)


@router.delete("/{scan_id}")
def delete_scan(
    scan_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    scan = db.query(ScanRecord).filter(ScanRecord.id == scan_id, ScanRecord.user_id == current_user.id).first()
    if not scan:
        raise HTTPException(status_code=404, detail="Scan record not found.")

    # Clean up stored image files
    for fname in (scan.image_filename, scan.heatmap_filename):
        if fname:
            fpath = UPLOAD_DIR / fname
            if fpath.is_file():
                try:
                    fpath.unlink()
                except OSError:
                    pass

    db.delete(scan)
    db.commit()
    return {"deleted": True, "id": scan_id}
