# Wardrobe dashboard

A zero-cost, static dashboard for a personal wardrobe. It reads a JSON file and shows counts by **type** and **color** plus two simple charts (Chart.js from a CDN). No backend, no build step, no accounts. Host it on GitHub Pages.

## How it works

- `index.html`, `styles.css`, `app.js` — the whole app (plain HTML/CSS/JS).
- `data/wardrobe.json` — your inventory. Each item has `id`, `type`, `color`, and optional `name`/`notes`.
- Counts and charts are derived from the items; there's nothing else to maintain.
- To update: edit `data/wardrobe.json`, commit, push. GitHub Pages re-serves the new file and the dashboard reflects it on reload (no caching used for the data fetch).

Example item:

```json
{ "id": "t-001", "name": "Navy crew tee", "type": "shirt", "color": "navy", "notes": "everyday" }
```

The file can be either an array of items or `{ "updatedAt": "YYYY-MM-DD", "items": [...] }`. Colors can be a named color (`navy`, `beige`, …) or a hex value (`#8a6f4e`).

Counts group by the exact `type` string, so pick one spelling per category. Dress shirts and t-shirts are separate types: use `formal shirt` (or `camisa`) for dress shirts and `camiseta` for t-shirts. Other built-in types are `pantalon`, `shorts`, `falda`, `vestido`, `sudadera`, `zapatos`, `chaqueta`, `accesorio`, and `traje`; any other string is allowed too. IDs are generated per type with a short prefix (`fs-001`, `cm-001`, `ct-001`, …).

For a local form that adds/removes items without hand-editing JSON, run `python3 tools/admin.py` from the repo root and open http://127.0.0.1:8765 (see `tools/README.md`). It is local-only and not served by GitHub Pages.

## Passphrase gate (not real security)

The page asks for a passphrase before showing the data. It is implemented entirely in `app.js` (`PASSPHRASE`) and a `sessionStorage` flag. This is a **casual-access deterrent only**: GitHub Pages files are public and anyone can read the source and see the passphrase. Do not put genuinely sensitive data in the JSON.

To change the passphrase: edit `PASSPHRASE` near the top of `docs/app.js`, commit, push. Change it from the default `wardrobe` before publishing.

To lock the dashboard, click **Lock**.

## Publish on GitHub Pages (free)

1. Push this repo to GitHub (target: `david-cenzual/wardrobe_manager`).
2. In the repo: **Settings → Pages**.
3. Set **Source** to **Deploy from a branch**, choose `main` (or your default branch) and folder **`/docs`**. Save.
4. Open the `https://<username>.github.io/<repo>/` URL shown by GitHub.

If you fork/rename or use a custom domain, nothing in the code needs to change (data is fetched with a relative URL).

## Notes

- Charts use Chart.js from a CDN, so an internet connection is needed for the graphics; counts/table still render without it.
- Styling uses Google Fonts with system fallbacks.
- No telemetry, cookies, or analytics.
