from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models import User, FarmPlot, ScanRecord
from app.schemas import PlotCreate, PlotUpdate, PlotResponse

router = APIRouter(prefix="/api/plots", tags=["Farm Plots"])


def _serialize_plot(plot: FarmPlot, db: Session) -> PlotResponse:
    scans = (
        db.query(ScanRecord)
        .filter(ScanRecord.plot_id == plot.id)
        .order_by(ScanRecord.created_at.desc())
        .all()
    )
    return PlotResponse(
        id=plot.id,
        name=plot.name,
        crop_type=plot.crop_type,
        area_acres=plot.area_acres,
        soil_type=plot.soil_type,
        notes=plot.notes,
        created_at=plot.created_at,
        scan_count=len(scans),
        latest_severity=scans[0].severity_level if scans else None,
    )


@router.get("")
def list_plots(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    plots = (
        db.query(FarmPlot)
        .filter(FarmPlot.user_id == current_user.id)
        .order_by(FarmPlot.created_at.desc())
        .all()
    )
    return {"plots": [_serialize_plot(p, db).model_dump() for p in plots]}


@router.post("", response_model=PlotResponse, status_code=status.HTTP_201_CREATED)
def create_plot(
    payload: PlotCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    plot = FarmPlot(
        user_id=current_user.id,
        name=payload.name.strip(),
        crop_type=payload.crop_type.strip(),
        area_acres=payload.area_acres,
        soil_type=payload.soil_type.strip(),
        notes=payload.notes.strip(),
    )
    db.add(plot)
    db.commit()
    db.refresh(plot)
    return _serialize_plot(plot, db)


@router.patch("/{plot_id}", response_model=PlotResponse)
def update_plot(
    plot_id: int,
    payload: PlotUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    plot = db.query(FarmPlot).filter(FarmPlot.id == plot_id, FarmPlot.user_id == current_user.id).first()
    if not plot:
        raise HTTPException(status_code=404, detail="Farm plot not found.")
    if payload.name is not None:
        plot.name = payload.name.strip()
    if payload.crop_type is not None:
        plot.crop_type = payload.crop_type.strip()
    if payload.area_acres is not None:
        plot.area_acres = payload.area_acres
    if payload.soil_type is not None:
        plot.soil_type = payload.soil_type.strip()
    if payload.notes is not None:
        plot.notes = payload.notes.strip()
    db.commit()
    db.refresh(plot)
    return _serialize_plot(plot, db)


@router.delete("/{plot_id}")
def delete_plot(
    plot_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    plot = db.query(FarmPlot).filter(FarmPlot.id == plot_id, FarmPlot.user_id == current_user.id).first()
    if not plot:
        raise HTTPException(status_code=404, detail="Farm plot not found.")
    db.delete(plot)
    db.commit()
    return {"deleted": True, "id": plot_id}
