import chromadb
from chromadb.config import Settings
from sentence_transformers import SentenceTransformer
from typing import List, Optional
import os


model = None
client = None
collection = None


def get_embedding_model() -> SentenceTransformer:
    global model
    if model is None:
        model = SentenceTransformer('all-MiniLM-L6-v2')
    return model


def get_chroma_client(db_path: str = "./chroma_db"):
    global client
    if client is None:
        client = chromadb.PersistentClient(path=db_path)
    return client


def _scoped_collection_name(collection_name: str, user_id: Optional[int] = None) -> str:
    if user_id is not None:
        return f"{collection_name}_user_{user_id}"
    return collection_name


def get_or_create_collection(collection_name: str, db_path: str = "./chroma_db", user_id: Optional[int] = None):
    chroma_client = get_chroma_client(db_path)
    scoped_name = _scoped_collection_name(collection_name, user_id)
    collection = chroma_client.get_or_create_collection(
        name=scoped_name,
        metadata={"hnsw:space": "cosine"}
    )
    return collection


def index_document(chunks: List[dict], source_filename: str, collection_name: str = "documents", db_path: str = "./chroma_db", user_id: Optional[int] = None) -> dict:
    embedding_model = get_embedding_model()
    col = get_or_create_collection(collection_name, db_path, user_id=user_id)

    texts = [chunk["text"] for chunk in chunks]
    embeddings = embedding_model.encode(texts).tolist()

    ids = [f"{source_filename}_{chunk['chunk_id']}" for chunk in chunks]
    metadatas = [
        {
            "source": source_filename,
            "chunk_id": chunk["chunk_id"],
            "word_count": chunk["word_count"],
            "start_word": chunk["start_word"],
            "end_word": chunk["end_word"]
        }
        for chunk in chunks
    ]

    col.upsert(
        embeddings=embeddings,
        documents=texts,
        metadatas=metadatas,
        ids=ids
    )

    return {
        "indexed_chunks": len(chunks),
        "collection": _scoped_collection_name(collection_name, user_id),
        "source": source_filename
    }


def search_similar(
    query: str,
    collection_name: str = "documents",
    db_path: str = "./chroma_db",
    top_k: int = 5,
    source_filter: Optional[str] = None,
    user_id: Optional[int] = None,
    min_similarity: float = 0.2,
) -> List[dict]:
    embedding_model = get_embedding_model()
    col = get_or_create_collection(collection_name, db_path, user_id=user_id)

    total = col.count()
    if total == 0:
        return []

    query_embedding = embedding_model.encode([query]).tolist()

    where_filter = {"source": source_filter} if source_filter else None
    n_results = min(max(1, top_k), total)

    results = col.query(
        query_embeddings=query_embedding,
        n_results=n_results,
        where=where_filter,
        include=["documents", "metadatas", "distances"]
    )

    hits = []
    for i in range(len(results["ids"][0])):
        score = round(1 - results["distances"][0][i], 4)
        if score < min_similarity:
            continue
        hits.append({
            "chunk_id": results["ids"][0][i],
            "text": results["documents"][0][i],
            "metadata": results["metadatas"][0][i],
            "similarity_score": score
        })

    return hits


def list_indexed_documents(collection_name: str = "documents", db_path: str = "./chroma_db", user_id: Optional[int] = None) -> dict:
    col = get_or_create_collection(collection_name, db_path, user_id=user_id)
    count = col.count()

    results = col.get(include=["metadatas"])
    sources = list(set(m["source"] for m in results["metadatas"])) if results["metadatas"] else []

    return {
        "total_chunks": count,
        "indexed_documents": sources
    }


def delete_document(source_filename: str, collection_name: str = "documents", db_path: str = "./chroma_db", user_id: Optional[int] = None) -> dict:
    col = get_or_create_collection(collection_name, db_path, user_id=user_id)

    results = col.get(where={"source": source_filename})
    ids_to_delete = results["ids"]

    if ids_to_delete:
        col.delete(ids=ids_to_delete)

    return {
        "deleted_chunks": len(ids_to_delete),
        "source": source_filename
    }