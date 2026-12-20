# wardrobe_manager

Personal, zero-cost wardrobe dashboard. The app lives in [`docs/`](docs/README.md) and is designed to be served directly by GitHub Pages from the `/docs` folder.

- Update inventory: edit `docs/data/wardrobe.json` and push.
- View: counts by category/type/color, three charts, and a full item table.
- Access: simple client-side passphrase gate (see `docs/README.md`; not real security).
- Add items locally: `python3 tools/admin.py` → http://127.0.0.1:8765 (see `tools/README.md`).

See `docs/README.md` for setup, data format, and GitHub Pages publishing steps.
