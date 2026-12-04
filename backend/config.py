from pydantic_settings import BaseSettings
from functools import lru_cache

class Settings(BaseSettings):
    groq_api_key: str = ""
    groq_model: str = "openai/gpt-oss-20b"
    chroma_db_path: str = "./chroma_db"
    upload_dir: str = "./data"
    max_file_size_mb: int = 50
    chunk_size: int = 500
    chunk_overlap: int = 50
    top_k_results: int = 5
    jwt_secret: str = "metricmind-dev-secret-change-in-prod"
    jwt_expire_minutes: int = 1440

    class Config:
        env_file = ".env"

@lru_cache()
def get_settings():
    return Settings()