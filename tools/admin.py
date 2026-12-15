#!/usr/bin/env python3
"""Local-only admin page for adding clothes to the wardrobe JSON.

Run from the repo root:

    python3 tools/admin.py

Then open http://127.0.0.1:8765 in your browser. The server binds to
localhost only, so it is never exposed on the network. It reads and writes
``docs/data/wardrobe.json`` directly (atomically).

Optional environment variables:
    PORT                 port to listen on (default 8765)
    WARDROBE_DATA_FILE   alternate JSON path (useful for testing)
"""

from __future__ import annotations

import json
import os
import re
import tempfile
from datetime import date
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
DATA_FILE = Path(
    os.environ.get("WARDROBE_DATA_FILE", ROOT / "docs" / "data" / "wardrobe.json")
)
PAGE_FILE = HERE / "admin.html"
HOST = "127.0.0.1"
PORT = int(os.environ.get("PORT", "8765"))

# Short, readable id prefixes for the built-in types.
PREFIXES = {
    # Dress shirts vs t-shirts get distinct prefixes.
    "formal shirt": "fs",
    "formal-shirt": "fs",
    "camisa": "cm",
    "camiseta": "ct",
    "pantalon": "pa",
    "pantalón": "pa",
    "shorts": "sh",
    "falda": "fa",
    "vestido": "ve",
    "sudadera": "su",
    "zapatos": "za",
    "chaqueta": "ch",
    "accesorio": "ac",
    "traje": "tr",
    # Older English categories, kept so existing data keeps working.
    "shirt": "t",
    "pants": "b",
    "skirt": "b",
    "shoes": "s",
    "outerwear": "o",
    "accessory": "a",
    "dress": "d",
    "suit": "u",
}


class ApiError(Exception):
    def __init__(self, message: str, status: int = 400):
        super().__init__(message)
        self.status = status


def load_data() -> dict:
    try:
        with DATA_FILE.open(encoding="utf-8") as handle:
            data = json.load(handle)
    except FileNotFoundError as exc:
        raise ApiError(f"Data file not found: {DATA_FILE}", 500) from exc
    except json.JSONDecodeError as exc:
        raise ApiError(f"Invalid JSON in {DATA_FILE}: {exc}", 500) from exc

    if isinstance(data, list):
        data = {"items": data}
    if not isinstance(data, dict) or not isinstance(data.get("items"), list):
        raise ApiError("Data must be an array of items or an object with an items array", 500)
    return data


def save_data(data: dict) -> None:
    """Write JSON atomically so a crash never leaves a half-written file."""
    DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
    fd, temp_path = tempfile.mkstemp(
        dir=DATA_FILE.parent, prefix=".wardrobe-", suffix=".json"
    )
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as handle:
            json.dump(data, handle, indent=2, ensure_ascii=False)
            handle.write("\n")
        os.replace(temp_path, DATA_FILE)
    except BaseException:
        if os.path.exists(temp_path):
            os.unlink(temp_path)
        raise


def next_id(items: list[dict], item_type: str) -> str:
    key = item_type.strip().lower()
    prefix = PREFIXES.get(key) or re.sub(r"[^a-z0-9]", "", key)[:2] or "x"
    pattern = re.compile(rf"^{re.escape(prefix)}-(\d+)$")
    highest = 0
    for item in items:
        match = pattern.match(str(item.get("id", "")))
        if match:
            highest = max(highest, int(match.group(1)))
    return f"{prefix}-{highest + 1:03d}"


def clean(value: object, limit: int = 500) -> str:
    return str(value or "").strip()[:limit]


class Handler(BaseHTTPRequestHandler):
    server_version = "WardrobeAdmin/1.0"

    def log_message(self, fmt: str, *args: object) -> None:
        # Keep the terminal quiet; errors are still reported in responses.
        pass

    def _send(self, status: int, body: bytes, content_type: str) -> None:
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(body)

    def _json(self, status: int, payload: dict) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self._send(status, body, "application/json; charset=utf-8")

    def _error(self, error: ApiError) -> None:
        self._json(error.status, {"ok": False, "error": str(error)})

    def _payload(self) -> dict:
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError as exc:
            raise ApiError("Invalid Content-Length") from exc
        if length <= 0 or length > 64_000:
            raise ApiError("Empty or oversized request body")
        try:
            payload = json.loads(self.rfile.read(length))
        except json.JSONDecodeError as exc:
            raise ApiError("Invalid JSON body") from exc
        if not isinstance(payload, dict):
            raise ApiError("Request body must be a JSON object")
        return payload

    def do_GET(self) -> None:  # noqa: N802 - stdlib naming
        path = urlparse(self.path).path
        try:
            if path in ("/", "/index.html"):
                self._send(200, PAGE_FILE.read_bytes(), "text/html; charset=utf-8")
            elif path == "/api/items":
                data = load_data()
                self._json(200, {
                    "ok": True,
                    "items": data["items"],
                    "updatedAt": data.get("updatedAt", ""),
                    "file": str(DATA_FILE),
                })
            else:
                self._json(404, {"ok": False, "error": "Not found"})
        except (ApiError, OSError) as exc:
            self._error(exc if isinstance(exc, ApiError) else ApiError(str(exc), 500))

    def do_POST(self) -> None:  # noqa: N802 - stdlib naming
        path = urlparse(self.path).path
        try:
            payload = self._payload()
            data = load_data()

            if path == "/api/items":
                name = clean(payload.get("name"))
                item_type = clean(payload.get("type"), 80)
                color = clean(payload.get("color"), 80)
                notes = clean(payload.get("notes"))
                if not name:
                    raise ApiError("Name is required")
                if not item_type:
                    raise ApiError("Type is required")
                if not color:
                    raise ApiError("Color is required")

                item: dict[str, str] = {
                    "id": next_id(data["items"], item_type),
                    "name": name,
                    "type": item_type,
                    "color": color,
                }
                if notes:
                    item["notes"] = notes
                data["items"].append(item)
                data["updatedAt"] = date.today().isoformat()
                save_data(data)
                self._json(201, {"ok": True, "item": item, "count": len(data["items"])})

            elif path == "/api/items/delete":
                item_id = clean(payload.get("id"), 120)
                if not item_id:
                    raise ApiError("Item id is required")
                before = len(data["items"])
                data["items"] = [
                    item for item in data["items"] if str(item.get("id")) != item_id
                ]
                if len(data["items"]) == before:
                    raise ApiError("Item not found", 404)
                data["updatedAt"] = date.today().isoformat()
                save_data(data)
                self._json(200, {"ok": True, "id": item_id, "count": len(data["items"])})

            else:
                self._json(404, {"ok": False, "error": "Not found"})
        except (ApiError, OSError) as exc:
            self._error(exc if isinstance(exc, ApiError) else ApiError(str(exc), 500))


def main() -> None:
    server = ThreadingHTTPServer((HOST, PORT), Handler)
    server.daemon_threads = True
    print(f"Wardrobe admin: http://{HOST}:{PORT}")
    print(f"Writing to: {DATA_FILE}")
    print("Press Ctrl+C to stop.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
