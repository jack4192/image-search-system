"""환경변수 설정. backend/.env 또는 셸 환경변수에서 읽는다."""
import os
from pathlib import Path

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
REPO_DIR = BACKEND_DIR.parent

load_dotenv(BACKEND_DIR / ".env")


def _bool(value: str | None, default: bool) -> bool:
    if value is None or value == "":
        return default
    return value.strip().lower() in ("1", "true", "yes", "on")


def _path(value: str | None, default: Path) -> Path:
    if not value:
        return default
    p = Path(value).expanduser()
    return p if p.is_absolute() else (REPO_DIR / p).resolve()


MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017/")
MONGO_DB = os.getenv("MONGO_DB", "image_db")

ES_URL = os.getenv("ES_URL", "https://localhost:9200")
ES_USERNAME = os.getenv("ES_USERNAME", "elastic")
ES_PASSWORD = os.getenv("ES_PASSWORD", "")
ES_VERIFY_CERTS = _bool(os.getenv("ES_VERIFY_CERTS"), False)
ES_CA_CERTS = os.getenv("ES_CA_CERTS") or None
ES_INDEX = os.getenv("ES_INDEX", "image_search_index")

# 이미지 파일이 들어 있는 폴더 (기본: 저장소에 포함된 샘플 200장)
IMAGE_DIR = _path(os.getenv("IMAGE_DIR"), REPO_DIR / "data" / "sample" / "images")

CORS_ORIGINS = [
    o.strip()
    for o in os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
    if o.strip()
]
