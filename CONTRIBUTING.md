# Contributing to VetCare 3D

Thank you for helping. VetCare is a small project: one maintainer ([@Micromubi](https://github.com/Micromubi)) and, over time, one or two regular contributors. This guide keeps the work simple for everyone.

## Ways to help

| You are… | Start here |
|---|---|
| A **3D artist** (Blender, glTF) | [3D model contributions](#3d-model-contributions) — our top priority |
| A **developer** (React, Three.js) | [Code contributions](#code-contributions) |
| A **vet, vet student or animal scientist** | [Content contributions](#content-contributions) |
| A **translator** | Add or improve a file in `src/locales/` (Hausa, Yoruba and Igbo wanted) |

## The workflow

1. **Find or open an issue.** Check open issues first. Labels to look for: `help wanted`, `good first issue`, `3d-models`, `content`.
2. **Claim it.** Comment "I'd like to take this" and wait for the maintainer to assign you. This stops two people doing the same work.
3. **Fork and branch.** Fork the repo, then create a branch from `main`:
   - `3d/<animal>-<what>` — e.g. `3d/dog-skeleton-split`
   - `feat/<what>` — e.g. `feat/hausa-locale`
   - `fix/<what>` — e.g. `fix/tracker-chart-dates`
   - `content/<animal>-<what>` — e.g. `content/goat-diseases-review`
4. **Keep it small.** One model, one feature or one fix per pull request.
5. **Check before you push.**
   ```bash
   npm test           # includes mesh isolation and ray picking on both levels
   npm run validate   # every pack must pass
   npm run build      # must build without errors
   ```
   For UI or 3D changes, open the app (`npm run dev`) and check it on a phone-sized screen.
6. **Open a pull request** against `main`. Fill in the template, link the issue (`Closes #12`), and add screenshots or renders for anything visual.
7. **Review.** The maintainer reviews every PR. Expect questions; small follow-up commits on the same branch are fine.

Commit messages: short, present tense, say what changed. `Split dog skeleton into 48 named bones`, not `updates`.

## 3D model contributions

Read [docs/3D_PIPELINE.md](docs/3D_PIPELINE.md) and [docs/ASSET_SOURCING.md](docs/ASSET_SOURCING.md) first.

### Requirements

| | Requirement |
|---|---|
| **Format** | glTF 2.0 binary (`.glb`). Also include your Blender source (`.blend`) if you made or edited the model. |
| **Orientation** | Real-world scale in metres, **+X toward the head, +Y up**, feet standing on Y = 0, centred on X/Z. |
| **Segmentation** | One mesh per structure. Clear names, left/right separate (`femur_L`, `femur_R`). No fused "whole skeleton" meshes for new work. |
| **Naming** | Mesh names must appear in the matching structure's `meshNames` in `public/packs/<animal>/structures.json`. If a structure is missing, add it or say so in the PR. |
| **Detail** | About 150k triangles (high) and 50k (low) per layer. Bake fine detail into normal maps rather than geometry. |
| **Textures** | 1024 px maximum. The pipeline converts them to WebP. |
| **Materials** | Simple PBR (base colour, roughness, normal). No metalness, no emissive. |
| **Accuracy** | Species-correct. List the references you used (atlas, CT data, specimen photos) in the PR. |

### Licence of 3D assets

This matters more than anything else in a 3D PR.

- **Your own work:** you agree it can be used in VetCare, including in the commercial app (see [Contribution terms](#contribution-terms)).
- **Third-party models:** only **CC0, CC BY or CC BY-SA**. Never NonCommercial (NC), NoDerivatives (ND), "editorial use only", or anything with no stated licence.
- For every third-party source, add an entry to `tools/models/credits.json` (title, author, link, licence) and mention it in the PR.
- Do not buy marketplace models or licences for VetCare. Use existing assets with suitable rights, or freely available assets that meet the licence requirements above.

### How to submit

1. Put the processed GLB files in `public/packs/<animal>/models/` (or `regions/` for a detailed region).
2. Put your `.blend` source in `pilot/<animal>-<part>/`.
3. Add `segmented: true` to the processed layer in `manifest.json` and map the exported names in `structures.json`. Include credits and any limits on accuracy.
4. Run `npm run validate` and `npm test`. Open both exported GLBs independently and hide each side in turn. Check its counterpart and neighbours stay intact, then confirm each tap opens the expected card. See the [dog example](pilot/dog-skeleton/README.md).
5. Attach renders (side, front, top) to the PR.

Large raw downloads (anything over ~10 MB) do not go in the repo. Put the link in the PR instead.

## Code contributions

- React function components and hooks. Keep files small and readable.
- **The code must never name a species.** Anything specific to one animal belongs in its content pack.
- Keep the app working offline and on low-end Android phones. Watch bundle size and draw calls.
- User data stays on the device. Do not add tracking, accounts or network calls without discussing it in an issue first.
- New text in the UI goes in `src/locales/en.json` (and `fr.json` if you can).

## Content contributions

Read [docs/CONTENT_GUIDE.md](docs/CONTENT_GUIDE.md) and [docs/PACK_SCHEMA.md](docs/PACK_SCHEMA.md).

- Every fact needs a source.
- Never copy text or images from books, journals or websites without permission. Write in your own words and cite.
- Remedies: no dosing for prescription drugs, and every remedy must say when to see a vet.
- New or edited content stays `draft`. Only a licensed veterinarian can mark it `reviewed`.

## Contribution terms

VetCare 3D is a volunteer community project. There is no budget for fees or expenses; please do not spend money on the project. Ask about scope in the relevant GitHub issue before starting.

VetCare does not yet have an open-source licence (see the README). By opening a pull request you confirm that:

1. the work is yours, or you have the right to contribute it under the licence you state; and
2. Nodestech may use, change and distribute your contribution as part of VetCare, including in paid versions.

You will be credited in the changelog and, for 3D and content work, on the in-app Credits page.

## Conduct

Be respectful and patient. Give useful, specific feedback. Harassment or abuse of any kind gets you removed from the project.

## Questions

Open an issue with the `question` label, or ask in the [3D contributor thread](https://github.com/Micromubi/vetcare/issues/1). Please agree scope before starting and keep personal details out of public threads.
