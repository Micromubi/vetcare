# 3D asset sourcing plan — the biggest risk

> **Status (Oct 2026):** the demo now uses free CC BY / CC BY-SA models for all 10 animals (details and processing in `3D_PIPELINE.md`). They look realistic but are **not segmented** (taps map to the nearest proxy structure) and **not anatomist-verified**, and several layers have no free model at all (most organs and vessels, dog muscles, goat/sheep/parrot skeletons). The current plan is to improve the freely available models through volunteer contributions and veterinary review.

High-quality, **accurate, segmented** dog and cat anatomy models are scarce. VetCare 3D is a volunteer community project. There is no budget for fees or expenses; please do not spend money on the project. Ask about scope in the relevant GitHub issue before starting.

## What "usable" means (evaluation checklist)

A model is only useful if it passes all of these:

1. **Segmented:** each structure is a separate mesh with a clear name (left/right separate or consistently paired). A single fused mesh is close to worthless here.
2. **Systems covered:** at least skeleton, major muscles, organs, heart + main vessels for MVP; nerves later.
3. **Accuracy:** a veterinary anatomist confirms proportions and positions (species-correct, not a human model re-shaped).
4. **Performance:** can be brought to about 300k–800k triangles (high LOD) and about 80k–150k (low LOD) without losing key shapes.
5. **Format:** FBX/OBJ/Blend/glTF that exports cleanly to glTF 2.0.
6. **Licence:** allows (a) use inside a distributed, commercial app, (b) modification, (c) delivery from your CDN, (d) no requirement to let users extract the raw file. Get this in writing; marketplace "standard" licences differ and some exclude certain uses or need an upgraded licence.
7. **Breed representativeness:** a medium, mesocephalic dog (e.g. Labrador/mixed-breed proportions) and a domestic short-hair cat are the right defaults.

## Sourcing options (background only)

The paid options below are retained as earlier research, not approved expenditure or tasks. The current project uses free, appropriately licensed assets, volunteer modelling and voluntary veterinary review.

| Option | Typical cost | Time | Notes |
|---|---|---|---|
| **A. Stock marketplace** (TurboSquid, CGTrader, Sketchfab Store) | ~$50–$2,000 per model + clean-up | 2–6 weeks incl. clean-up | Fastest. Example seen: a TurboSquid "Dog Canine Complete Anatomy" model (skeletal, muscular, nervous/vascular; glTF available) listed at $100 standard licence, published May 2026, ~980k polygons. Accuracy is unverified, segmentation and naming vary; expect artist time to split/rename and a vet accuracy pass. Check the licence covers app distribution. |
| **B. License from an anatomy-software producer** | Negotiated; budget $5k–$30k+ per species | 1–3 months | Companies that already sell 3D dog/cat anatomy software (e.g. Biosphera, which sells 3D cat and dog anatomy programs) have segmented, labelled models. Would require a B2B model licence. |
| **C. Academic partnership** | Low cash; co-authorship/attribution | 2–6 months | University vet anatomy groups build CT/MRI-derived models (e.g. a published Unity-based 3D cat with 418 labelled structures, J. Morphological Sciences 2019). Open datasets exist (MorphoSource, MorphoMuseuM — e.g. a CT-derived dog skull from Cornell), but check licences: **CC BY-NC** forbids commercial use in a paid app. Locally, veterinary anatomy departments (e.g. ABU Zaria, University of Ibadan) are natural partners for CT data, accuracy review and student beta testers. |
| **D. Commission custom models** | ~$20k–$60k per species for 5 systems with LODs (international studio); less with a strong local 3D artist + vet anatomist | 3–5 months | Best quality and full ownership of IP. Slowest and most expensive. |

## Current volunteer plan

- Review the [dog skeleton pilot](https://github.com/Micromubi/vetcare/blob/feat/atlas-and-model-review/pilot/dog-skeleton/README.md) before starting another split. Report geometry and selection issues in [issue #2](https://github.com/Micromubi/vetcare/issues/2).
- For missing layers, identify freely available models with appropriate licences and discuss the proposed scope in GitHub before starting any modelling.
- Build and validate both LODs, preserve credits and record the limits of anatomical accuracy. Keep draft labels until a qualified veterinary reviewer has checked the anatomy.
- If a suitable free model or volunteer reviewer is unavailable, leave that part as a clearly labelled gap or draft. Do not incur expenses or commission work.

## Historical cost estimates (not funded)

| Item | Low | High |
|---|---|---|
| Stock models / licences | $300 | $5,000 |
| 3D artist clean-up, segmentation, LODs (6–10 weeks) | $4,000 | $20,000 |
| Vet anatomist accuracy review | $1,000 | $5,000 |
| Contingency if custom/licensed route needed | $10,000 | $40,000 |
| **Realistic total** | **~$15,000** | **~$45,000** (up to ~$70k if fully custom) |

These are historical planning estimates, not quotes or a budget. No purchase, reimbursement or paid work is authorised.

## Risks and mitigations

- **No free model passes the accuracy check** → keep the proxy clearly labelled or leave the gap until a suitable free asset or volunteer contribution becomes available.
- **Licence forbids app use** → do not use that asset. Check rights before including any model.
- **Model too heavy for low-end phones** → two LODs + Meshopt; the app already switches quality in Settings.
- **Mismatch between model and content** → the `meshNames` mapping lets content and models evolve separately; the validator flags missing mappings once GLBs are added.
