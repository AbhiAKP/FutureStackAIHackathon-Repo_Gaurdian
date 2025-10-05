from pathlib import Path
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    WORKSPACE_DIR: Path
    ARTIFACTS_DIR: Path
    CEREBRAS_API_KEY: str
    LLAMA_MODEL_ID: str = "llama-3.3-70b"
    BASE_URL: str = "http://localhost:8000"
    FRONTEND_URL: str = "http://localhost:5173"

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"

settings = Settings()
