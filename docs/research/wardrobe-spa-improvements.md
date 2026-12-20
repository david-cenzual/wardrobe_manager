# Wardrobe SPA improvement research

## Summary

This note reviews the current `wardrobe_manager` SPA and proposes concrete improvements grounded in primary sources. The app is already a clear, static, schema-driven inventory viewer (`docs/app.js`, `docs/data/wardrobe.schema.json`), but it only supports passive browsing (counts/charts/table). The highest-value next steps are features that help a person decide **whether to buy**, **what to wear more**, and **how to keep/use clothes longer**, while staying compatible with the current no-backend GitHub Pages model.

**Evidence vs. inference:** statements labeled with a source are evidence-based. Items labeled *Inference (for this codebase)* are design recommendations derived from the codebase and constraints; they are not claims from the cited sources.

## Current-state snapshot (codebase)

- **Delivery/hosting:** static SPA served from `docs/` (GitHub Pages-friendly). Data is loaded client-side with `fetch("./data/wardrobe.json", { cache: "no-store" })` (`docs/app.js`). GitHub Pages serves static files from a repository; this repo is already structured for that model. Source: `docs/README.md`, `docs/app.js`; GitHub Pages docs (GitHub Docs).
- **Data model:** each item requires `id`, `name`, `type`, `color`; `notes` optional. `type` is a closed Spanish enum in `docs/data/wardrobe.schema.json` (draft 2020-12). Colors are a known Spanish name or `#RRGGBB`. Source: `docs/data/wardrobe.schema.json`, `docs/README.md`.
- **Editing path:** manual JSON edit or local-only Python admin (`python3 tools/admin.py`) that validates type against the schema and writes atomically. No public write API. Source: `tools/README.md`, `tools/admin.py`.
- **UI/features:** client-side passphrase gate (explicitly not real security), four stats, bar chart by type, doughnut chart by color, full table. Spanish UI. Charts depend on Chart.js CDN; counts/table still render if Chart.js is unavailable. Source: `docs/index.html`, `docs/app.js`, `docs/README.md`.
- **Constraints/opportunities (inference):** no backend/auth/database; data is public in a public Pages repo; persistence can only be file-based (commit JSON) or browser-local (`localStorage` is origin-scoped and persists across sessions; it is not a sync mechanism). Good fit for computed insights, local preferences, import/export, and printable/shareable views. *Inference (for this codebase)*; localStorage behavior per MDN.

## Primary-source signals relevant to feature choices

- **Use clothes longer / increase utilization.** WRAP's UK clothing research found extending the average life of clothes by around three months (or ~9 extra days of active use) can reduce carbon, water and waste footprints by ~5–10% (and ~20–30% in the scenario modeled); it also found ~30% of clothing in an average wardrobe had not been worn for at least a year. This supports features that surface under-used items, outfit reuse, and "wear it more before buying" prompts. Source: WRAP, *Valuing our clothes: The true cost of how we design, use and dispose of clothing in the UK* (2012), Key findings/Sections 2–4; WRAP, *Valuing our clothes: The cost of UK fashion* (2017), context on use-phase/longevity.
- **Design/use for longevity and better decisions.** WRAP's longevity work frames extending clothing active life as a practical impact lever (care, repair, reuse, durability). This supports care/repair metadata and "cost-per-wear / active life" decision aids. Source: WRAP 2012/2017 reports (same pages/PDFs) and WRAP SCAP/longevity programme context.
- **System-level overproduction/underutilization.** Ellen MacArthur Foundation reports that clothing utilization has dropped and many garments are underused/discarded; a circular textiles system keeps clothes in use longer. This supports features that make existing wardrobe visible and discourage redundant purchases. Source: Ellen MacArthur Foundation, *A New Textiles Economy: Redesigning fashion’s future* (2017) report page/PDF.
- **Product attributes matter for interoperability/future-proofing.** Schema.org's `Product` defines common apparel-relevant properties (`color`, `size`, `material`, `category`, `brand`, `image`, `audience`), and `SizeSpecification` models size systems/groups/measurements. This supports optional metadata fields that remain understandable and exportable. Source: Schema.org `Product`, `SizeSpecification`.
- **Static-site constraint.** GitHub Pages is a static hosting service for files from a repository (no server-side app). Client persistence, when needed, must be browser-side (`localStorage`) or file commits. Source: GitHub Docs, *What is GitHub Pages?*; MDN `Window.localStorage`.

## Recommendations (concrete, for this app)

### A. Buying-decision support

#### A1. "Do I already have this?" purchase-check view
- [x] Grilled
- [x] Implemented
- **What:** Add a prominent search/filter panel (by type, color, season/occasion tags, keyword) and a "similar items" result when the user types a candidate purchase (e.g., "camiseta blanca básica"). Show matching items and a simple message: "Ya tienes N prendas similares" with links to the table rows.
- **Why it helps:** Makes wardrobe visibility actionable at the moment of purchase; WRAP found large unused portions of wardrobes and identifies extending active use/longevity as a major footprint-reduction lever, so surfacing existing substitutes can reduce redundant buying. *Inference:* duplicate avoidance is the mechanism; WRAP supports the underlying "use what you have / extend use" direction, not this exact UI.
- **Data/model changes:** None required for MVP (uses existing `name/type/color/notes`). Optional later: `category`/`subcategory` normalization and `tags`.
- **Complexity:** Small (client-side filtering over loaded `items` in `docs/app.js`; UI in `index.html`).
- **Sources:** WRAP 2012 report (unused-clothing/longevity findings); WRAP 2017 report. Codebase: `docs/app.js` already computes counts and renders table.

#### A2. Wardrobe-gap / "buy next" checklist (rule-based)
- [x] Grilled
- [x] Implemented
- **What:** A small "Cobertura del armario" panel that checks for basic category coverage (e.g., has at least one camiseta básica, camisa, pantalón vaquero, chaqueta/abrigo, calzado placeholder when modeled) and flags over/under-represented categories by comparing counts to user-set targets.
- **Why it helps:** Supports intentional buying decisions (fill gaps, not duplicates). EMF frames underutilization and overproduction as system problems; a personal gap view nudges buying toward utility. *Inference:* the specific checklist is a heuristic, not an EMF prescription.
- **Data/model changes:** Committed `docs/data/target.json` config file edited only via repo changes (no web editing, no localStorage); no change to item schema for MVP.
- **Complexity:** Small-Medium (small for fixed heuristics; medium if editable targets/import-export).
- **Sources:** Ellen MacArthur Foundation, *A New Textiles Economy* (2017). GitHub Pages static constraint: GitHub Docs. localStorage persistence: MDN.

#### A3. Cost-per-wear / value tracker (local-first)
- [ ] Grilled
- [ ] Implemented
- **What:** Add optional `purchasePrice`, `purchaseDate`, `currency`, and `wearCount` (or `lastWornAt`) fields; compute cost-per-wear and "never worn / rarely worn" badges. Because Pages has no backend, store `wearCount` updates in `localStorage` keyed by item `id` and offer JSON export/import for backup.
- **Why it helps:** Makes "value" visible and encourages using owned items longer before replacing them. WRAP's evidence that extending active life reduces impacts supports making active use measurable. *Inference:* cost-per-wear formula is a common decision aid; the primary evidence here is about active-life extension.
- **Data/model changes:** Extend schema with optional numeric/date/string fields; keep required fields unchanged for backward compatibility. Add schema version note in docs.
- **Complexity:** Medium (schema + admin form + UI + localStorage merge/export). 
- **Sources:** WRAP 2012 (active-life extension); Schema.org `Product` (structured product attributes like `price`/offers exist in product modeling generally; for local wardrobe, simple fields are enough) and MDN localStorage. Codebase: `tools/admin.py` currently validates against enum and fixed fields.

### B. Style / wardrobe composition insights

#### B1. Palette and neutrality analysis
- [x] Grilled
- [x] Implemented
- **What:** Show color distribution with percentages, "colores principales", and simple groups (neutros/cálidos/fríos) based on the existing color map/hex values. Highlight near-duplicate colors.
- **Why it helps:** Helps users understand their actual palette and buy items that combine with what they own. *Inference:* style-cohesion benefit is UX reasoning; not directly measured by WRAP/EMF.
- **Data/model changes:** None; optionally add `colorFamily` computed at runtime.
- **Complexity:** Small.
- **Sources:** Codebase color normalization in `docs/app.js`; *Inference* for styling outcome.

#### B2. Outfit-role / occasion coverage
- [ ] Grilled
- [ ] Implemented
- **What:** Add optional `occasion` (trabajo, casual, deporte, evento, casa), `season` (todo el año, verano, invierno, entretiempo), and `formality` fields; show charts/matrix for coverage (e.g., "trabajo-verano"). 
- **Why it helps:** Buying decisions are often occasion-specific; coverage views reveal real gaps. Also supports selecting clothes by context, increasing use of existing items (aligned with WRAP active-use direction). *Inference:* matrix design.
- **Data/model changes:** Optional enum/string fields in schema + admin + filters. 
- **Complexity:** Medium.
- **Sources:** WRAP 2012 (active use/longevity direction); Schema.org `Product`/`additionalProperty` pattern for extra characteristics; codebase schema enum pattern.

#### B3. "Most worn / least worn" and dormancy list (local-first)
- [ ] Grilled
- [ ] Implemented
- **What:** A list of items with no wears in N days (from localStorage wear log) and "favorites" surfaced first.
- **Why it helps:** Directly operationalizes WRAP's finding that a meaningful share of wardrobes sits unused; prompts repair, outfit planning, donation, or no-buy. 
- **Data/model changes:** `wearLog` in localStorage (or optional `lastWornAt` in JSON). Export/import required.
- **Complexity:** Medium.
- **Sources:** WRAP 2012 (30% unworn for at least a year finding); MDN localStorage.

### C. Missing clothing types / taxonomy

#### C1. Expand schema taxonomy to real wardrobe coverage
- [x] Grilled
- [x] Implemented
- **What:** Extend `type` enum to cover missing real-world categories. Based on current schema/readme, the model is clothing-only and excludes accessories and shoes; it also misses common basics present in real wardrobes.
- **Why it helps:** Users cannot track what the schema cannot represent; missing categories distort stats and buying decisions (e.g., shoe/outerwear gaps invisible). Schema.org's product model includes broad apparel/size attributes, indicating these are normal product descriptors. *Inference:* exact category list for this personal app.
- **Data/model changes:** Update `docs/data/wardrobe.schema.json` enum; update admin type labels/grouping; migrate existing data only if renaming.
- **Complexity:** Small for enum additions, Medium if adding a higher-level `category` field.
- **Proposed additions (inference, validate with user):**
  - **Calzado:** zapatillas deportivas, zapatillas, zapatos, botas, botines, sandalias, mocasines.
  - **Accesorios:** cinturón, gorra, sombrero, bufanda, guantes, bolso/mochila, reloj (or keep accessories optional/separate).
  - **Ropa interior/básicos:** calcetines, ropa interior, sujetador, pijama already exists but "ropa interior" missing.
  - **Prendas exteriores / capas:** quizás separar "ropa deportiva" genérica en piezas concretas.
- **Sources:** Schema.org `Product` (`size`, `color`, `material`, `category` show apparel is modeled as structured product data); codebase `docs/data/wardrobe.schema.json` and `docs/README.md` ("sin accesorios").

#### C2. Add a parent `category` field (garment family)
- [x] Grilled
- [x] Implemented
- **What:** Derive `category` (parte superior, parte inferior, cuerpo entero, abrigo, calzado, accesorio, ropa interior) from the closed `type` enum via `docs/data/categories.json`; no category is stored per item.
- **Why it helps:** Stable analytics even when `type` is detailed; enables "tops vs bottoms" balance and better charts. Reduces pressure to overload `type`.
- **Data/model changes:** New `docs/data/categories.json` mapping file; no per-item schema field and no backfill/migration (grilled decision).
- **Complexity:** Medium (mapping + UI/chart/admin updates).
- **Sources:** Schema.org `Product.category` (category concept); *Inference* for the specific taxonomy.

### D. Preference / favorite tracking

#### D1. Favorites, wishlist, and "would rebuy"
- [ ] Grilled
- [ ] Implemented
- **What:** Add item flags: `favorite`, `wouldRebuy`, `wishlist` (or separate wishlist list). In static mode, store user flags in localStorage and merge on render; allow export/import.
- **Why it helps:** Captures preference signals for future buying ("buy more like this") and avoids bad repeats. Supports using preferred items more. *Inference:* preference mechanism; aligns with WRAP longevity/use-more direction.
- **Data/model changes:** Optional booleans in JSON schema, or local-only overlay. Wishlist can be `docs/data/wishlist.json` or localStorage.
- **Complexity:** Small-Medium.
- **Sources:** MDN localStorage; WRAP 2012 (active use). 

#### D2. Fit/comfort ratings
- [ ] Grilled
- [ ] Implemented
- **What:** Optional `fit` (pequeña/ok/grande), `comfort` (1–5), `status` (activa, reparar, donar, vender).
- **Why it helps:** Buying decisions improve when users remember what fit/comfort worked; status supports lifecycle extension/second life. WRAP highlights reuse/longer life pathways. 
- **Data/model changes:** Optional enum/number fields in schema; admin controls.
- **Complexity:** Medium.
- **Sources:** WRAP 2012/2017 (reuse/longevity/life extension context); Schema.org SizeSpecification shows fit/size can be structured.

### E. Other high-value static-SPA features

#### E1. Filterable/sortable table + saved views
- [x] Grilled
- [x] Implemented
- **What:** Add text search, type/color filters, sort by name/type/color/date added, and quick filter chips.
- **Why it helps:** The table is currently static; discoverability is required for purchase-check and style review. 
- **Data/model changes:** None.
- **Complexity:** Small.
- **Sources:** *Inference*; codebase `docs/app.js` renders full table only.

#### E2. Local image thumbnails (careful)
- [ ] Grilled
- [ ] Implemented
- **What:** Optional `image` field pointing to a local `docs/images/...` file or data URL (not recommended). Better: local-only image preview via FileReader stored in IndexedDB/localStorage is risky for size; safest is repo-stored optimized images.
- **Why it helps:** Visual recognition is faster than names for wardrobe decisions.
- **Data/model changes:** Optional `image` URL/path field; image assets in repo.
- **Complexity:** Medium (asset handling/perf). 
- **Sources:** Schema.org `Product.image`; GitHub Pages static hosting constraint.

#### E3. Data export/import and backup
- [x] Grilled
- [ ] Implemented
- **What:** Buttons to export current JSON (including local overlay merges) and import a JSON file for local preview. For GitHub Pages, real persistence remains commit-to-repo.
- **Why it helps:** Reduces fear of data loss; enables local experimentation before committing.
- **Data/model changes:** None; uses existing JSON format.
- **Complexity:** Small-Medium.
- **Sources:** MDN localStorage (origin-scoped, local persistence); GitHub Pages static model.

#### E4. Accessibility and trust fixes
- [x] Grilled
- [x] Implemented
- **What:** Remove/replace misleading "private" messaging or make it explicit on-screen that the passphrase is not real security (README already says this). Add keyboard focus styles checks, color-contrast checks, and chart/table text alternatives. Keep charts optional when CDN fails (already partially handled).
- **Why it helps:** Prevents false security expectations; improves usability. 
- **Data/model changes:** None.
- **Complexity:** Small.
- **Sources:** Codebase `docs/app.js` and `docs/README.md` security note; Chart.js is loaded from CDN in `index.html` so offline/CDN failure is possible.

#### E5. "Care & lifecycle" metadata
- [ ] Grilled
- [ ] Implemented
- **What:** Optional fields: `material`, `care`, `repairStatus`, `purchaseDate`, `lastWornAt`, `disposalStatus`.
- **Why it helps:** WRAP identifies care/longevity/reuse as key levers; tracking care and repair supports longer active life.
- **Data/model changes:** Optional schema fields.
- **Complexity:** Medium.
- **Sources:** WRAP 2012/2017; Schema.org `Product.material`.

## Suggested prioritization (roadmap)

### Phase 1 — Quick wins (Small, no schema break)
1. **A1 Purchase-check search/filter** + **E1 filterable table**. *Impact: high for buying decisions; low risk.*
2. **B1 Palette/composition percentages** using existing data. *Impact: medium.*
3. **E4 Security/UX copy + robustness** (clear "not real security" note in UI, empty/loading/error states). *Impact: trust.*
4. **E3 Export JSON**. *Impact: safety for future local features.*

### Phase 2 — Schema-light decision support (Small-Medium)
1. **C1 Add missing `type` enum values** (especially shoes/accessories if desired) and group types in UI/admin.
2. **A2 Gap checklist** with targets stored in committed `docs/data/target.json`.
3. **D1 Favorites/wishlist (local overlay)** with export/import.

### Phase 3 — Lifecycle/value features (Medium)
1. **A3/B3 Wear tracking + cost-per-wear + dormancy** (localStorage overlay + export/import).
2. **D2 Fit/comfort/status** fields in schema/admin.
3. **B2 Occasion/season coverage**.

### Phase 4 — Richer but heavier (Medium-Large)
1. **C2 Derived parent category** (done; no migration needed).
2. **E2 Images** (repo-managed assets or careful local storage strategy).
3. Optional: local edit mode that generates JSON patch/download for commit (still static; no backend). *Inference.*

## Constraints and opportunities specific to this codebase

- **Static JSON, no backend:** all insights must be computed client-side from `docs/data/wardrobe.json`; writes cannot be persisted server-side on GitHub Pages. Opportunity: deterministic, private-by-default local computations in browser. (GitHub Docs Pages; codebase).
- **Client-side only "gate":** `docs/app.js` contains the passphrase and data is publicly accessible on Pages; do not add sensitive personal data. (Codebase/README).
- **Schema-driven types:** `tools/admin.py` enforces schema enum; any taxonomy change must update schema, admin UI, and possibly normalization/migration. (Codebase).
- **Spanish UI/data:** new labels/fields should follow Spanish naming and existing tone. (Codebase).
- **Chart.js CDN dependency:** charts already fail gracefully; keep this resilience for new charts. (Codebase).
- **localStorage is viable for personal preferences:** good for favorites/targets/wear logs, but origin-specific, browser-specific, and clearable; provide export/import. (MDN).
- **GitHub Pages deployment path `/docs`:** keep new notes/assets outside app-critical paths or ensure they do not affect loading; avoid build steps. (Codebase/README, GitHub Docs).

## Sources

### Primary / official sources consulted

1. WRAP. *Valuing our clothes: The true cost of how we design, use and dispose of clothing in the UK (2012).* Report page (archived content page, includes key findings and PDF): https://www.wrap.ngo/resources/report/valuing-our-clothes-true-cost-how-we-design-use-and-dispose-clothing-uk-2012 (PDF: https://www.wrap.ngo/sites/default/files/2021-01/WRAP-valuing-our-clothes-2012-07-11.pdf)
2. WRAP. *Valuing our clothes: The cost of UK fashion (2017).* Report page: https://www.wrap.ngo/resources/report/valuing-our-clothes-cost-uk-fashion (PDF: https://www.wrap.ngo/sites/default/files/2020-10/WRAP-valuing-our-clothes-the-cost-of-uk-fashion_WRAP.pdf)
3. Ellen MacArthur Foundation. *A New Textiles Economy: Redesigning fashion’s future* (2017). Report page: https://www.ellenmacarthurfoundation.org/a-new-textiles-economy (PDF: https://content.ellenmacarthurfoundation.org/m/6d5071bb8a5f05a2/original/A-New-Textiles-Economy-Redesigning-fashions-future.pdf)
4. Schema.org. *Product.* https://schema.org/Product
5. Schema.org. *SizeSpecification.* https://schema.org/SizeSpecification
6. MDN Web Docs. *Window: localStorage property.* https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage
7. Chart.js. *Chart.js documentation (latest).* https://www.chartjs.org/docs/latest/
8. GitHub Docs. *What is GitHub Pages?* https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages

### Codebase sources (local)

- `docs/README.md`
- `docs/index.html`
- `docs/app.js`
- `docs/styles.css`
- `docs/data/wardrobe.json`
- `docs/data/wardrobe.schema.json`
- `tools/admin.py`
- `tools/README.md`

## Notes on evidence limits

- The web search API was unavailable in this environment (HTTP 402), so source discovery used direct fetches of known primary-source domains (WRAP, Ellen MacArthur Foundation, Schema.org, MDN, Chart.js, GitHub Docs). The recommendations cite those primary sources.
- WRAP/EMF sources support the *direction* (longer active life, utilization, reuse, better decisions) more than specific UI features; feature designs are marked as inferences where applicable.
- No consumer-survey primary dataset was directly analyzed beyond the cited WRAP report pages/PDF links; if needed, the WRAP PDFs can be downloaded and quoted with page-level citations in a follow-up pass.
