# Architecture

VetCare 3D is a static single-page app. All animal knowledge lives in JSON **content packs**; the code never names a species. User data (tracker, progress, settings) stays in the browser.

```
            ┌──────────────────────────── browser ────────────────────────────┐
 packs ───▶ │ core/content.js ──▶ App.jsx (route, settings, pack cache) ──▶ pages │
 (static    │                                         │                          │
  JSON/GLB  │   viewer/AnatomyViewer ◀── Explore ◀────┤                          │
  or CMS)   │   viewer/Scene                          │                          │
            │   core/tracker.js (localStorage) ◀──▶ Animals ──▶ core/analysis.js │
            │   core/progress.js, analytics.js, i18n.js, storage.js              │
            └──────────────────────────────────────────────────────────────────┘
```

## Modules

| Module | Responsibility |
|---|---|
| `src/App.jsx` | Hash router, settings (theme, scenery, quality, text size, locale), on-demand pack loading (`requestPack` / `getPack`) shared by every page. |
| `src/core/content.js` | Content source abstraction. `static` reads `public/packs`; `cms` reads the same shapes from a headless CMS (`VITE_CONTENT_SOURCE=cms`). `loadPack` fetches every file listed in `manifest.files` plus locale overlays. |
| `src/viewer/AnatomyViewer.jsx` | R3F canvas: realistic model layers (`GlbLayer`), proxy structures, picking, highlight, isolate, clipping, camera rig, loading indicator, hover labels. |
| `src/viewer/Scene.jsx` | Procedural scenery per preset (sky shader, canvas-generated ground textures, instanced grass, fences, kennel, pen, hutch, perch room). No downloads. |
| `src/viewer/geometry.js` | Builds proxy geometry from primitive descriptions (sphere, capsule, tube, box, mirrored pairs) at two detail levels. |
| `src/core/tracker.js` | "My animals" store: animals, check-in logs, health events. Subscribable hook, export/import, photo downscaling. |
| `src/core/analysis.js` | Pure analysis engine: growth band interpolation, trend slopes, rule evaluation (`pctChange`, `outOfRange`, `belowGrowthCurve`, `missingLog`), built-in checks, reminders, next check-in. |
| `src/core/progress.js` | Learning progress (structures explored, playbooks, quizzes, sessions). |
| `src/core/analytics.js` | Event hooks (`structure_view`, `playbook_complete`, `quiz_complete`, sessions) to an optional endpoint. |
| `scripts/validate-packs.mjs` | Validates every pack before build: required fields, cross-references (`focus` ids), remedy safety rules, model files, credits. |
| `tools/models/` | Offline asset pipeline (not shipped): download, normalise, de-stand, simplify, compress, wire manifests, silhouettes, thumbnails. |

## Routing

| Hash | Page |
|---|---|
| `#/` | Home |
| `#/:pack/:tab[/:sub][?focus=a,b]` | Pack pages: `explore`, `breeds`, `playbooks`, `remedies`, `symptoms`, `clinical`, `quiz`, `progress`. `focus` highlights structures in 3D. |
| `#/animals`, `#/animals/new`, `#/animals/:id` | Tracker (not tied to one pack; loads each tracked species' pack on demand) |
| `#/credits` | Model attribution |

Hash routing keeps the app deployable as plain static files (CDN, Capacitor) with no server rewrites.

## 3D viewer

**Layers.** `manifest.systems` defines the layer list (skin, muscles, skeleton, organs, heart & vessels; packs can add more). `manifest.model.layers` maps a system to a realistic GLB (high/low LOD). A system without a GLB is drawn with its proxy geometry.

**Picking on unsegmented models.** Free/realistic models are single meshes, so a tap returns a point, not a part. The viewer finds the **nearest proxy structure of the tapped layer's system** (vertex-distance search over that system's proxy geometry, sampled for large meshes). Proxies are invisible on realistic layers, except for the selected or focused structure, which is drawn as a glowing overlay through the model. When segmented, licensed models arrive, they can use exact mesh-name mapping instead (`structure.meshNames`, `model.type: "glb"`), with no UI change.

**Clipping.** One `THREE.Plane` applied to both GLB and proxy materials (`localClippingEnabled`). The Y-axis slider is scaled by `camera.height`.

**Performance.** Models are meshopt-compressed and quantised (≈0.2–1.2 MB per skeleton, 1–6 MB per textured body). Settings → *3D quality: Low* loads the low LOD, disables antialiasing and shadows, and uses fewer proxy segments. Scenery can be switched off.

**Coordinate frame.** Every model and proxy uses +x = head, +y = up, +z = animal's right, ground at y = 0, body length ≈ 1.8 units.

## Data & state

| Data | Where | Notes |
|---|---|---|
| Content packs | `public/packs` (or CMS) | Versioned via `manifest.version`; validated at build |
| Tracker | `localStorage["vetcare3d.tracker.v1"]` | Device only; JSON backup/restore |
| Progress | `localStorage` via `progress.js` | |
| Settings | `localStorage["vetcare3d.settings"]` | |
| Offline cache | Service worker (`public/sw.js`) | Shell cache-first; packs network-first with cache fallback; "Download for offline" pre-caches a pack including its GLBs |

All `localStorage` access goes through `storage.js`, which never throws (private mode, blocked storage).

## Theming

Design tokens are CSS variables in `src/styles.css` (`:root` light; `[data-theme='dark']` dark). `src/styles-app.css` holds styles for the newer screens. Light is the default; dark is opt-in in Settings.

## Extending

- **New animal:** content only (`docs/PACK_SCHEMA.md`).
- **New tracker metric:** add it to `METRICS` in `analysis.js`, then list it in a pack's `clinical.monitoring.metrics`.
- **New alert rule type:** add a `case` in `evalRule` and document it in `docs/PACK_SCHEMA.md` and `docs/TRACKER.md`.
- **New scene:** add a preset to `PRESETS` in `Scene.jsx` and reference it from `manifest.scene`.
- **Backend:** see `docs/TECH_STACK.md` (API sketch) and `docs/TRACKER.md` (sync design).
