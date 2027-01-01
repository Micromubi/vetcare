# 3D asset pipeline

How the realistic models were found, cleaned, aligned, compressed and wired into the app, and how to repeat it for a new or better model. Scripts live in `tools/models/` (a separate package, not part of the app bundle).

## 1. Sourcing (what is in the demo)

All models are free on Sketchfab under **CC BY** or **CC BY-SA**, which allow commercial use with attribution (BY-SA also requires derivatives of that model to stay BY-SA). Ids and licence metadata: `tools/models/sources.mjs`, `tools/models/credits.json`; shown in the app at `#/credits`.

| Animal | Skin / body | Skeleton | Other |
|---|---|---|---|
| Dog | German Shepherd (textured) | Wolf skeleton (scaled to dog) | — |
| Cat | — (proxy) | Feline skeleton | Feline écorché (muscles), same artist → aligned |
| Horse | Smooth horse body | Horse skeleton | — |
| Cow | Ankole-Watusi type cow | Young cow skeleton (museum, CC BY-SA) | — |
| Goat / Sheep / Pig | Realistic textured bodies | Pig: museum skeleton | — |
| Rabbit | Sitting rabbit | Crouched museum skeleton | — |
| Chicken | Speckled village hen | Museum chicken skeleton | — |
| Parrot | Blue-and-yellow macaw specimen on perch | — | — |

Downloaded but not yet wired: CT-segmented dog heart, dog liver, cow/sheep/rabbit hearts (planned as organ layers).

**Search method.** Sketchfab public search API (`/v3/search?type=models&downloadable=true&q=…`), filtered to CC BY / CC BY-SA / CC0, excluding NonCommercial and NoDerivs. Candidates were judged from thumbnails and then from multi-view renders. Listings whose description did not match the model (likely spam) were rejected.

The dog still lacks a muscle model, and most species lack organ and vessel layers. Goat, sheep and parrot have no skeleton layer. The cat has no standing skin model. These systems can still have cards and approximate location markers.

## 2. Processing (`tools/models/process.mjs`)

Each job in `models.config.mjs` describes one layer. The pipeline:

1. **Bake transforms** — unpartition, flatten the scene graph, apply node transforms to vertices.
2. **Strip** — animations, skins, morph targets, vertex colours, unsupported material extensions (e.g. `KHR_materials_unlit`, which made one skeleton render flat white), and emissive.
3. **Join + weld** — merge primitives per material, merge identical vertices. For photogrammetry or flat-shaded "triangle soups" (`rebuildNormals: true`) all attributes except position are dropped first, so welding can reconnect the mesh; smooth normals are recomputed at the end.
4. **Orient** — `rot: [x, y, z]` degrees and optional `autoYaw` (PCA of the horizontal footprint) so +x = head, +y = up.
5. **Remove stands** —
   - `keep(component)`: connected-component filter (e.g. drop a 2-triangle logo plate);
   - `crop`: keep triangles whose centroid lies inside a box given as fractions of the bounds (slices off bases fused to the feet; crops a chicken skeleton out of its display block).
6. **Normalise** — uniform scale to `length` (x extent, default 1.8) or `height`; ground at y = 0; centred on x/z; optional `offset`.
7. **Simplify** — meshoptimizer simplifier to the target triangle count (`tris`, default 150k high, ⅓ for low). `simplifyError` loosens the error bound for heavily seamed textured meshes.
8. **Textures** — resized to 1024 px (high) / 512 px (low), WebP via sharp, `EXT_texture_webp`.
9. **Materials** — optional base colour (bone, muscle) and roughness; metalness 0.
10. **Compress** — reorder + quantise + `EXT_meshopt_compression`. If the encoder rejects a mesh, the file is written uncompressed rather than failing.

Typical results: a 2.8M-triangle, 139 MB wolf skeleton → 160k triangles, 1.0 MB; a 1.9M-triangle textured pig → ~250k, 5.8 MB.

## 3. Alignment & wiring

- `wire.mjs` writes each manifest's `model.layers`, camera (from model height), `credits` and default layer visibility, and registers all packs in `index.json`.
- Per-layer fine alignment lives in the manifest (`position`, `scale`), e.g. the dog skeleton is shifted +0.12 on x and the horse skeleton scaled 0.93 to sit inside the body.
- **Verification is visual**: `shot.mjs` renders four orthographic/perspective views (with axes and bounds) in headless Chrome, with overlays such as skin at 30 % opacity over the skeleton. Every model in the app was checked this way.

## 4. Silhouettes for proxy geometry (`profile.mjs`)

Writes `profiles/<animal>.txt`: ASCII side and front silhouettes plus per-slice extents of every layer, in pack coordinates. Content authors use it to place proxy structures (tap targets and highlights) inside the realistic model.

## 5. Thumbnails (`thumbs.mjs`)

Renders each animal's outer layer on a transparent background → `public/packs/<id>/thumb.webp` for the home page.

## Re-running

```bash
cd tools/models
npm install
SKETCHFAB_TOKEN=<your API token> npm run download      # source/*.glb + credits.json
npm run process                                        # all jobs, or: node models.config.mjs horse
npm run wire && npm run profiles && npm run thumbs
cd ../.. && npm run validate
```

`source/` (raw downloads, ~1 GB) and `profiles/` are git-ignored. Never commit the API token.

## Adding a segmented layer

1. Export a high and low GLB with stable node names. Use `_L` and `_R` for the animal’s left and right. Keep neighbouring parts independent during compression and simplification.
2. Keep `model.type` set to `layers`. Set `segmented` to `true` on the relevant layer, list both files in `lods` and map the names to cards with `meshNames`. Credit the original asset and describe the changes.
3. Run `npm run validate` from the repo root. The validator checks names on geometry in the active scene and both detail levels. Add isolation and picking tests for the new layer, then run `npm test`.
4. Check each side in both exported files, even when a tap opens the expected card. Ask a veterinary reviewer to check the anatomy.

The general processor joins primitives by material, which can destroy named parts. It skips registered segmented outputs, and `wire.mjs` leaves their pack manifests intact. Edit these manifests directly. The [dog skeleton guide](../pilot/dog-skeleton/README.md) covers the separate build process used for that layer.
