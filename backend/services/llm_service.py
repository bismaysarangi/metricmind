from groq import Groq
from typing import List, Optional
from config import get_settings

settings = get_settings()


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
        import json
        prompt_parts.append(json.dumps(calculated_metrics, indent=2))
        prompt_parts.append("")

    if retrieved_chunks:
        prompt_parts.append("RETRIEVED EVIDENCE (from business reports):")
        for i, chunk in enumerate(retrieved_chunks, 1):
            source = chunk.get("metadata", {}).get("source", "unknown")
            score = chunk.get("similarity_score", 0)
            prompt_parts.append(f"\n[Source {i}: {source} | Relevance: {score:.2f}]")
            prompt_parts.append(chunk["text"])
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