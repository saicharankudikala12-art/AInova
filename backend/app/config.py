"""Configuration loaded from environment variables with safe ₹0-budget defaults."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BACKEND_DIR.parent

# Load root .env first, then backend/.env if present (never commits real secrets)
load_dotenv(PROJECT_ROOT / ".env", override=False)
load_dotenv(BACKEND_DIR / ".env", override=False)


def _resolve_path(raw: str, default_relative: str) -> Path:
    value = raw.strip() if raw else default_relative
    path = Path(value)
    if not path.is_absolute():
        path = (BACKEND_DIR / path).resolve()
    return path


def _parse_origins(raw: str) -> list[str]:
    if not raw.strip():
        return ["http://localhost:5173", "http://127.0.0.1:5173"]
    return [origin.strip() for origin in raw.split(",") if origin.strip()]


@dataclass(frozen=True)
class Settings:
    app_name: str
    app_env: str
    app_version: str
    cors_origins: list[str]
    database_path: Path
    tools_seed_path: Path
    tools_catalog_dir: Path
    ai_provider: str
    ollama_base_url: str
    ollama_model: str
    gemini_api_key_configured: bool


def get_settings() -> Settings:
    return Settings(
        app_name=os.getenv("APP_NAME", "AI Nova API"),
        app_env=os.getenv("APP_ENV", "development"),
        app_version="0.2.0",
        cors_origins=_parse_origins(os.getenv("CORS_ORIGINS", "")),
        database_path=_resolve_path(os.getenv("DATABASE_PATH", ""), "./data/ainova.db"),
        tools_seed_path=_resolve_path(os.getenv("TOOLS_SEED_PATH", ""), "./data/tools.json"),
        tools_catalog_dir=_resolve_path(os.getenv("TOOLS_CATALOG_DIR", ""), "./data/catalog"),
        ai_provider=os.getenv("AI_PROVIDER", "none").strip().lower() or "none",
        ollama_base_url=os.getenv("OLLAMA_BASE_URL", "http://localhost:11434").strip(),
        ollama_model=os.getenv("OLLAMA_MODEL", "llama3.2").strip(),
        gemini_api_key_configured=bool(os.getenv("GEMINI_API_KEY", "").strip()),
    )
