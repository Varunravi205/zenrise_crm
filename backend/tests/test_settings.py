import importlib
import sys
from pathlib import Path

import pytest


@pytest.fixture
def backend_root() -> Path:
    return Path(__file__).resolve().parents[1]


def test_settings_loads_env_from_backend_directory(monkeypatch, backend_root):
    monkeypatch.chdir(backend_root.parent)
    monkeypatch.delenv("SUPABASE_URL", raising=False)
    monkeypatch.delenv("SUPABASE_SERVICE_ROLE_KEY", raising=False)
    monkeypatch.delenv("SUPABASE_JWT_SECRET", raising=False)

    sys.path.insert(0, str(backend_root))

    import app.config as config

    importlib.reload(config)

    assert config.settings.supabase_url == "https://gqexjuemxkmpitypvykz.supabase.co"
    assert config.settings.supabase_service_role_key.startswith("eyJhbGciOi")
    assert config.settings.supabase_jwt_secret.startswith("vT4VXOdC12")
