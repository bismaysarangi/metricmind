from fastapi import APIRouter, UploadFile, File, HTTPException
from fastapi.responses import JSONResponse
import os
import shutil
from config import get_settings

settings = get_settings()
router = APIRouter(prefix="/upload", tags=["Upload"])

ALLOWED_EXTENSIONS = {".csv", ".xlsx", ".pdf"}

@router.post("/")
async def upload_file(file: UploadFile = File(...)):
    ext = os.path.splitext(file.filename)[1].lower()
    
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"File type {ext} not allowed. Use CSV, XLSX, or PDF."
        )
    
    file_size = 0
    file_path = os.path.join(settings.upload_dir, file.filename)
    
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
async def list_files():
    if not os.path.exists(settings.upload_dir):
        return {"files": []}
    
    files = []
    for filename in os.listdir(settings.upload_dir):
        filepath = os.path.join(settings.upload_dir, filename)
        ext = os.path.splitext(filename)[1].lower()
        if ext in ALLOWED_EXTENSIONS:
            files.append({
                "filename": filename,
                "size_bytes": os.path.getsize(filepath),
                "type": ext[1:]
            })
    
    return {"files": files}