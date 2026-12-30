import os
from pathlib import Path
from config import get_settings

settings = get_settings()


def get_user_upload_dir(user_id: int) -> str:
    path = os.path.join(settings.upload_dir, f"user_{user_id}")
    os.makedirs(path, exist_ok=True)
    return path


def get_user_file_path(user_id: int, filename: str) -> str:
    user_dir = Path(get_user_upload_dir(user_id)).resolve()
    safe_name = os.path.basename(filename)
    file_path = (user_dir / safe_name).resolve()
    if file_path.parent != user_dir:
        raise ValueError("Invalid filename.")
    return str(file_path)
