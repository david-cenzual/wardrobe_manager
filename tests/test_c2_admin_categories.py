import json
import shutil
import threading
import urllib.error
import urllib.request
from http.server import ThreadingHTTPServer
from pathlib import Path

import pytest

from tools import admin


ROOT = Path(__file__).resolve().parents[1]


@pytest.fixture
def admin_server(monkeypatch, tmp_path):
    for name in ("wardrobe.json", "wardrobe.schema.json", "categories.json"):
        shutil.copy(ROOT / "docs" / "data" / name, tmp_path / name)

    monkeypatch.setattr(admin, "DATA_FILE", tmp_path / "wardrobe.json")
    monkeypatch.setattr(admin, "SCHEMA_FILE", tmp_path / "wardrobe.schema.json")

    server = ThreadingHTTPServer(("127.0.0.1", 0), admin.Handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        yield f"http://127.0.0.1:{server.server_port}", tmp_path
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=2)


def get_json(url):
    with urllib.request.urlopen(url, timeout=2) as response:
        return json.loads(response.read().decode("utf-8"))


def test_admin_items_exposes_agreed_category_groups(admin_server):
    base_url, _ = admin_server

    payload = get_json(f"{base_url}/api/items")
    groups = payload["categories"]

    assert [(group["id"], group["label"]) for group in groups] == [
        ("parte-superior", "Parte superior"),
        ("parte-inferior", "Parte inferior"),
        ("cuerpo-entero", "Cuerpo entero"),
        ("abrigo", "Abrigo y chaquetas"),
        ("calzado", "Calzado"),
        ("accesorio", "Accesorio"),
        ("ropa-interior", "Ropa interior"),
    ]
    assert "zapatillas" in next(g for g in groups if g["id"] == "calzado")["types"]
    assert "camiseta interior" in next(g for g in groups if g["id"] == "ropa-interior")["types"]


def test_admin_reports_missing_category_file(admin_server):
    base_url, data_dir = admin_server
    (data_dir / "categories.json").unlink()

    with pytest.raises(urllib.error.HTTPError) as error:
        get_json(f"{base_url}/api/items")

    assert error.value.code == 500
    payload = json.loads(error.value.read().decode("utf-8"))
    assert "categor" in payload["error"].lower()


def test_admin_reports_malformed_category_file(admin_server):
    base_url, data_dir = admin_server
    (data_dir / "categories.json").write_text(
        json.dumps([{"id": "incompleta"}]), encoding="utf-8"
    )

    with pytest.raises(urllib.error.HTTPError) as error:
        get_json(f"{base_url}/api/items")

    assert error.value.code == 500
    payload = json.loads(error.value.read().decode("utf-8"))
    assert "categor" in payload["error"].lower()
