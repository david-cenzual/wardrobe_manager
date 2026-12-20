import json
from pathlib import Path

from tools import admin


ROOT = Path(__file__).resolve().parents[1]


def test_next_id_uses_agreed_prefixes_for_new_taxonomy_types():
    # Agreed C1 IDs: shoes + everyday accessories.
    expected = {
        "zapatillas deportivas": "zd-001",
        "zapatillas": "za-001",
        "zapatos": "zp-001",
        "botas": "bt-001",
        "botines": "bti-001",
        "sandalias": "sa-001",
        "mocasines": "mc-001",
        "cinturón": "ce-001",
        "gorra": "go-001",
        "sombrero": "so-001",
        "bufanda": "bu-001",
        "guantes": "gu-001",
        "bolso": "bol-001",
        "mochila": "moc-001",
    }

    for item_type, item_id in expected.items():
        assert admin.next_id([], item_type) == item_id


def test_schema_and_docs_reflect_c1_scope():
    schema = json.loads((ROOT / "docs/data/wardrobe.schema.json").read_text(encoding="utf-8"))
    types = schema["$defs"]["item"]["properties"]["type"]["enum"]

    # New C1 types must be present.
    for item_type in [
        "zapatillas deportivas",
        "zapatillas",
        "zapatos",
        "botas",
        "botines",
        "sandalias",
        "mocasines",
        "cinturón",
        "gorra",
        "sombrero",
        "bufanda",
        "guantes",
        "bolso",
        "mochila",
    ]:
        assert item_type in types

    # Scope wording must no longer claim "sin accesorios".
    schema_text = (ROOT / "docs/data/wardrobe.schema.json").read_text(encoding="utf-8").lower()
    readme_text = (ROOT / "docs/README.md").read_text(encoding="utf-8").lower()
    admin_html_text = (ROOT / "tools/admin.html").read_text(encoding="utf-8").lower()
    tools_readme_text = (ROOT / "tools/README.md").read_text(encoding="utf-8").lower()

    assert "sin accesorios" not in schema_text
    assert "sin accesorios" not in readme_text
    assert "sin accesorios" not in admin_html_text
    assert "sin accesorios" not in tools_readme_text

    # The no-custom-types rule remains explicit.
    assert "tipos personalizados" in readme_text
    assert "tipos personalizados" in admin_html_text
    assert "tipos personalizados" in tools_readme_text
