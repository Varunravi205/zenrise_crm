import os
from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


BACKEND_DIR = Path(__file__).resolve().parent.parent
ENV_FILE = BACKEND_DIR / ".env"


def _load_env_file(env_file: Path) -> dict[str, str]:
    values: dict[str, str] = {}

    if not env_file.exists():
        return values

    for raw_line in env_file.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue

        key, value = line.split("=", 1)
        values[key.strip()] = value.strip().strip('"\'')

    return values


ENV_VALUES = _load_env_file(ENV_FILE)
for key, value in ENV_VALUES.items():
    os.environ[key] = value


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=None, extra="ignore")

    supabase_url: str
    supabase_service_role_key: str
    supabase_jwt_secret: str
    allowed_origins: str = "http://localhost:3000"
    app_env: str = "development"

    def __init__(self, **data):
        resolved_data = dict(data)
        field_env_map = {
            "supabase_url": "SUPABASE_URL",
            "supabase_service_role_key": "SUPABASE_SERVICE_ROLE_KEY",
            "supabase_jwt_secret": "SUPABASE_JWT_SECRET",
            "allowed_origins": "ALLOWED_ORIGINS",
            "app_env": "APP_ENV",
        }

        for field_name, env_name in field_env_map.items():
            if field_name in resolved_data:
                continue

            env_value = ENV_VALUES.get(env_name) or os.getenv(env_name)
            if env_value is not None:
                resolved_data[field_name] = env_value

        super().__init__(**resolved_data)

    @property
    def allowed_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.allowed_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
