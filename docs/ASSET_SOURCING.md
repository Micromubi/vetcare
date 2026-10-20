# 3D asset sourcing plan — the biggest risk

> **Status (Oct 2026):** the demo now uses free CC BY / CC BY-SA models for all 10 animals (details and processing in `3D_PIPELINE.md`). They look realistic but are **not segmented** (taps map to the nearest proxy structure) and **not anatomist-verified**, and several layers have no free model at all (most organs and vessels, dog muscles, goat/sheep/parrot skeletons). The plan below, to buy or license segmented and verified models, still applies before release.

High-quality, **accurate, segmented** dog and cat anatomy models are scarce. Getting and licensing them will drive cost and schedule more than any code. Start this first, in parallel with everything else.

## What "usable" means (evaluation checklist)

A model is only useful if it passes all of these:

1. **Segmented:** each structure is a separate mesh with a clear name (left/right separate or consistently paired). A single fused mesh is close to worthless here.
2. **Systems covered:** at least skeleton, major muscles, organs, heart + main vessels for MVP; nerves later.
3. **Accuracy:** a veterinary anatomist confirms proportions and positions (species-correct, not a human model re-shaped).
4. **Performance:** can be brought to about 300k–800k triangles (high LOD) and about 80k–150k (low LOD) without losing key shapes.
5. **Format:** FBX/OBJ/Blend/glTF that exports cleanly to glTF 2.0.
6. **Licence:** allows (a) use inside a distributed, commercial app, (b) modification, (c) delivery from your CDN, (d) no requirement to let users extract the raw file. Get this in writing; marketplace "standard" licences differ and some exclude certain uses or need an upgraded licence.
7. **Breed representativeness:** a medium, mesocephalic dog (e.g. Labrador/mixed-breed proportions) and a domestic short-hair cat are the right defaults.

## Sourcing options

| Option | Typical cost | Time | Notes |
|---|---|---|---|
| **A. Stock marketplace** (TurboSquid, CGTrader, Sketchfab Store) | ~$50–$2,000 per model + clean-up | 2–6 weeks incl. clean-up | Fastest. Example seen: a TurboSquid "Dog Canine Complete Anatomy" model (skeletal, muscular, nervous/vascular; glTF available) listed at $100 standard licence, published May 2026, ~980k polygons. Accuracy is unverified, segmentation and naming vary; expect artist time to split/rename and a vet accuracy pass. Check the licence covers app distribution. |
| **B. License from an anatomy-software producer** | Negotiated; budget $5k–$30k+ per species | 1–3 months | Companies that already sell 3D dog/cat anatomy software (e.g. Biosphera, which sells 3D cat and dog anatomy programs) have segmented, labelled models. Ask about B2B model licensing. |
| **C. Academic partnership** | Low cash; co-authorship/attribution | 2–6 months | University vet anatomy groups build CT/MRI-derived models (e.g. a published Unity-based 3D cat with 418 labelled structures, J. Morphological Sciences 2019). Open datasets exist (MorphoSource, MorphoMuseuM — e.g. a CT-derived dog skull from Cornell), but check licences: **CC BY-NC** forbids commercial use in a paid app. Locally, veterinary anatomy departments (e.g. ABU Zaria, University of Ibadan) are natural partners for CT data, accuracy review and student beta testers. |
| **D. Commission custom models** | ~$20k–$60k per species for 5 systems with LODs (international studio); less with a strong local 3D artist + vet anatomist | 3–5 months | Best quality and full ownership of IP. Slowest and most expensive. |

## Recommended plan

**Weeks 1–2**
- Buy 2–3 candidate stock models per species (budget under $1,000 total). Score them against the checklist.
- Send enquiries to 2 anatomy-software producers (option B) and 2–3 medical-3D studios/freelancers (option D) for quotes.
- Approach one university vet anatomy department about review and CT data.

**Weeks 3–4 — decide**
- Most likely winner: **stock base model + 3D artist clean-up/segmentation + vet accuracy review** (A + parts of C), with option B as backup if no stock model passes.

**Weeks 4–10 — produce**
- Artist splits/renames meshes to match `structures.json` ids, builds high/low LODs, compresses (Meshopt/WebP), exports GLB.
- Vet anatomist signs off each system.
- Drop the GLBs into `public/packs/<id>/models/` and set `manifest.model` (see README). No code changes.

## Budget line (MVP, both species)

| Item | Low | High |
|---|---|---|
| Stock models / licences | $300 | $5,000 |
| 3D artist clean-up, segmentation, LODs (6–10 weeks) | $4,000 | $20,000 |
| Vet anatomist accuracy review | $1,000 | $5,000 |
| Contingency if custom/licensed route needed | $10,000 | $40,000 |
| **Realistic total** | **~$15,000** | **~$45,000** (up to ~$70k if fully custom) |

Ranges are planning estimates, not quotes. Lower figures assume a Nigeria-based artist and reviewer.

## Risks and mitigations

- **No stock model passes the accuracy check** → fall back to B or D; keep the proxy geometry live so the rest of the app ships.
- **Licence forbids app use** → read terms before purchase; ask the seller in writing.
- **Model too heavy for low-end phones** → two LODs + Meshopt; the app already switches quality in Settings.
- **Mismatch between model and content** → the `meshNames` mapping lets content and models evolve separately; the validator flags missing mappings once GLBs are added.
