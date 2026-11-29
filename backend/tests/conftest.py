import os
import sys
import tempfile
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND))

_db_dir = tempfile.mkdtemp(prefix="warechart-")
os.environ["DATABASE_URL"] = "sqlite:///" + str(Path(_db_dir) / "test.db")
os.environ["API_TOKEN"] = "test-token-value"
os.environ["CORS_ORIGINS"] = "http://localhost:3000"
os.environ["PYTHONDONTWRITEBYTECODE"] = "1"
