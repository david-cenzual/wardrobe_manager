import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


def load_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def test_categories_cover_every_schema_type_exactly_once():
    schema = load_json(ROOT / "docs" / "data" / "wardrobe.schema.json")
    types = schema["$defs"]["item"]["properties"]["type"]["enum"]
    data = load_json(ROOT / "docs" / "data" / "categories.json")

    mapped = [item_type for group in data["categories"] for item_type in group["types"]]

    assert set(mapped) == set(types)
    assert len(mapped) == len(set(mapped))
