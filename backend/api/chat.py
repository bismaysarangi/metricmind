from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional

from services.chat_service import answer_question
from services.llm_service import generate_answer
from api.auth import get_current_user

router = APIRouter(prefix="/chat", tags=["Chat"])


class ChatRequest(BaseModel):
    question: str
    csv_filename: Optional[str] = None
    pdf_filename: Optional[str] = None
    sheet_name: Optional[str] = None
    top_k: Optional[int] = 3


@router.post("/")
async def chat(
    request: ChatRequest,
    current_user: dict = Depends(get_current_user),
):
    if not request.question.strip():
        raise HTTPException(status_code=400, detail="Question cannot be empty.")

    if len(request.question) > 1000:
        raise HTTPException(status_code=400, detail="Question too long. Keep it under 1000 characters.")

    try:
        result = answer_question(
            question=request.question,
            csv_filename=request.csv_filename,
            pdf_filename=request.pdf_filename,
            top_k=request.top_k,
            user_id=current_user["id"],
            sheet_name=request.sheet_name,
        )
        return result

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/quick")
async def quick_chat(
    request: ChatRequest,
    current_user: dict = Depends(get_current_user),
):
    if not request.question.strip():
        raise HTTPException(status_code=400, detail="Question cannot be empty.")

    if len(request.question) > 1000:
        raise HTTPException(status_code=400, detail="Question too long. Keep it under 1000 characters.")

    try:
        result = generate_answer(question=request.question)
        return {
            "question": request.question,
            "answer": result["answer"],
            "model_used": result["model_used"],
            "tokens_used": result["tokens_used"]
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))