from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
import os

from services.data_analysis import (
    load_file,
    get_dataframe_summary,
    calculate_revenue_metrics,
    detect_anomalies,
    calculate_growth_trends
)
from config import get_settings

settings = get_settings()
router = APIRouter(prefix="/analysis", tags=["Analysis"])

class RevenueRequest(BaseModel):
    filename: str
    revenue_col: str
    time_col: Optional[str] = None
    group_col: Optional[str] = None

class AnomalyRequest(BaseModel):
    filename: str
    column: str
    threshold: Optional[float] = 2.0

class TrendRequest(BaseModel):
    filename: str
    revenue_col: str
    time_col: str

@router.get("/summary/{filename}")
async def get_file_summary(filename: str):
    file_path = os.path.join(settings.upload_dir, filename)
    
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail=f"File '{filename}' not found. Upload it first.")
    
    try:
        from services.data_analysis import load_file, get_dataframe_summary
        df = load_file(file_path)
        summary = get_dataframe_summary(df)
        return {"filename": filename, "summary": summary}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/revenue")
async def analyze_revenue(request: RevenueRequest):
    file_path = os.path.join(settings.upload_dir, request.filename)
    
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail=f"File '{request.filename}' not found. Upload it first.")
    
    try:
        df = load_file(file_path)
        metrics = calculate_revenue_metrics(df, request.revenue_col, request.time_col, request.group_col)
        return {"filename": request.filename, "metrics": metrics}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/anomalies")
async def find_anomalies(request: AnomalyRequest):
    file_path = os.path.join(settings.upload_dir, request.filename)
    
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail=f"File '{request.filename}' not found. Upload it first.")
    
    try:
        df = load_file(file_path)
        result = detect_anomalies(df, request.column, request.threshold)
        return {"filename": request.filename, "anomalies": result}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/trends")
async def analyze_trends(request: TrendRequest):
    file_path = os.path.join(settings.upload_dir, request.filename)
    
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail=f"File '{request.filename}' not found. Upload it first.")
    
    try:
        df = load_file(file_path)
        result = calculate_growth_trends(df, request.revenue_col, request.time_col)
        return {"filename": request.filename, "trends": result}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))