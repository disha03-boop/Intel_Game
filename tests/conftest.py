import pytest
from fastapi.testclient import TestClient

from app import content, db, staff
from app.main import app


@pytest.fixture()
def client(tmp_path, monkeypatch):
    monkeypatch.setattr(db, "DB_PATH", tmp_path / "test.db")
    staff.TOKENS.clear()
    with TestClient(app) as c:
        yield c


@pytest.fixture()
def staff_headers(client):
    pin = str(content.load_config()["staff_pin"])
    token = client.post("/api/staff/login", json={"pin": pin}).json()["token"]
    return {"X-Staff-Token": token}


@pytest.fixture()
def catalog():
    return content.parse_catalog((content.CONTENT / "catalog.csv").read_text(encoding="utf-8"))
