import os
from pathlib import Path
from typing import List
from psycopg.conninfo import make_conninfo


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
    _DB_FIELDS = ("HOST", "PORT", "NAME", "USER", "PASSWORD")
    _LEGACY_DB_KEYS = tuple(f"DB_{field}" for field in _DB_FIELDS)

    @property
    def HOST(self) -> str:
        return os.getenv("HOST", "0.0.0.0")

    @property
    def PORT(self) -> int:
        return int(os.getenv("PORT", "8000"))

    @property
    def DEBUG(self) -> bool:
        return os.getenv("DEBUG", "False").lower() in ("true", "1", "t")

    @property
    def CORS_ORIGINS(self) -> List[str]:
        origins = [
            origin.strip()
            for origin in os.getenv(
                "CORS_ORIGINS",
                "http://localhost:5173,http://127.0.0.1:5173",
            ).split(",")
            if origin.strip()
        ]
        if "*" in origins:
            raise ValueError("CORS_ORIGINS must list explicit origins; wildcard origins are not allowed with credentials.")
        return origins

    @property
    def DB_TARGET(self) -> str:
        target = os.getenv("DB_TARGET", "local").strip().lower()
        if target not in {"local", "neon"}:
            raise ValueError("Unsupported DB_TARGET; expected 'local' or 'neon'.")
        return target

    def _uses_legacy_local_settings(self) -> bool:
        """Use old DB_* values only when no target or target-specific values were set."""
        if "DB_TARGET" in os.environ or self.DB_TARGET != "local":
            return False
        target_keys = tuple(
            f"{prefix}_DB_{field}"
            for prefix in ("LOCAL", "NEON")
            for field in self._DB_FIELDS
        )
        if any(key in os.environ for key in target_keys):
            return False
        return any(key in os.environ for key in self._LEGACY_DB_KEYS)

    def _db_value(self, field: str, default: str) -> str:
        target = self.DB_TARGET
        target_key = f"{target.upper()}_DB_{field}"
        value = os.getenv(target_key)
        if value is not None:
            return value

        # Compatibility for existing local .env files. This fallback is disabled
        # as soon as DB_TARGET or any LOCAL_DB_*/NEON_DB_* setting is supplied.
        if target == "local" and self._uses_legacy_local_settings():
            legacy_value = os.getenv(f"DB_{field}")
            if legacy_value is not None:
                return legacy_value

        if target == "neon" and field in {"HOST", "NAME", "USER", "PASSWORD"}:
            raise ValueError(f"NEON_DB_{field} must be configured when DB_TARGET=neon.")
        return default

    # Database connection parameters retain their public names for existing consumers.
    @property
    def DB_HOST(self) -> str:
        return self._db_value("HOST", "localhost")

    @property
    def DB_PORT(self) -> int:
        return int(self._db_value("PORT", "5432"))

    @property
    def DB_NAME(self) -> str:
        return self._db_value("NAME", "dbms_sales_app")

    @property
    def DB_USER(self) -> str:
        return self._db_value("USER", "postgres")

    @property
    def DB_PASSWORD(self) -> str:
        return self._db_value("PASSWORD", "")

    @property
    def DB_POOL_MIN_SIZE(self) -> int:
        return int(os.getenv("DB_POOL_MIN_SIZE", "2"))

    @property
    def DB_POOL_MAX_SIZE(self) -> int:
        return int(os.getenv("DB_POOL_MAX_SIZE", "10"))

    @property
    def conninfo(self) -> str:
        parameters = {
            "host": self.DB_HOST,
            "port": self.DB_PORT,
            "dbname": self.DB_NAME,
            "user": self.DB_USER,
            "password": self.DB_PASSWORD,
        }
        if self.DB_TARGET == "neon":
            parameters["sslmode"] = "require"
            parameters["channel_binding"] = "require"
        return make_conninfo("", **parameters)


settings = Settings()
