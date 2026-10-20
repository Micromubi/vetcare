# Content guide

Rules for anyone (human or AI-assisted) writing veterinary content for VetCare 3D. Pack file shapes are in `docs/PACK_SCHEMA.md`.

## Principles

1. **Safety first.** Every structure, remedy and symptom ends with when to see a vet. Emergencies are called emergencies.
2. **Honest evidence.** Evidence ratings are `strong | moderate | limited | none`. Popular ≠ proven.
3. **Local relevance.** Primary audience: pet owners and smallholder/commercial farmers in Nigeria and West Africa. Use local breeds, diseases (PPR, ASF, Newcastle, trypanosomiasis, rabies…), plants and practices, and keep content valid worldwide.
4. **Plain language.** Short sentences; define terms the first time; a farmer with a phone should understand it.
5. **Draft until reviewed.** Every record carries a `review` object. Nothing is `reviewed` without a licensed vet's name, credentials and licence number (VCN in Nigeria).

## Hard rules

- **No drug doses** anywhere in the app. Name drug classes and say "your vet will choose the product and dose".
- **No doses for traditional remedies**, ever. Describe how the practice is done in words only.
- Traditional and home remedies are **never presented as a replacement** for veterinary care.
- **Harmful practices are labelled harmful** (e.g. engine oil or kerosene on skin, firing/branding, tobacco dewormers, powders blown into eyes).
- **Food animals**: mention milk/meat/egg **withdrawal periods** wherever drugs are discussed.
- **Notifiable diseases** are flagged with "report to state veterinary services"; zoonoses are flagged with how people are protected.
- Reference ranges must cite a source and note that labs differ.

## Sources

Preferred: MSD/Merck Veterinary Manual; WOAH (OIE) Terrestrial Manual and disease cards; FAO; university teaching hospitals (Cornell, UC Davis, RVC, Edinburgh, ABU Zaria, Ibadan); WSAVA / AAHA / AAEP / BVA guidelines; breed societies; peer-reviewed papers (including Nigerian ethnoveterinary surveys). Record sources in `clinical.json → sources` and reference them by id. **Never invent a citation.**

## Using exam questions and other people's material

Exam question banks (NAVLE-style, board exams, university past papers, textbook question sets) are a great **map of what matters**: the topics they test are what vets need to know. But most are **copyrighted**:

- ✅ Use them to find topics, check coverage, and test our own understanding.
- ✅ Write **original** questions and explanations on those topics, citing open references for the facts.
- ✅ Use question sets that are explicitly openly licensed (e.g. CC BY), with attribution, or with written permission (universities are natural partners).
- ❌ Do not copy or paraphrase-copy questions, answer options or explanations from paid banks, textbooks or past papers.
- ❌ Do not scrape websites whose terms forbid reuse ("all rights reserved"), including clinic-software sites.

The same rules apply to images and diagrams.

## Quiz writing

- One clear correct answer; plausible distractors; an explanation that teaches; `focus` links to the 3D structure.
- Mix recall (where is the rumen?), application (what do you do first?) and safety (which sign is an emergency?).
- Target ≥ 30 questions per species before launch, tagged by difficulty (owner / farmer / student).

## Review workflow

`draft` → `in_review` (vet comments) → `reviewed` (name, credentials, licence, date). Re-review on every change and at least yearly. The production build should refuse packs with unreviewed records (see `docs/PACK_SCHEMA.md`).
