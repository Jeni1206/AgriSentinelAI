import csv
import io
import json
from typing import Optional
from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import StreamingResponse
from app.data.diseases import list_all_diseases, get_disease_info, DISEASE_DB

router = APIRouter(prefix="/api/knowledge", tags=["Disease Knowledge Base"])


@router.get("")
def get_knowledge_catalog(
    search: Optional[str] = Query(default=None),
    crop: Optional[str] = Query(default=None),
    pathogen: Optional[str] = Query(default=None),
):
    items = list_all_diseases()
    if crop and crop.lower() != "all":
        items = [i for i in items if i["crop"].lower() == crop.lower()]
    if pathogen and pathogen.lower() != "all":
        items = [i for i in items if i["pathogen_type"].lower() == pathogen.lower()]
    if search:
        term = search.strip().lower()
        items = [
            i
            for i in items
            if term in i["name"].lower()
            or term in i["name_ta"].lower()
            or term in i["crop"].lower()
            or term in i["description"].lower()
        ]
    crops = sorted({i["crop"] for i in list_all_diseases() if i["crop"] != "None"})
    return {"items": items, "total": len(items), "crops": crops}


@router.get("/export/json")
def export_knowledge_json():
    items = list_all_diseases()
    payload = json.dumps(items, ensure_ascii=False, indent=2)
    return StreamingResponse(
        iter([payload.encode("utf-8")]),
        media_type="application/json; charset=utf-8",
        headers={"Content-Disposition": "attachment; filename=plant_disease_library.json"},
    )


@router.get("/export/csv")
def export_knowledge_csv():
    items = list_all_diseases()
    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow([
        "class_name",
        "crop",
        "crop_ta",
        "name",
        "name_ta",
        "pathogen_type",
        "severity",
        "weather_risk_group",
        "is_healthy",
        "description",
        "description_ta",
        "symptoms",
        "causes",
        "treatment",
        "organic_treatment",
        "prevention",
    ])
    for item in items:
        writer.writerow([
            item["class_name"],
            item["crop"],
            item["crop_ta"],
            item["name"],
            item["name_ta"],
            item["pathogen_type"],
            item["severity"],
            item["weather_risk_group"],
            item["is_healthy"],
            item["description"],
            item["description_ta"],
            " | ".join(item["symptoms"]),
            " | ".join(item["causes"]),
            " | ".join(item["treatment"]),
            " | ".join(item["organic_treatment"]),
            " | ".join(item["prevention"]),
        ])

    # UTF-8 BOM ensures Tamil characters render correctly in Microsoft Excel
    content = ("\ufeff" + buffer.getvalue()).encode("utf-8")
    return StreamingResponse(
        iter([content]),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": "attachment; filename=plant_disease_library.csv"},
    )


@router.get("/{class_name}")
def get_disease_detail(class_name: str):
    if class_name not in DISEASE_DB:
        raise HTTPException(status_code=404, detail="Disease class not found.")
    return get_disease_info(class_name)
