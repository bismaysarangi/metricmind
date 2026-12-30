from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional
import os

from services.data_analysis import (
    load_file,
    list_sheets,
    get_dataframe_summary,
    calculate_revenue_metrics,
    detect_anomalies,
    calculate_growth_trends
)
from services.storage import get_user_file_path
from api.auth import get_current_user
from config import get_settings

settings = get_settings()
router = APIRouter(prefix="/analysis", tags=["Analysis"])

class RevenueRequest(BaseModel):
    filename: str
    revenue_col: str
    time_col: Optional[str] = None
    group_col: Optional[str] = None
    sheet_name: Optional[str] = None

class AnomalyRequest(BaseModel):
    filename: str
    column: str
    threshold: Optional[float] = 2.0
    sheet_name: Optional[str] = None

class TrendRequest(BaseModel):
    filename: str
    revenue_col: str
    time_col: str
    sheet_name: Optional[str] = None

@router.get("/sheets/{filename}")
async def get_file_sheets(
    filename: str,
    current_user: dict = Depends(get_current_user),
):
    file_path = get_user_file_path(current_user["id"], filename)

    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail=f"File '{filename}' not found. Upload it first.")

    try:
        return {"filename": filename, "sheet_names": list_sheets(file_path)}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/summary/{filename}")
async def get_file_summary(
    filename: str,
    sheet_name: Optional[str] = None,
    current_user: dict = Depends(get_current_user),
):
    file_path = get_user_file_path(current_user["id"], filename)
    
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail=f"File '{filename}' not found. Upload it first.")
    
    try:
        df = load_file(file_path, sheet_name=sheet_name)
        summary = get_dataframe_summary(df)
        return {
            "filename": filename,
            "sheet_names": list_sheets(file_path),
            "summary": summary,
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/revenue")
async def analyze_revenue(
    request: RevenueRequest,
    current_user: dict = Depends(get_current_user),
):
    file_path = get_user_file_path(current_user["id"], request.filename)
    
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail=f"File '{request.filename}' not found. Upload it first.")
    
    try:
        df = load_file(file_path, sheet_name=request.sheet_name)
        metrics = calculate_revenue_metrics(df, request.revenue_col, request.time_col, request.group_col)
        return {"filename": request.filename, "metrics": metrics}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/anomalies")
async def find_anomalies(
    request: AnomalyRequest,
    current_user: dict = Depends(get_current_user),
):
    file_path = get_user_file_path(current_user["id"], request.filename)
    
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail=f"File '{request.filename}' not found. Upload it first.")
    
    try:
        df = load_file(file_path, sheet_name=request.sheet_name)
        result = detect_anomalies(df, request.column, request.threshold)
        return {"filename": request.filename, "anomalies": result}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/trends")
async def analyze_trends(
    request: TrendRequest,
    current_user: dict = Depends(get_current_user),
):
    file_path = get_user_file_path(current_user["id"], request.filename)
    
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail=f"File '{request.filename}' not found. Upload it first.")
    
    try:
        df = load_file(file_path, sheet_name=request.sheet_name)
        result = calculate_growth_trends(df, request.revenue_col, request.time_col)
        return {"filename": request.filename, "trends": result}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))