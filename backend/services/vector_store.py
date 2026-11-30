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


def get_or_create_collection(collection_name: str, db_path: str = "./chroma_db"):
    chroma_client = get_chroma_client(db_path)
    collection = chroma_client.get_or_create_collection(
        name=collection_name,
        metadata={"hnsw:space": "cosine"}
    )
    return collection


def index_document(chunks: List[dict], source_filename: str, collection_name: str = "documents", db_path: str = "./chroma_db") -> dict:
    embedding_model = get_embedding_model()
    col = get_or_create_collection(collection_name, db_path)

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

    col.add(
        embeddings=embeddings,
        documents=texts,
        metadatas=metadatas,
        ids=ids
    )

    return {
        "indexed_chunks": len(chunks),
        "collection": collection_name,
        "source": source_filename
    }


def search_similar(query: str, collection_name: str = "documents", db_path: str = "./chroma_db", top_k: int = 5, source_filter: Optional[str] = None) -> List[dict]:
    embedding_model = get_embedding_model()
    col = get_or_create_collection(collection_name, db_path)

    query_embedding = embedding_model.encode([query]).tolist()

    where_filter = {"source": source_filter} if source_filter else None

    results = col.query(
        query_embeddings=query_embedding,
        n_results=top_k,
        where=where_filter,
        include=["documents", "metadatas", "distances"]
    )

    hits = []
    for i in range(len(results["ids"][0])):
        hits.append({
            "chunk_id": results["ids"][0][i],
            "text": results["documents"][0][i],
            "metadata": results["metadatas"][0][i],
            "similarity_score": round(1 - results["distances"][0][i], 4)
        })

    return hits


def list_indexed_documents(collection_name: str = "documents", db_path: str = "./chroma_db") -> dict:
    col = get_or_create_collection(collection_name, db_path)
    count = col.count()

    results = col.get(include=["metadatas"])
    sources = list(set(m["source"] for m in results["metadatas"])) if results["metadatas"] else []

    return {
        "total_chunks": count,
        "indexed_documents": sources
    }


def delete_document(source_filename: str, collection_name: str = "documents", db_path: str = "./chroma_db") -> dict:
    col = get_or_create_collection(collection_name, db_path)

    results = col.get(where={"source": source_filename})
    ids_to_delete = results["ids"]

    if ids_to_delete:
        col.delete(ids=ids_to_delete)

    return {
        "deleted_chunks": len(ids_to_delete),
        "source": source_filename
    }