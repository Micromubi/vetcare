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

**Layers.** The viewer draws visible GLBs from `manifest.model.layers`. The list includes every body system in `manifest.systems`. A system without a model opens its cards and can show a location marker if geometry is available.

**Picking.** `src/viewer/selection.js` matches a visible node to the current system’s `meshNames`. A segmented layer never falls back to proximity. Other layers can estimate the nearest location from proxy geometry or open a filtered list if no target exists. The raycaster ignores hidden and clipped surfaces. Isolating a mapped part frames its bounds and leaves the shared source model unchanged.

**Clipping.** One `THREE.Plane` applied to both GLB and proxy materials (`localClippingEnabled`). The Y-axis slider is scaled by `camera.height`.

**Performance.** The anatomy and joint screens load on demand. Only visible 3D layers mount. The low detail setting uses the smaller export and limits pixel density. Rendering pauses between interactions. Scenery is optional.

**Coordinate frame.** Every model and proxy uses +x = head, +y = up, +z = animal's right, ground at y = 0, body length ≈ 1.8 units.

## Data & state

| Data | Where | Notes |
|---|---|---|
| Content packs | `public/packs` (or CMS) | Versioned via `manifest.version`; validated at build |
| Tracker | `localStorage["vetcare3d.tracker.v1"]` | Device only; JSON backup/restore |
| Progress | `localStorage` via `progress.js` | |
| Settings | `localStorage["vetcare3d.settings"]` | |
| Offline cache | `scripts/build-worker.mjs` generates `dist/sw.js` from `scripts/worker.js` | Content hashes version the app shell and each pack. Downloads include nested models and verify all expected cache keys. |

All `localStorage` access goes through `storage.js`, which never throws (private mode, blocked storage).

## Theming

Design tokens are CSS variables in `src/styles.css` (`:root` light; `[data-theme='dark']` dark). `src/styles-app.css` holds styles for the newer screens. Light is the default; dark is opt-in in Settings.

## Extending

- **New animal:** content only (`docs/PACK_SCHEMA.md`).
- **New tracker metric:** add it to `METRICS` in `analysis.js`, then list it in a pack's `clinical.monitoring.metrics`.
- **New alert rule type:** add a `case` in `evalRule` and document it in `docs/PACK_SCHEMA.md` and `docs/TRACKER.md`.
- **New scene:** add a preset to `PRESETS` in `Scene.jsx` and reference it from `manifest.scene`.
- **Backend:** see `docs/TECH_STACK.md` (API sketch) and `docs/TRACKER.md` (sync design).
