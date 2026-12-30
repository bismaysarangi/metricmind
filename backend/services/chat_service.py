from typing import Optional
import os
import math
from services.data_analysis import (
    load_file,
    load_all_sheets,
    list_sheets,
    select_best_sheet,
    get_numeric_columns,
    get_dataframe_summary,
    calculate_revenue_metrics,
    detect_anomalies,
    calculate_growth_trends,
)
from services.vector_store import search_similar
from services.llm_service import generate_answer
from services.storage import get_user_file_path
from config import get_settings

settings = get_settings()


def detect_analysis_intent(question: str) -> dict:
    question_lower = question.lower()

    intents = {
        "revenue": any(word in question_lower for word in ["revenue", "sales", "income", "earnings", "money", "profit", "cost"]),
        "trend": any(word in question_lower for word in ["trend", "growth", "change", "over time", "monthly", "quarterly"]),
        "anomaly": any(word in question_lower for word in ["anomaly", "unusual", "spike", "outlier", "strange", "unexpected"]),
        "region": any(word in question_lower for word in ["region", "area", "location", "where", "north", "south", "east", "west"]),
        "product": any(word in question_lower for word in ["product", "item", "widget", "category"]),
        "status": any(word in question_lower for word in ["status", "closed", "won", "lost", "pending", "refunded", "cancelled", "canceled", "completed", "stage"]),
        "segment": any(word in question_lower for word in ["segment", "channel", "rep", "customer"]),
    }

    return intents


def _pick_revenue_column(df) -> Optional[str]:
    """Select the most likely numeric revenue/sales column, ignoring string columns like sales_rep."""
    numeric_cols = get_numeric_columns(df)
    if not numeric_cols:
        return None

    priority_keywords = [
        "net_revenue",
        "total_revenue",
        "revenue",
        "total_sales",
        "sales",
        "gross_profit",
        "income",
        "amount",
    ]
    for keyword in priority_keywords:
        for col in numeric_cols:
            if keyword in str(col).lower():
                return col
    return None


def _pick_time_column(df) -> Optional[str]:
    """Select the cleanest time grouping column, preferring aggregated periods over raw dates."""
    for keyword in ["month", "quarter", "period", "year", "date"]:
        for col in df.columns:
            if keyword in str(col).lower():
                return col
    return None


def _pick_group_column(df, intents: dict) -> Optional[str]:
    """Select the grouping column matching detected intents."""
    keyword_groups = [
        ("status", ["order_status", "status", "stage", "state"]),
        ("region", ["region", "area", "location"]),
        ("product", ["product", "category", "item"]),
        ("segment", ["customer_segment", "segment", "sales_channel", "channel", "sales_rep", "rep"]),
    ]
    for intent_key, keywords in keyword_groups:
        if intents.get(intent_key):
            for keyword in keywords:
                for col in df.columns:
                    if keyword in str(col).lower():
                        return col
    return None


def _analyze_dataframe(df, intents: dict) -> dict:
    results = {
        "dataset_summary": get_dataframe_summary(df),
    }
    if len(df) <= 50:
        results["records"] = df.fillna("").to_dict(orient="records")

    revenue_col = _pick_revenue_column(df)
    time_col = _pick_time_column(df)
    group_col = _pick_group_column(df, intents)

    if revenue_col and (
        intents.get("revenue")
        or intents.get("region")
        or intents.get("product")
        or intents.get("status")
        or intents.get("segment")
    ):
        results["revenue_metrics"] = calculate_revenue_metrics(df, revenue_col, time_col, group_col)

    if revenue_col and time_col and intents.get("trend"):
        results["growth_trends"] = calculate_growth_trends(df, revenue_col, time_col)

    if revenue_col and intents.get("anomaly"):
        results["anomalies"] = detect_anomalies(df, revenue_col)

    return results


def run_smart_analysis(
    question: str,
    csv_filename: Optional[str],
    intents: dict,
    user_id: Optional[int] = None,
    sheet_name: Optional[str] = None,
) -> Optional[dict]:
    if not csv_filename:
        return None

    file_path = (
        get_user_file_path(user_id, csv_filename)
        if user_id is not None
        else os.path.join(settings.upload_dir, csv_filename)
    )
    if not os.path.exists(file_path):
        return {"error": f"Spreadsheet '{csv_filename}' not found."}

    try:
        available_sheets = list_sheets(file_path)
        if not available_sheets:
            return {"error": f"Spreadsheet '{csv_filename}' contains no readable sheets."}

        if sheet_name is not None:
            selected_df = load_file(file_path, sheet_name=sheet_name)
            selected_sheet = sheet_name
        elif len(available_sheets) == 1:
            selected_sheet = available_sheets[0]
            selected_df = load_file(file_path, sheet_name=selected_sheet)
        else:
            sheets = load_all_sheets(file_path)
            selected_sheet = select_best_sheet(sheets)
            selected_df = sheets[selected_sheet]

        results = _analyze_dataframe(selected_df, intents)
        results["filename"] = csv_filename
        results["selected_sheet"] = selected_sheet
        if len(available_sheets) > 1:
            results["sheet_names"] = available_sheets
        return results

    except Exception as e:
        return {"error": str(e)}


def answer_question(
    question: str,
    csv_filename: Optional[str] = None,
    pdf_filename: Optional[str] = None,
    top_k: int = 3,
    user_id: Optional[int] = None,
    sheet_name: Optional[str] = None,
) -> dict:
    intents = detect_analysis_intent(question)

    calculated_metrics = run_smart_analysis(
        question, csv_filename, intents, user_id=user_id, sheet_name=sheet_name
    )
    if calculated_metrics:
        calculated_metrics = sanitize_floats(calculated_metrics)

    retrieved_chunks = []
    if pdf_filename:
        retrieved_chunks = search_similar(
            query=question,
            collection_name="documents",
            db_path=settings.chroma_db_path,
            top_k=top_k,
            source_filter=pdf_filename,
            user_id=user_id,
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