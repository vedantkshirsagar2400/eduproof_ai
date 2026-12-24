import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent


def _load_dotenv_if_present() -> None:
    """Lightweight .env loader without extra external dependencies."""
    env_path = BASE_DIR / ".env"
    if not env_path.exists():
        return
    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip().strip('"').strip("'")
        os.environ.setdefault(key, value)


_load_dotenv_if_present()


class Config:
    SECRET_KEY = os.environ.get("SECRET_KEY", "eduproof-dev-ephemeral-secret-change-in-production")
    SQLALCHEMY_DATABASE_URI = os.environ.get(
        "DATABASE_URL", f"sqlite:///{BASE_DIR / 'eduproof_ai.db'}"
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    UPLOAD_FOLDER = Path(os.environ.get("UPLOAD_FOLDER", str(BASE_DIR / "uploads"))).resolve()
    SAMPLE_DOCS_FOLDER = (BASE_DIR / "sample_docs").resolve()
    MAX_CONTENT_LENGTH = int(os.environ.get("MAX_UPLOAD_MB", "20")) * 1024 * 1024
    CORS_ORIGINS = [
        o.strip()
        for o in os.environ.get(
            "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
        ).split(",")
        if o.strip()
    ]
    ALLOWED_EXTENSIONS = {
        "pdf",
        "jpg",
        "jpeg",
        "png",
        "txt",
        "md",
        "docx",
        "py",
        "js",
        "ts",
        "java",
        "cpp",
        "c",
        "csv",
        "json",
    }
    AI_MODE = os.environ.get("AI_MODE", "demo").lower()
    OCR_PROVIDER = os.environ.get("OCR_PROVIDER", "demo").lower()
    OPENAI_API_KEY = os.environ.get("OPENAI_API_KEY", "")
    OPENAI_MODEL = os.environ.get("OPENAI_MODEL", "gpt-4o-mini")
    HUGGINGFACE_API_TOKEN = os.environ.get("HUGGINGFACE_API_TOKEN", "")
    TROCR_MODEL = os.environ.get("TROCR_MODEL", "microsoft/trocr-base-handwritten")
    EMBEDDING_MODEL = os.environ.get("EMBEDDING_MODEL", "sentence-transformers/all-MiniLM-L6-v2")
    TOKEN_MAX_AGE_SECONDS = int(os.environ.get("TOKEN_MAX_AGE_SECONDS", str(60 * 60 * 24 * 7)))

    @classmethod
    def is_demo_mode(cls) -> bool:
        if cls.AI_MODE == "openai" and cls.OPENAI_API_KEY:
            return False
        if cls.AI_MODE == "huggingface" and cls.HUGGINGFACE_API_TOKEN:
            return False
        return True
