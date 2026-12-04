from typing import Optional
import os
from services.data_analysis import load_file, calculate_revenue_metrics, detect_anomalies, calculate_growth_trends
from services.vector_store import search_similar
from services.llm_service import generate_answer
from config import get_settings
import math

settings = get_settings()


def detect_analysis_intent(question: str) -> dict:
    question_lower = question.lower()

    intents = {
        "revenue": any(word in question_lower for word in ["revenue", "sales", "income", "earnings", "money"]),
        "trend": any(word in question_lower for word in ["trend", "growth", "change", "over time", "monthly", "quarterly"]),
        "anomaly": any(word in question_lower for word in ["anomaly", "unusual", "spike", "outlier", "strange", "unexpected"]),
        "region": any(word in question_lower for word in ["region", "area", "location", "where", "north", "south", "east", "west"]),
        "product": any(word in question_lower for word in ["product", "item", "widget", "category"])
    }

    return intents


def run_smart_analysis(question: str, csv_filename: Optional[str], intents: dict) -> Optional[dict]:
    if not csv_filename:
        return None

    file_path = os.path.join(settings.upload_dir, csv_filename)
    if not os.path.exists(file_path):
        return None

    try:
        df = load_file(file_path)
        results = {}

        revenue_col = None
        for col in df.columns:
            if any(word in col.lower() for word in ["revenue", "sales", "income", "amount"]):
                revenue_col = col
                break

        time_col = None
        for col in df.columns:
            if any(word in col.lower() for word in ["month", "date", "period", "quarter", "year"]):
                time_col = col
                break

        group_col = None
        if intents.get("region"):
            for col in df.columns:
                if any(word in col.lower() for word in ["region", "area", "location"]):
                    group_col = col
                    break
        elif intents.get("product"):
            for col in df.columns:
                if any(word in col.lower() for word in ["product", "category", "item"]):
                    group_col = col
                    break

        if revenue_col and (intents.get("revenue") or intents.get("region") or intents.get("product")):
            results["revenue_metrics"] = calculate_revenue_metrics(df, revenue_col, time_col, group_col)

        if revenue_col and time_col and intents.get("trend"):
            results["growth_trends"] = calculate_growth_trends(df, revenue_col, time_col)

        if revenue_col and intents.get("anomaly"):
            results["anomalies"] = detect_anomalies(df, revenue_col)

        return results if results else None

    except Exception as e:
        return {"error": str(e)}


def answer_question(question: str, csv_filename: Optional[str] = None, pdf_filename: Optional[str] = None, top_k: int = 3) -> dict:
    intents = detect_analysis_intent(question)

    calculated_metrics = run_smart_analysis(question, csv_filename, intents)
    if calculated_metrics:
        calculated_metrics = sanitize_floats(calculated_metrics)

    retrieved_chunks = []
    if pdf_filename:
        retrieved_chunks = search_similar(
            query=question,
            collection_name="documents",
            db_path=settings.chroma_db_path,
            top_k=top_k,
            source_filter=pdf_filename
        )

    if not retrieved_chunks:
        retrieved_chunks = search_similar(
            query=question,
            collection_name="documents",
            db_path=settings.chroma_db_path,
            top_k=top_k
        )

    llm_response = generate_answer(
        question=question,
        calculated_metrics=calculated_metrics,
        retrieved_chunks=retrieved_chunks
    )

    return {
        "question": question,
        "answer": llm_response["answer"],
        "model_used": llm_response["model_used"],
        "tokens_used": llm_response["tokens_used"],
        "evidence": {
            "calculated_metrics": calculated_metrics,
            "retrieved_chunks": retrieved_chunks
        },
        "intents_detected": intents
    }

def sanitize_floats(obj):
    if isinstance(obj, float):
        if math.isnan(obj) or math.isinf(obj):
            return 0.0
        return obj
    elif isinstance(obj, dict):
        return {k: sanitize_floats(v) for k, v in obj.items()}
    elif isinstance(obj, list):
        return [sanitize_floats(i) for i in obj]
    return obj