from __future__ import annotations

from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


BACKEND_DIR = Path(__file__).resolve().parents[1]
REPO_ROOT = BACKEND_DIR.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(REPO_ROOT / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    database_url: str = f"sqlite:///{(BACKEND_DIR / 'data' / 'en101.db').as_posix()}"
    chroma_persist_dir: str = str(BACKEND_DIR / "data" / "chroma")
    chroma_collection: str = "en101_engineering_records"
    chroma_host: str = ""
    chroma_port: int = 8001

    llm_mode: str = "grounded"  # "grounded" (offline) or "live" (OpenAI synthesis w/ fallback)
    openai_api_key: str = ""
    openai_model: str = "gpt-4o-mini"
    openai_embedding_model: str = "text-embedding-3-small"

    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000"
    auto_seed: bool = True

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


settings = Settings()
