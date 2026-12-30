import fitz
import re
from pathlib import Path
from typing import List


def extract_text_from_pdf(file_path: str) -> str:
    doc = fitz.open(file_path)
    full_text = ""

    for page_num in range(len(doc)):
        page = doc.load_page(page_num)
        text = page.get_text()
        full_text += f"\n--- Page {page_num + 1} ---\n{text}"

    doc.close()
    return full_text.strip()


def clean_text(text: str) -> str:
    text = re.sub(r'\n{3,}', '\n\n', text)
    text = re.sub(r' {2,}', ' ', text)
    text = re.sub(r'[^\x00-\x7F]+', ' ', text)
    text = '\n'.join(line.strip() for line in text.split('\n'))
    return text.strip()


def chunk_text(text: str, chunk_size: int = 500, overlap: int = 50) -> List[dict]:
    words = text.split()
    chunks = []
    start = 0
    chunk_index = 0

    while start < len(words):
        end = start + chunk_size
        chunk_words = words[start:end]
        chunk_text = ' '.join(chunk_words)

        chunks.append({
            "chunk_id": f"chunk_{chunk_index}",
            "text": chunk_text,
            "word_count": len(chunk_words),
            "start_word": start,
            "end_word": min(end, len(words))
        })

        if end >= len(words):
            break
        start = start + max(1, chunk_size - overlap)
        chunk_index += 1

    return chunks


def parse_pdf(file_path: str, chunk_size: int = 500, overlap: int = 50) -> dict:
    path = Path(file_path)

    if not path.exists():
        raise FileNotFoundError(f"PDF file not found: {file_path}")

    if path.suffix.lower() != ".pdf":
        raise ValueError(f"File is not a PDF: {file_path}")

    raw_text = extract_text_from_pdf(file_path)
    cleaned = clean_text(raw_text)
    chunks = chunk_text(cleaned, chunk_size, overlap)

    return {
        "filename": path.name,
        "total_characters": len(cleaned),
        "total_words": len(cleaned.split()),
        "total_chunks": len(chunks),
        "chunks": chunks
    }