# Changelog

## 0.3.0 — pre-release

- Split the wolf-based dog skeleton into 30 selectable parts and groups at both detail levels. Include Blender source, comparison renders and regression tests. Veterinary review is pending.
- Open the skeleton or knee from the home screen, search by animal or structure, switch sides, isolate parts and restore hidden bones. Distinguish named parts, approximate locations and cards without tap targets.
- Offer only available layers and pages. Support recovery from missing models and packs.
- Include build assets, previews and regional models in offline downloads and verify completeness.
- Use local calendar dates for records, handle repeat reminders and validate an entire backup before merging. Warn when the browser cannot persist a change.

## 0.2.0 — 10 animals, realistic 3D, tracker (October 2026)

**Animals & content**
- 8 new packs: horse, cow, goat, sheep, pig, rabbit, chicken, parrot (53–55 structures each, 5 playbooks, 10+ remedies, 10 quiz questions, 10 symptoms).
- New pack files: `breeds.json` (breeds, varieties, local ★ breeds, growth bands) and `clinical.json` (vitals, lab ranges, body condition, vaccination, parasites, diseases, toxins, monitoring rules, sources).
- Remedies schema v1.1: safe home care, detailed traditional practices with evidence and risks, references.

**3D**
- Realistic CC-licensed model layers for every animal (skin/body, skeletons, cat muscles), processed for mobile (`tools/models/`, `docs/3D_PIPELINE.md`).
- Nearest-structure picking on unsegmented models; selected structures glow through the realistic model.
- Procedural scenes: yard, living room, paddock, pasture, pen, hutch, farmyard, perch room (toggle in Settings).
- Loading indicator; per-animal camera from model height.

**Tracker ("My animals")**
- Device-only animal profiles, check-ins, health records with due dates, charts vs breed growth band, analysis engine with alerts and insights, JSON backup/restore. See `docs/TRACKER.md`.

**UI**
- Light, modern design (dark mode optional), new home page with model thumbnails, Breeds, Clinical and Credits pages.

**Docs**
- New: `PRODUCT.md`, `ARCHITECTURE.md`, `3D_PIPELINE.md`, `TRACKER.md`, `CONTENT_GUIDE.md`, this changelog. Updated README, schema, roadmap, asset sourcing.

## 0.1.0 — MVP (October 2026)
- Dog and cat packs with procedural placeholder anatomy, playbooks, remedies, symptoms, quizzes, progress, offline PWA, i18n, validator.
