# Animal pack schema (v1)

One folder per animal under `public/packs/<id>/` (or one record per animal in the CMS). The core app never names a species; everything comes from the pack. `npm run validate` checks every rule below.

```
packs/index.json          { "packs": [ { "id": "dog", "path": "dog/manifest.json" }, … ] }
packs/<id>/manifest.json
packs/<id>/structures.json
packs/<id>/playbooks.json
packs/<id>/remedies.json
packs/<id>/quiz.json
packs/<id>/symptoms.json
packs/<id>/models/*.glb   (high and low files for each available layer)
packs/<id>/locales/<lang>/<file>.json   (optional translation overlays)
```

## manifest.json

```jsonc
{
  "schemaVersion": 1,
  "id": "dog",
  "version": "0.3.0",                 // pack revision, independent of the offline content hash
  "name": "Dog", "species": "Canis lupus familiaris", "emoji": "🐕", "tagline": "…",
  "defaultLocale": "en",
  "locales": { "fr": { "structures": "locales/fr/structures.json" } },
  "systems": [ { "id": "skeletal", "name": "Skeleton", "color": "#eee6d3", "order": 2, "defaultVisible": true, "defaultOpacity": 1 } ],
  "model": { "type": "layers", "layers": [ … ] },  // see model layers below
  "camera": { "position": [x,y,z], "target": [x,y,z] },
  "files": { "structures": "structures.json", "playbooks": "playbooks.json", "remedies": "remedies.json", "quiz": "quiz.json", "symptoms": "symptoms.json" },
  "review": { … }                     // see Review object
}
```

Systems can be added per animal (e.g. `nervous`, `respiratory`, `reproductive`); the layer panel builds itself from this list.

## structures.json — one record per anatomical structure

```jsonc
{
  "id": "kidneys",                    // stable key, used by playbooks/quiz/symptoms/analytics
  "name": "Kidneys",
  "latin": "Renes",
  "system": "organs",                 // must match a manifest system id
  "function": "…",
  "commonConditions": ["…"],
  "careTips": ["…"],
  "vetNotes": ["…"],
  "traditionalNotes": ["…"],          // always displayed with the "informational only" label
  "safetyFlags": ["…"],
  "seeVetIf": ["…"],                  // escalation shown on every card
  "mediaRefs": [ { "type": "image|video", "url": "…", "caption": "…", "credit": "…" } ],
  "meshNames": ["kidney_L", "kidney_R"],  // GLB mesh/node names that belong to this structure
  "color": "#8c3a2f",                 // optional; else system colour
  "review": { … },
  "geometry": [ … ]                   // optional estimated tap targets and location markers
}
```

Placeholder primitive types: `sphere {pos, scale, rot?}`, `capsule {from, to, radius}`, `tube {points[], radius}`, `box {pos, size, rot?}`; any can set `"mirror": true` to add the left/right copy. Axes: +x towards the head, +y up, +z the animal's right side.

## playbooks.json

```jsonc
{ "id": "dental-care", "title": "…", "category": "dental", "minutes": 5, "frequency": "Daily",
  "summary": "…",
  "steps": [ { "title": "…", "body": "…", "focus": ["teeth"], "why": "optional", "warning": "optional" } ],
  "review": { … } }
```
`focus` lists structure ids. "Show in 3D" opens the viewer with them highlighted.

## remedies.json (traditional vs modern)

```jsonc
{ "id": "fleas", "condition": "Fleas",
  "modern":      { "approach": "…", "notes": "…" },
  "traditional": { "approach": "…", "notes": "…" },
  "evidence": { "modern": "strong|moderate|limited|none", "traditional": "strong|moderate|limited|none" },
  "safetyFlags": ["…"],   // required, at least 1
  "seeVetIf":   ["…"],    // required, at least 1
  "focus": ["skin-coat"],
  "review": { … } }
```
Rules: no doses for traditional remedies; never phrase a traditional remedy as a replacement for veterinary care; every entry needs at least one safety flag and an escalation.

## quiz.json

`{ "id", "prompt", "options": [..], "correct": <index>, "explanation", "focus": [structure ids] }`

## symptoms.json

`{ "id", "label", "urgency": "emergency|soon|monitor", "systems": [system ids], "focus": [structure ids], "advice", "possibleCauses": [..] }`

## Realistic model layers (manifest.model, schema v1.1)

```jsonc
"model": {
  "type": "layers",
  "layers": [
    { "system": "integumentary", "lods": [ { "quality": "high", "url": "models/skin_high.glb" }, { "quality": "low", "url": "models/skin_low.glb" } ],
      "position": [0, 0, 0], "scale": 1 }          // optional fine alignment
  ]
},
"camera": { "position": [x,y,z], "target": [x,y,z], "height": 1.4 },   // height = model height, scales clip & shadows
"scene": "pasture",                                                     // backdrop preset, see "Scenes"
"credits": [ { "usedFor", "title", "author", "authorUrl", "license", "licenseUrl", "url", "changes" } ]
```

- Every layer GLB is normalised by `tools/models/` (see docs/3D_PIPELINE.md): +x towards the head, +y up, ground at y = 0, body length ≈ 1.8 units, centred on x and z.
- Use `"segmented": true` on a layer with exact picking. All active mesh nodes must have a unique name mapped to a card in that system. Both detail levels need the same named parts. Multiple names can share a card. The optional `preview` is a path relative to the pack.
- On other layers, unmapped taps estimate the nearest structure in that layer from `geometry`. Without any targets a tap opens the system’s cards.
- `credits` is mandatory whenever a layer exists (CC BY attribution). The app shows it on the Credits page.

## breeds.json — breeds, varieties and (for parrots) species/colour mutations

```jsonc
{
  "id": "white-fulani",                 // kebab-case, unique in the pack
  "name": "White Fulani",
  "altNames": ["Bunaji"],
  "origin": "Nigeria / West Africa",
  "localRelevance": "Most numerous cattle breed in Nigeria",   // optional, "" if none
  "purpose": ["milk", "meat", "work"],  // companion | meat | milk | eggs | work | wool | fibre | show | sport | guard | hunting | pest-control
  "sizeClass": "large",                 // species-relative: toy | small | medium | large | giant
  "adultWeightKg": { "male": [450, 600], "female": [250, 350] },
  "heightCm": { "male": [130, 145], "female": [120, 130] },     // withers/shoulder; omit for birds
  "lifespanYears": [15, 20],
  "appearance": "…", "temperament": "…",
  "productionTraits": "…",              // optional (milk yield, eggs/year, growth rate, litter size …)
  "healthPredispositions": ["…"],
  "careNotes": ["…"],
  "growth": {                           // approximate typical curve, used by the pet/herd tracker
    "ageUnit": "weeks",                 // days | weeks | months
    "points": [ { "age": 0, "min": 20, "max": 30 }, { "age": 26, "min": 120, "max": 160 } ]   // kg, sexes combined unless "sex" given
  },
  "sources": ["msd-vet-manual"],        // ids from clinical.json → sources
  "review": { … }
}
```

## clinical.json — species clinical reference (one object)

```jsonc
{
  "vitals":       [ { "id": "temperature", "label": "Rectal temperature", "unit": "°C", "adult": [38.3, 39.2], "young": [38.5, 39.5], "howTo": "…", "notes": "…" } ],
  "haematology":  [ { "analyte": "PCV", "unit": "%", "range": [37, 55], "notes": "…" } ],
  "biochemistry": [ { "analyte": "Urea", "unit": "mmol/L", "range": [2.5, 9.6], "notes": "…" } ],
  "reproduction": [ { "label": "Gestation", "value": "58–68 days" } ],
  "nutrition":    [ { "label": "Water intake", "value": "50–60 mL/kg/day" } ],
  "bodyCondition": { "scale": "1–9", "ideal": [4, 5], "levels": [ { "score": 1, "label": "Emaciated", "description": "…" } ] },
  "ageing":       [ { "label": "Permanent incisors", "value": "…" } ],          // dentition / age estimation
  "vaccination":  [ { "disease": "Rabies", "schedule": "…", "core": true, "notes": "…" } ],
  "parasiteControl": [ { "parasite": "Roundworms", "schedule": "…", "notes": "…" } ],
  "diseases": [ {
    "id": "parvovirus", "name": "Canine parvovirus", "cause": "…",
    "clinicalSigns": ["…"], "diagnosis": ["…"], "treatmentOverview": "…", "prevention": ["…"],
    "zoonotic": false, "notifiable": false, "urgency": "emergency|soon|monitor", "focus": ["small-intestine"]
  } ],
  "toxins": [ { "name": "Grapes and raisins", "source": "…", "signs": "…", "notes": "…" } ],
  "monitoring": {
    "metrics": [ { "id": "weight", "label": "Body weight", "unit": "kg", "frequency": "weekly", "help": "…" } ],
    "alerts": [
      { "id": "weight-loss", "metric": "weight", "rule": { "type": "pctChange", "windowDays": 30, "threshold": -10 }, "urgency": "soon", "message": "…" },
      { "id": "fever", "metric": "temperature", "rule": { "type": "outOfRange", "range": [37.5, 39.5] }, "urgency": "soon", "message": "…" },
      { "id": "growth", "metric": "weight", "rule": { "type": "belowGrowthCurve" }, "urgency": "monitor", "message": "…" },
      { "id": "no-logs", "metric": "weight", "rule": { "type": "missingLog", "days": 21 }, "urgency": "monitor", "message": "…" }
    ]
  },
  "sources": [ { "id": "msd-vet-manual", "citation": "MSD Veterinary Manual, Merck & Co.", "url": "https://www.msdvetmanual.com/" } ]
}
```

Metric ids used by the tracker: `weight`, `bcs` (body condition score), `temperature`, `heartRate`, `respRate`, `appetite` (0–3), `waterIntake`, `faeces` (0–3), `eggs` (per day), `milk` (litres/day), `feedIntake`, `activity` (0–3). Alert rule types: `pctChange`, `outOfRange`, `belowGrowthCurve`, `missingLog`. Reference ranges must cite a source; they vary by laboratory and the app says so.

## remedies.json additions (schema v1.1, backwards compatible)

```jsonc
"home": { "approach": "…", "notes": "…" },          // safe first-aid / home nursing while arranging vet care
"traditional": {
  "approach": "…", "notes": "…",                    // v1 fields stay (summary)
  "practices": [ { "name": "Neem leaf wash", "region": "West Africa", "description": "how it is practised (no doses)", "evidence": "limited", "risks": "…" } ]
},
"references": ["source-id or full citation"]
```

## Scenes

`manifest.scene`: `yard` (dog), `living-room` (cat), `pasture` (cow, sheep, goat), `paddock` (horse), `pen` (pig), `hutch` (rabbit), `farmyard` (chicken), `perch` (parrot). The viewer draws a light ground, props and sky for the preset; users can switch scenes off in Settings.

## Review object and workflow

```jsonc
"review": {
  "status": "draft | in_review | reviewed",
  "reviewer": { "name": "Dr A. Example", "credentials": "DVM", "license": "VCN/12345", "country": "NG" },
  "reviewedAt": "2026-11-30",
  "note": "…"
}
```

1. Author drafts content → `draft`.
2. Licensed vet reviews in the CMS; comments/edits → `in_review`.
3. Vet approves → `reviewed` with name, credentials, licence number and date. The app shows "Reviewed by …" on the card.
4. **Release gate:** production builds should refuse packs where any record is not `reviewed` (add this check to `scripts/validate-packs.mjs` before launch).
5. Re-review on any content change, and at least yearly.

In Nigeria, the licensing body for veterinarians is the Veterinary Council of Nigeria (VCN); record the licence number of each reviewer.
