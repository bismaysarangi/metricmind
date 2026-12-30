from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
from fastapi.responses import JSONResponse
import os
import shutil
from config import get_settings
from api.auth import get_current_user
from services.storage import get_user_upload_dir, get_user_file_path

settings = get_settings()
router = APIRouter(prefix="/upload", tags=["Upload"])

ALLOWED_EXTENSIONS = {".csv", ".xlsx", ".pdf"}


@router.post("/")
async def upload_file(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
):
    ext = os.path.splitext(file.filename)[1].lower()
    
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"File type {ext} not allowed. Use CSV, XLSX, or PDF."
        )
    
    file_size = 0
    file_path = get_user_file_path(current_user["id"], file.filename)
    
    with open(file_path, "wb") as buffer:
        while chunk := await file.read(1024 * 1024):
            file_size += len(chunk)
            if file_size > settings.max_file_size_mb * 1024 * 1024:
                os.remove(file_path)
                raise HTTPException(
                    status_code=413,
                    detail=f"File too large. Maximum size is {settings.max_file_size_mb}MB."
                )
            buffer.write(chunk)
    
    return JSONResponse(content={
        "message": "File uploaded successfully",
        "filename": file.filename,
        "size_bytes": file_size,
        "type": ext[1:]
    })

@router.get("/files")
async def list_files(current_user: dict = Depends(get_current_user)):
    user_dir = get_user_upload_dir(current_user["id"])
    if not os.path.exists(user_dir):
        return {"files": []}
    
    files = []
    for filename in os.listdir(user_dir):
        filepath = os.path.join(user_dir, filename)
        ext = os.path.splitext(filename)[1].lower()
        if ext in ALLOWED_EXTENSIONS:
            files.append({
                "filename": filename,
                "size_bytes": os.path.getsize(filepath),
                "type": ext[1:]
            })
    
    return {"files": files}