# Phased roadmap

Timeline assumes a small dedicated team. Week 0 = team and vet reviewer contracted.

## Done so far (demo v0.3)

- ✅ 10 animal packs (dog, cat, horse, cow, goat, sheep, pig, rabbit, chicken, parrot) with anatomy, playbooks, remedies, quizzes, symptoms.
- ✅ 3D layers for all ten animals, with exact selection on the draft dog skeleton and estimated targets or card lists elsewhere.
- ✅ Breeds, clinical reference, expanded remedies with traditional practices and references (being completed per animal).
- ✅ "My animals" tracker with growth bands, alerts and health records — device-only, no accounts.
- ✅ Light, modern UI; documentation set (`docs/`).

## Phase 0 — Foundations (weeks 0–4), alongside Phase 1
- Asset sourcing sprint (see `ASSET_SOURCING.md`) — **critical path**. The free models prove the experience; release needs segmented, vet-verified models.
- Contract a licensed veterinarian as content reviewer; agree the review workflow and style guide (`CONTENT_GUIDE.md`).
- University partnership (e.g. ABU Zaria, University of Ibadan) for review, CT data, original exam-style question banks and student beta testers.
- Legal: medical disclaimer, privacy policy (NDPA 2023 compliance for Nigerian users), terms.

## Phase 1 — MVP launch (weeks 4–16)
| Weeks | Work |
|---|---|
| 4–8 | Vet review of all Dog + Cat content (110 structures, 10 playbooks, 20 remedies, 20 quiz items, 20 symptoms). Fix and mark `reviewed`. |
| 4–10 | 3D artist delivers segmented GLB models (2 LODs each); swap into packs. |
| 6–10 | Backend: auth, progress sync, Strapi/Sanity CMS with review statuses; analytics (PostHog). |
| 8–12 | Capacitor Android/iOS builds; offline packs stored on device; performance testing on low-end Android. |
| 10–14 | Closed beta: 50–100 users (pet owners + vet students). Measure success metrics; fix. |
| 14–16 | Public launch: web + Google Play (+ App Store). |

**MVP success metrics** (instrumented already): session length and structures explored per session; playbook completion rate; quiz score improvement over time; D7/D30 retention (after accounts are added).

## Phase 2 — Depth (months 4–7)
- Add nervous and respiratory systems as separate layers; lymphatic later.
- "Spot the symptom" simulations: animated cases (limping gait, laboured breathing) with a guess-the-cause flow.
- Animations: heartbeat, breathing, joint movement.
- More playbooks (first aid: choking, heatstroke, bleeding, poisoning; senior care; puppy/kitten care).
- Localisation: Hausa, Yoruba, Igbo, French (UI + content overlays).
- Monetisation: free core + premium (all playbooks, offline packs, quizzes), and institution licences for vet schools and clinics.

## Phase 3 — More animals and channels (months 7–12)
- New packs: duck, turkey, guinea fowl, donkey, camel, fish (catfish/tilapia farming), reptiles — no core code changes.
- Tracker: accounts and sync, WhatsApp/SMS reminders, share-with-vet summaries, herd/flock mode (see `TRACKER.md`).
- Market note: for Nigeria and West Africa, **goat, sheep and poultry** packs may have larger demand (farmers, extension workers, vet students) than exotic pets.
- AR mode (view the model in the room), clinic edition (vets explaining to clients), teacher dashboards.
- Reconsider Unity/Unreal only if surgical simulation or VR becomes a goal.
