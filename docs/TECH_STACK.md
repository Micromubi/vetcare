# Recommended tech stack

## Summary

| Layer | Choice | Why |
|---|---|---|
| 3D viewer | **React + Three.js via React-Three-Fiber (R3F) + drei** | One JS codebase for web, PWA and app-store builds; small download; good enough for segmented anatomy on mid-range phones |
| App shell | **Vite + React**, PWA (service worker) | Fast builds, installable, works offline |
| Store builds | **Capacitor** (wraps the same web build for Android/iOS) | No second codebase; access to file storage for large offline packs |
| Models | **glTF/GLB**, Meshopt or Draco compression, WebP/KTX2 textures, 2 LODs | Open standard; supported by every DCC tool; compressed models load fast on mobile data |
| Asset pipeline | Blender → glTF export → `gltf-transform` (compress, simplify, rename) | Free, scriptable, repeatable |
| Content | **Static JSON packs now → headless CMS (Strapi self-hosted, or Sanity)** | Vets edit content without an app release; same JSON shape either way |
| Backend | **Node (Fastify) + PostgreSQL**, or **Supabase** (Postgres + auth) for speed | Accounts, progress sync, licences |
| Auth | Supabase Auth or Strapi users-permissions; email + Google sign-in | Low effort, standard |
| Analytics | Self-hosted **PostHog** or Plausible | Event funnels for the success metrics; data stays under your control |
| Hosting | Static app on Cloudflare Pages / Vercel; GLB packs on Cloudflare R2 (cheap egress) | Global CDN, low cost |

## Why web/R3F first rather than Unity or Unreal

The brief suggested Unity for fidelity. For Phase 1 I recommend R3F instead, and keeping Unity as a Phase 3 option:

- **Download size and data cost.** A Unity WebGL build is typically tens of MB before any models; an R3F app shell is about 300 KB gzipped (this MVP: ~310 KB) plus the models. For users on mobile data this decides whether people open the app at all.
- **One codebase.** The same code runs as a website, an installable PWA and (with Capacitor) a store app. Unity needs a native wrapper plus a separate UI layer for the text-heavy parts (playbooks, remedies, quizzes), which are most of the app.
- **Fidelity is limited by the models, not the engine.** A well-optimised 300k–800k-triangle segmented model with LODs renders smoothly in Three.js on mid-range Android phones. The things Unity/Unreal do better (complex shaders, physics, very high polygon counts) are not what this app needs at MVP.
- **CMS integration.** The content model is JSON; the viewer reads it directly.

**When to reconsider Unity:** if Phase 3 needs real-time soft-tissue deformation, surgical simulation, VR headsets, or models above ~2M triangles. The pack format (GLB + JSON) carries over to Unity unchanged.

## How the MVP code maps to the requirements

| Requirement | Where |
|---|---|
| GLB pipeline + LOD switching | `src/viewer/AnatomyViewer.jsx` (`manifest.model.lods`, quality setting) |
| Toggleable layer groups | `LayerPanel.jsx`, `manifest.systems` |
| Raycast tap-to-select, highlight, isolate, cross-section | `AnatomyViewer.jsx` (R3F pointer events, emissive highlight, ghosting, `THREE.Plane` clipping) |
| Modular animal packs, no core changes | `public/packs/*`, `src/core/content.js` |
| Localisation | `src/core/i18n.js` (UI) + `manifest.locales` overlays (content) |
| Headless CMS | `src/core/content.js` → `cmsSource` |
| Offline-first | `public/sw.js`, `OfflineButton.jsx` |
| Progress + sync-ready store | `src/core/progress.js` |
| Analytics | `src/core/analytics.js` (`structure_view`, `playbook_complete`, `quiz_complete`, sessions) |
| Disclaimers and vet escalation | `Disclaimer.jsx`, `seeVetIf` on every structure, remedy and symptom |
| Reviewer credentials | `review` object on every record → `ReviewBadge.jsx` |
| Accessibility | `StructureList.jsx` (text alternative), text-size, highlight colours, high contrast, urgency shown with shape + text, not colour only |

## Backend API (Phase 1, to build next)

```
POST /auth/*                        (provider)
GET  /api/me/progress               -> progress object (same shape as local store)
PUT  /api/me/progress               <- merge by updatedAt (last-write-wins per key)
POST /api/events                    <- analytics batch (sendBeacon)
GET  /api/packs                     -> manifests (from CMS)
GET  /api/packs/:id/:file?locale=   -> structures|playbooks|remedies|quiz|symptoms
```
