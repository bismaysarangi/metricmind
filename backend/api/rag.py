from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional
import os

from services.pdf_parser import parse_pdf
from services.vector_store import (
    index_document,
    search_similar,
    list_indexed_documents,
    delete_document
)
from services.storage import get_user_file_path
from api.auth import get_current_user
from config import get_settings

settings = get_settings()
router = APIRouter(prefix="/rag", tags=["RAG"])


class IndexRequest(BaseModel):
    filename: str
    collection_name: Optional[str] = "documents"


class SearchRequest(BaseModel):
    query: str
    collection_name: Optional[str] = "documents"
    top_k: Optional[int] = 5
    source_filter: Optional[str] = None


class DeleteRequest(BaseModel):
    filename: str
    collection_name: Optional[str] = "documents"


@router.post("/index")
async def index_pdf(
    request: IndexRequest,
    current_user: dict = Depends(get_current_user),
):
    file_path = get_user_file_path(current_user["id"], request.filename)

    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail=f"File '{request.filename}' not found. Upload it first.")

    if not request.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files can be indexed.")

    try:
        parsed = parse_pdf(
            file_path,
            chunk_size=settings.chunk_size,
            overlap=settings.chunk_overlap
        )
        if not parsed["chunks"]:
            raise HTTPException(status_code=400, detail="No extractable text found in PDF.")

        result = index_document(
            chunks=parsed["chunks"],
            source_filename=request.filename,
            collection_name=request.collection_name,
            db_path=settings.chroma_db_path,
            user_id=current_user["id"],
        )

        return {
            "message": "PDF indexed successfully",
            "parsing_stats": {
                "total_words": parsed["total_words"],
                "total_chunks": parsed["total_chunks"]
            },
            "indexing_result": result
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/search")
async def search_documents(
    request: SearchRequest,
    current_user: dict = Depends(get_current_user),
):
    try:
        results = search_similar(
            query=request.query,
            collection_name=request.collection_name,
            db_path=settings.chroma_db_path,
            top_k=request.top_k,
            source_filter=request.source_filter,
            user_id=current_user["id"],
        )

        return {
            "query": request.query,
            "total_results": len(results),
            "results": results
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/documents")
async def get_indexed_documents(current_user: dict = Depends(get_current_user)):
    try:
        result = list_indexed_documents(
            db_path=settings.chroma_db_path,
            user_id=current_user["id"],
        )
        return result

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/document")
async def remove_document(
    request: DeleteRequest,
    current_user: dict = Depends(get_current_user),
):
    try:
        result = delete_document(
            source_filename=request.filename,
            collection_name=request.collection_name,
            db_path=settings.chroma_db_path,
            user_id=current_user["id"],
        )
        return {
            "message": f"Document '{request.filename}' removed from index",
            "result": result
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))