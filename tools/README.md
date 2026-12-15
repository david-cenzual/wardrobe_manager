# Local wardrobe admin

A small, local-only webpage for adding clothes to the wardrobe JSON without hand-editing it. It has a name field, type dropdown (with custom option), color dropdown **and** color picker, and notes field. It also lists current items and lets you remove one.

## Run it

From the repo root:

```sh
python3 tools/admin.py
```

Open **http://127.0.0.1:8765** in your browser. Press `Ctrl+C` in the terminal to stop.

No dependencies beyond Python 3. The server binds to `127.0.0.1` only, so it is not reachable from other devices. Nothing is deployed to GitHub Pages — `tools/` sits outside the `docs/` folder that Pages serves.

## How it works

- Reads and writes `docs/data/wardrobe.json` (atomically, so the file is never left half-written).
- Generates a short id from the type, e.g. `t-004` for the fourth shirt.
- Sets `updatedAt` to today when you add or remove an item.
- Named colors are stored as names (`navy`, `beige`, …). The color picker stores a hex value (`#8a6f4e`) when you choose **Custom color…**; the dashboard understands both.
- After adding items, commit and push `docs/data/wardrobe.json` to update the public dashboard.

## Categories

Dress shirts and t-shirts are **separate types**, so they get separate counts and chart slices. Use `formal shirt` (English) or `camisa` (Spanish) for dress shirts, and `camiseta` for t-shirts. Built-in options: `formal shirt`, `camisa`, `camiseta`, `pantalon`, `shorts`, `falda`, `vestido`, `sudadera`, `zapatos`, `chaqueta`, `accesorio`, `traje`, plus “Otro tipo…” for anything else. Pick one spelling and stick to it — `formal shirt`, `camisa`, and `Formal shirt` count as different categories.

IDs use a short prefix per type: `fs-001` for a formal shirt, `cm-001` for a camisa, `ct-001` for a camiseta, `pa-001` for pantalones, etc. Older English types (`shirt`, `pants`, …) are still accepted.

## Optional environment variables

- `PORT` — change the port (default `8765`).
- `WARDROBE_DATA_FILE` — use a different JSON file (handy for testing).

Example:

```sh
PORT=9000 WARDROBE_DATA_FILE=/tmp/wardrobe-test.json python3 tools/admin.py
```

## Endpoints

- `GET /` — the admin page.
- `GET /api/items` — current items.
- `POST /api/items` — add an item (`name`, `type`, `color`, optional `notes`).
- `POST /api/items/delete` — remove an item by `id`.
