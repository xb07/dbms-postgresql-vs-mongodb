import os
from pathlib import Path
from typing import List


def _load_env_file():
    candidates = [
        Path(__file__).resolve().parent.parent.parent / ".env",  # backend/.env
        Path.cwd() / "backend" / ".env",
        Path.cwd() / ".env",
    ]
    for env_path in candidates:
        if env_path.is_file():
            with open(env_path, "r", encoding="utf-8") as f:
                for line in f:
                    line = line.strip()
                    if not line or line.startswith("#") or "=" not in line:
                        continue
                    key, val = line.split("=", 1)
                    key = key.strip()
                    val = val.strip().strip("'\"")
                    if key not in os.environ:
                        os.environ[key] = val
            break


_load_env_file()


class Settings:
    @property
    def HOST(self) -> str:
        return os.getenv("HOST", "0.0.0.0")

    @property
    def PORT(self) -> int:
        return int(os.getenv("PORT", "8000"))

    @property
    def DEBUG(self) -> bool:
        return os.getenv("DEBUG", "True").lower() in ("true", "1", "t")

    @property
    def CORS_ORIGINS(self) -> List[str]:
        return [
            origin.strip()
            for origin in os.getenv(
                "CORS_ORIGINS",
                "http://localhost:5173,http://127.0.0.1:5173",
            ).split(",")
            if origin.strip()
        ]

    # Database connection parameters
    @property
    def DB_HOST(self) -> str:
        return os.getenv("DB_HOST", "localhost")

    @property
    def DB_PORT(self) -> int:
        return int(os.getenv("DB_PORT", "5432"))

    @property
    def DB_NAME(self) -> str:
        return os.getenv("DB_NAME", "dbms_sales_app")

    @property
    def DB_USER(self) -> str:
        return os.getenv("DB_USER", "postgres")

    @property
    def DB_PASSWORD(self) -> str:
        return os.getenv("DB_PASSWORD", "")

    @property
    def DB_POOL_MIN_SIZE(self) -> int:
        return int(os.getenv("DB_POOL_MIN_SIZE", "2"))

    @property
    def DB_POOL_MAX_SIZE(self) -> int:
        return int(os.getenv("DB_POOL_MAX_SIZE", "10"))

    @property
    def conninfo(self) -> str:
        parts = [
            f"host={self.DB_HOST}",
            f"port={self.DB_PORT}",
            f"dbname={self.DB_NAME}",
            f"user={self.DB_USER}",
        ]
        if self.DB_PASSWORD:
            parts.append(f"password={self.DB_PASSWORD}")
        return " ".join(parts)


settings = Settings()
