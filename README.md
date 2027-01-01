# VetCare 3D

**See inside. Care better.**

VetCare 3D is a phone-first web app for learning animal anatomy in 3D and for keeping animals healthy. It covers **10 animals**: dog, cat, horse, cow, goat, sheep, pig, rabbit, chicken and parrot. It is built for pet owners, smallholder farmers, vet and animal-science students and extension workers, with Nigeria and West Africa as the first market.

Install the web app in a modern browser. Save an animal pack while online to use it offline. The tracker stores records on this device.

> **Pre-release demo v0.3.** All veterinary content is still in draft. The [dog skeleton](pilot/dog-skeleton/README.md) uses a scaled wolf model. A veterinary anatomist still needs to check the parts, their names and the fit to the dog. Do not use this demo to make treatment decisions.

![The dog skeleton with the right shoulder blade selected in the viewer](pilot/dog-skeleton/viewer.jpg)

*Wolf Skeleton by [Ahnaf Tauseef](https://sketchfab.com/3d-models/wolf-skeleton-1b447d8c2f7c4e69b40db888fbe3b187), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), scaled and split for VetCare.*

**We are looking for contributors, especially 3D artists.** See [Help wanted](#help-wanted) and [CONTRIBUTING.md](CONTRIBUTING.md).

---

## Contents

- [What the app does](#what-the-app-does)
- [Who it is for](#who-it-is-for)
- [Run it locally](#run-it-locally)
- [How it is built](#how-it-is-built)
- [Repository map](#repository-map)
- [Help wanted](#help-wanted)
  - [3D models (top priority)](#3d-models-top-priority)
  - [Code](#code)
  - [Veterinary content](#veterinary-content)
- [How the team works](#how-the-team-works)
- [Documentation](#documentation)
- [Licence and credits](#licence-and-credits)
- [Contact](#contact)

---

## What the app does

| Area | What the user gets |
|---|---|
| **3D anatomy** | Search 547 cards across ten species. Tap a named part of the dog skeleton to highlight, isolate or hide it. Other layers offer estimated locations or a list of cards. A separate model shows the dog knee. |
| **Breeds** | Breed profiles, with ★ for breeds common in Nigeria and West Africa: weight, height, lifespan, temperament, production traits, health risks and a normal growth band. |
| **My animals (tracker)** | Profiles for pets, single farm animals or whole flocks. Regular check-ins (weight, body condition, temperature, appetite, droppings, eggs, milk). Health records (vaccinations, deworming, vet visits) with due dates. Charts against the breed's growth band. Automatic alerts. **Data stays on the device. No account.** Backup and restore as JSON. |
| **Clinical reference** | The dog, horse, cow, goat and chicken packs include breed and clinical records. The other five have no clinical tables yet. |
| **Care playbooks** | Step-by-step routines. Each step links to the 3D model. |
| **Remedies** | Modern and traditional treatments side by side, with honest evidence ratings. Harmful practices are flagged. Every remedy says when to see a vet. |
| **Symptoms, quizzes, progress** | Sign → body system → urgency. Quizzes and learning progress. |
| **Platform** | Light and dark themes, offline downloads, English and partial French interface, text size and contrast controls, alternate highlights and a searchable structure list. |

## Who it is for

| User | What they need | What VetCare gives them |
|---|---|---|
| Pet owner | Understand the pet, act early, avoid harm | 3D anatomy, symptoms with urgency, playbooks, tracker |
| Smallholder farmer | Healthy, productive animals at low cost | Local breeds, vaccination schedules, egg/milk/weight tracking, honest remedy guidance |
| Vet or animal-science student | Learn anatomy and clinical facts | Layered 3D, clinical reference, quizzes |
| Extension worker or vet | Explain problems to owners | Use the anatomy cards and available 3D layers |

More detail: [docs/PRODUCT.md](docs/PRODUCT.md).

## Run it locally

You need **Node.js 18 or newer** (20 or 22 recommended) and Git.

```bash
git clone https://github.com/Micromubi/vetcare.git
cd vetcare
npm ci
npm run dev
```

Open http://localhost:5173. The terminal also prints a Network URL, so you can open the app on a phone on the same Wi-Fi.

Production build and offline test:

```bash
npm test           # checks the real skeleton files, tracker and offline inventory
npm run build      # checks every animal pack, then builds to dist/
npm run preview    # http://localhost:4173 — the offline service worker runs here
```

`npm run validate` checks all content packs on their own. Run it before every pull request.

## How it is built

- **React 18 + Vite** for the app. No backend yet.
- **Three.js** through **React Three Fiber** and **drei** for the 3D viewer.
- **Content packs**: everything about an animal lives in JSON files and GLB models under `public/packs/<animal>/`. The code never names a species. A new animal is a new folder, not new code.
- **Offline-first PWA**: a service worker caches the app shell and any animal pack the user downloads.
- **Device-only storage**: the tracker, progress and settings live in the browser's `localStorage`.
- **Offline 3D pipeline** in `tools/models/` (Node + glTF-Transform + meshoptimizer) and Blender scripts in `tools/blender/`. These are not part of the app bundle.

Why web and React Three Fiber rather than Unity: [docs/TECH_STACK.md](docs/TECH_STACK.md). How the pieces fit: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Repository map

```
public/packs/<animal>/      one content pack per animal (see docs/PACK_SCHEMA.md)
  manifest.json             body systems (layers), 3D model layers, camera, scene, credits
  structures.json           anatomy records, mesh names and optional estimated locations
  breeds.json clinical.json playbooks.json remedies.json quiz.json symptoms.json
  models/*.glb              realistic layers, high + low detail (meshopt-compressed)
  regions/                  detailed regional models (first one: dog stifle / knee)
  thumb.webp                card image on the home page
src/
  App.jsx                   routing, settings, pack loading
  viewer/                   AnatomyViewer (layers, picking, clipping), Scene, geometry
  core/                     content source, tracker store, analysis engine, progress, i18n
  pages/                    Home, Explore, Breeds, Clinical, Joints, Playbooks, Remedies, …
  components/               layer panel, info card, charts, settings, disclaimers
scripts/validate-packs.mjs  schema and cross-reference checker (runs before every build)
tools/models/               3D asset pipeline: download → clean → align → compress → wire
tools/blender/              Blender Python scripts used for the dog stifle pilot
pilot/dog-skeleton/         Blender source, isolation renders and verification guide
pilot/dog-stifle/           Blender source files and renders for the first hand-built region
docs/                       product, architecture, schema, 3D pipeline, roadmap and more
```

## Help wanted

### 3D models (top priority)

The biggest gap is species-specific anatomy reviewed by a veterinarian. We need named parts that students can select on an affordable Android phone.

**What we have now**

| Animal | Skin / body | Skeleton | Muscles | Organs | Heart & vessels |
|---|---|---|---|---|---|
| Dog | ✅ | ✅ (scaled wolf, split into 30 parts and groups) | ❌ | ❌ | ❌ |
| Cat | ❌ | ✅ | ✅ | ❌ | ❌ |
| Horse | ✅ | ✅ | ❌ | ❌ | ❌ |
| Cow | ✅ | ✅ | ❌ | ❌ | ❌ |
| Goat | ✅ | ❌ | ❌ | ❌ | ❌ |
| Sheep | ✅ | ❌ | ❌ | ❌ | ❌ |
| Pig | ✅ | ✅ | ❌ | ❌ | ❌ |
| Rabbit | ✅ | ✅ | ❌ | ❌ | ❌ |
| Chicken | ✅ | ✅ | ❌ | ❌ | ❌ |
| Parrot | ✅ | ❌ | ❌ | ❌ | ❌ |

A check mark means a 3D layer is available. The dog skeleton has 30 named parts and groups linked to 15 cards. The other full-body layers use approximate tap targets where available. Pig and rabbit taps open a list because those packs have no targets. Missing layers still have searchable cards.

**What a good model looks like**

1. **Segmented**: one mesh per structure (each bone, each muscle, each organ) with a clear name, left and right kept separate (for example `kidney_L`, `kidney_R`). Each structure in `structures.json` lists its mesh names in `meshNames`, so the app can pick the exact part.
2. **Accurate**: species-correct proportions and positions. Not a human model reshaped. A vet anatomist will review it.
3. **Light**: about 150k triangles for the high-detail version and about 50k for the low one, per layer.
4. **Clean export**: glTF 2.0 / GLB, real-world scale, +X toward the head, +Y up, standing on Y = 0.
5. **Licence we can ship**: your own work contributed to the project, or CC0, CC BY or CC BY-SA. **No NonCommercial (NC) or NoDerivatives (ND) assets.**

**Tasks open right now (good first 3D tasks are marked ★)**

- ★ **Split an existing skeleton into named bones** for cat, horse, cow, pig, rabbit or chicken. Check the [dog pilot](pilot/dog-skeleton/README.md) before proposing a split. Both dog femurs and shoulder blades are already separate.
- ★ **Goat, sheep or parrot skeleton**: model one, or find a CC0 / CC BY source and clean it.
- **Dog muscles**: superficial and deep layers that fit the existing dog body.
- **Organ layers**: start with the dog abdomen. A CT-derived CC BY model is listed in [docs/FREE_RESOURCES.md](docs/FREE_RESOURCES.md).
- **Heart and main vessels** for dog and cat.
- **A standing realistic cat body** (skin layer).
- **Regional detail models** like the dog stifle (knee) pilot in `pilot/dog-stifle/`: elbow, hip, shoulder.
- **Simple animations**: heartbeat, breathing, joint movement.

Tools: Blender (any recent version) is enough. The Blender scripts in `tools/blender/` and the pipeline in `tools/models/` show how existing models were cleaned, aligned and compressed. Full guide: [docs/3D_PIPELINE.md](docs/3D_PIPELINE.md). Sourcing plan and quality checklist: [docs/ASSET_SOURCING.md](docs/ASSET_SOURCING.md).

**Not a 3D artist but can help?** Vet anatomists, vet students with CT/MRI data access, and university anatomy departments are very welcome. Accuracy review is as valuable as modelling.

### Code

- Extend the dog skeleton checks to new segmented assets and test touch selection on physical phones.
- Performance on low-end Android (draw calls, texture memory, load time).
- Capacitor builds for Android and iOS.
- Hausa, Yoruba and Igbo translations of the interface.
- Expand the tracker tests with anonymised examples of long-term herd records.

### Veterinary content

- Review anatomy cards, diseases, remedies and quizzes for one animal.
- Add sources. Rules are in [docs/CONTENT_GUIDE.md](docs/CONTENT_GUIDE.md).
- Only a licensed veterinarian can mark content as `reviewed`.

## How the team works

VetCare is a small project and will stay small: **the maintainer plus one or two regular contributors**. That shapes how we work.

- **One maintainer decides.** [@Micromubi](https://github.com/Micromubi) owns the roadmap, reviews every pull request and merges to `main`.
- **Small, focused pull requests.** One model, one feature or one fix per PR. Big changes start as an issue so we agree before you spend time.
- **Claim before you start.** Comment on an issue to take it, so two people don't build the same thing.
- **Regular contributors** who deliver good work over time are welcome to discuss a longer-term volunteer role with the maintainer.
- **Volunteer contributions.** VetCare 3D is a volunteer community project. There is no budget for fees or expenses; please do not spend money on the project. Ask about scope in the relevant GitHub issue before starting.

Full workflow, branch names and commit style: [CONTRIBUTING.md](CONTRIBUTING.md).

## Documentation

| Doc | What it covers |
|---|---|
| [CONTRIBUTING.md](CONTRIBUTING.md) | How to contribute code, 3D models and content |
| [docs/PRODUCT.md](docs/PRODUCT.md) | Vision, users, problem, features, market |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Modules, data flow, viewer, picking, routing, offline |
| [docs/PACK_SCHEMA.md](docs/PACK_SCHEMA.md) | Every JSON file in an animal pack, field by field |
| [docs/3D_PIPELINE.md](docs/3D_PIPELINE.md) | How models are sourced, cleaned, aligned, compressed and wired in |
| [docs/ASSET_SOURCING.md](docs/ASSET_SOURCING.md) | Quality checklist and plan for segmented, verified models |
| [docs/FREE_RESOURCES.md](docs/FREE_RESOURCES.md) | Openly licensed models, images and datasets we can use |
| [docs/TRACKER.md](docs/TRACKER.md) | "My animals": data model, analysis rules, privacy |
| [docs/CONTENT_GUIDE.md](docs/CONTENT_GUIDE.md) | Writing standards, sources, remedies policy, review |
| [docs/TECH_STACK.md](docs/TECH_STACK.md) | Stack choices and why |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Phased plan |
| [CHANGELOG.md](CHANGELOG.md) | What changed in each release |

## Licence and credits

**Code and original content:** © Nodestech. All rights reserved. No open-source licence has been chosen yet. You may read the code and send contributions through pull requests. You may not copy, redistribute or use it commercially without written permission. By opening a pull request you agree that your contribution can be used in VetCare under the terms in [CONTRIBUTING.md](CONTRIBUTING.md).

**3D models:** third-party models keep their own licences (CC BY or CC BY-SA). Authors, sources and licences are listed in [tools/models/credits.json](tools/models/credits.json) and on the in-app Credits page (`#/credits`).

## Contact

**Nodestech** — [www.nodestech.com.ng](https://www.nodestech.com.ng)

For contribution and review questions, use the [3D contributor thread](https://github.com/Micromubi/vetcare/issues/1) or the relevant GitHub issue. Keep personal details out of public threads.
