import copy
import json
from groq import Groq
from typing import List, Optional
from config import get_settings

settings = get_settings()

# Keep total prompt comfortably under Groq free-tier 8000 TPM limit
MAX_PROMPT_CHARS = 18000


def _compact_metrics_for_llm(calculated_metrics: dict) -> dict:
    """Trim verbose fields from calculated_metrics for LLM prompt budget without mutating caller data."""
    compact = copy.deepcopy(calculated_metrics)

    summary = compact.get("dataset_summary")
    if isinstance(summary, dict):
        summary.pop("missing_values", None)
        if isinstance(summary.get("sample_data"), list):
            summary["sample_data"] = summary["sample_data"][:2]

    rev = compact.get("revenue_metrics")
    if isinstance(rev, dict) and isinstance(rev.get("time_series"), list):
        if len(rev["time_series"]) > 24:
            rev["time_series"] = rev["time_series"][-12:]
            rev["time_series_truncated_to_last"] = 12

    trends = compact.get("growth_trends")
    if isinstance(trends, dict) and isinstance(trends.get("trend_data"), list):
        if len(trends["trend_data"]) > 24:
            trends["trend_data"] = trends["trend_data"][-12:]
            trends["trend_data_truncated_to_last"] = 12

    anomalies = compact.get("anomalies")
    if isinstance(anomalies, dict) and isinstance(anomalies.get("anomaly_records"), list):
        if len(anomalies["anomaly_records"]) > 10:
            anomalies["anomaly_records"] = anomalies["anomaly_records"][:10]
            anomalies["anomaly_records_truncated_to"] = 10

    return compact


def get_groq_client() -> Groq:
    return Groq(api_key=settings.groq_api_key)


def build_system_prompt() -> str:
    return """You are MetricMind, an expert AI business analyst. You answer questions about business data by combining numerical calculations with evidence retrieved from business reports.

STRICT RULES:
1. Only use the data provided in CALCULATED METRICS and RETRIEVED EVIDENCE sections.
2. Never invent numbers or make assumptions not supported by the provided data.
3. Always cite your sources — mention specific numbers from calculations and quote relevant passages from retrieved evidence.
4. If the provided data is insufficient to answer the question, say so clearly.
5. Structure your answer with: Key Finding, Supporting Numbers, Report Evidence, and Conclusion.

Your answers must be evidence-based, precise, and actionable."""


def build_user_prompt(question: str, calculated_metrics: Optional[dict], retrieved_chunks: List[dict]) -> str:
    prompt_parts = [f"QUESTION: {question}\n"]

    if calculated_metrics:
        prompt_parts.append("CALCULATED METRICS (from spreadsheet data):")
        compact_metrics = _compact_metrics_for_llm(calculated_metrics)
        metrics_json = json.dumps(compact_metrics, separators=(",", ":"), default=str)
        prompt_parts.append(metrics_json)
        prompt_parts.append("")

    if retrieved_chunks:
        current_len = sum(len(p) for p in prompt_parts)
        remaining_budget = max(0, MAX_PROMPT_CHARS - current_len - 300)
        if remaining_budget > 200:
            prompt_parts.append("RETRIEVED EVIDENCE (from business reports):")
            for i, chunk in enumerate(retrieved_chunks, 1):
                source = chunk.get("metadata", {}).get("source", "unknown")
                score = chunk.get("similarity_score", 0)
                header = f"\n[Source {i}: {source} | Relevance: {score:.2f}]"
                text = chunk["text"]
                if len(header) + len(text) + 2 > remaining_budget:
                    if remaining_budget > len(header) + 100:
                        text = text[: remaining_budget - len(header) - 20] + "... [truncated]"
                        prompt_parts.append(header)
                        prompt_parts.append(text)
                    break
                prompt_parts.append(header)
                prompt_parts.append(text)
                remaining_budget -= len(header) + len(text) + 2
            prompt_parts.append("")

    prompt_parts.append("Based on the above evidence, provide a structured analysis answering the question. Cite specific numbers and report passages in your answer.")

    return "\n".join(prompt_parts)


def generate_answer(question: str, calculated_metrics: Optional[dict] = None, retrieved_chunks: Optional[List[dict]] = None) -> dict:
    client = get_groq_client()

    system_prompt = build_system_prompt()
    user_prompt = build_user_prompt(question, calculated_metrics, retrieved_chunks or [])

    response = client.chat.completions.create(
        model=settings.groq_model,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt}
        ],
        temperature=0.1,
        max_tokens=1000
    )

    answer = response.choices[0].message.content
    usage = response.usage

    return {
        "answer": answer,
        "model_used": settings.groq_model,
        "tokens_used": {
            "prompt_tokens": usage.prompt_tokens,
            "completion_tokens": usage.completion_tokens,
            "total_tokens": usage.total_tokens
        },
        "sources_used": {
            "calculated_metrics_provided": calculated_metrics is not None,
            "retrieved_chunks_count": len(retrieved_chunks or [])
        }
    }