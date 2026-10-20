# Free & openly licensed resources — DOG (verified)

Research date: 2026-10-19. Scope: free resources that may legally be used in a **commercial** app.
Accepted: CC0, public domain, CC BY, CC BY-SA, MIT / Apache / ISC / OFL, or written permission.
**Not accepted without permission:** anything NonCommercial (NC) or NoDerivatives (ND).

How this was verified:
- **Sketchfab:** licence read from the public API (`api.sketchfab.com/v3/search` and `/v3/models/{uid}`), downloadable models only, unless noted.
- **Zenodo, MorphoSource, Kaggle, Hugging Face, Mendeley, Wikimedia Commons:** licence read from each site's API or the record page.
- **Other pages** were opened directly. "Unverified" means we could not see a licence on the page itself.

**Usable?** column: **yes** = licence allows commercial use (follow the attribution / share-alike terms) · **needs permission** = NC/ND, all-rights-reserved or unclear · **no** = not usable.

> **ShareAlike (BY-SA) warning.** Licence our *adapted asset* (the edited GLB, the edited text) under the same BY-SA terms. This does **not** make the app code BY-SA. Keep BY-SA assets as separate files with their own credits.
>
> **CC BY credits.** Every CC BY / BY-SA item needs a credit: title, author, source link, licence, and "modified" if we changed it. Use an in-app "Credits" screen generated from the asset manifest.

---

## 1. 3D dog anatomy models

Already in use (not repeated below): Wolf Skeleton (ahnaftauseef), German Shepherd (CC BY), Canine Model (lovadahn), Normal Canine Heart Anatomy (pixelbeaker), Dog, Liver (3DVet_Printing).

### 1a. Usable now (commercial-OK)

| Name | Link | Licence | What it gives us | Usable? | Notes |
|---|---|---|---|---|---|
| 3D Canine Anatomy: Normal Abdomen — pixelbeaker | https://sketchfab.com/3d-models/3d-canine-anatomy-normal-abdomen-962de878d2e94b75b10075931f0edaa3 | CC BY 4.0 | Abdominal organs **segmented from a CT data set** (normal anatomy) | yes | 1.29 M faces. Must decimate (target under 150k) and split organs. **Best organ source found.** |
| Canine Abdomen Colored 2 — sonea | https://sketchfab.com/3d-models/canine-abdomen-colored-2-ef3b4ef1cf4c448fa25ecdbd1bc533ef | CC BY | Colour-coded canine abdomen | yes | 2.38 M faces, no description. Check the organ labels ourselves. |
| Canine Skull Bony Structures — sonea | https://sketchfab.com/3d-models/canine-skull-bony-structures-521b1285f5344a61a017efef825ac147 | CC BY | Canine skull bones | yes | 1.7 M faces. |
| Canine Heart Blood Volume – arterial & venous — pixelbeaker | https://sketchfab.com/3d-models/canine-heart-blood-volume-arterial-venous-a74ef26cf06e4679838cc2090aef9f87 | CC BY | Blood pool / great vessels of the heart (arterial vs venous) | yes | 633k faces. Good for a "blood flow" lesson. |
| Canine Patent Ductus Arteriosus (2 versions) — pixelbeaker | https://sketchfab.com/3d-models/canine-patent-ductus-arteriosus-0bdf123941ae490cb6e5c8a518581549 · https://sketchfab.com/3d-models/canine-patent-ductus-arteriosus-7032e004a9494fa98ebb321d198ebb6e | CC BY | PDA congenital defect shown in the heart blood volume | yes | 1.02 M / 422k faces. Pathology module (vet student level). |
| Canine Ear Trainer — pixelbeaker | https://sketchfab.com/3d-models/canine-ear-trainer-e9644a7370b641e1aa1cfc7c523514f2 | CC BY | External and internal ear structures **reconstructed from CT** | yes | 97k faces (light). Good for an otitis / ear-cleaning lesson. |
| Normal Canine Heart — atugman | https://sketchfab.com/3d-models/normal-canine-heart-acb173cf049448d4ae927ddea2a89753 | CC BY | Normal heart | yes | 179k faces. A lighter alternative to the pixelbeaker heart. |
| Abnormal Canine Heart (aorta–right atrial tunnel) — atugman | https://sketchfab.com/3d-models/abnormal-canine-heart-e5c53b7c6a3a4fa8a73892d05a5a4117 | CC BY | Congenital heart defect | yes | 82k faces. Rare defect, so professor level only. |
| Plastinated Canine Heart #0003 / Canine Anatomical Plane #0001 — Visible Heart Labs (Univ. Minnesota) | https://sketchfab.com/3d-models/plastinated-canine-heart-0003-0d11d0310e0d46569a632ec3f201b0a1 · https://sketchfab.com/3d-models/canine-anatomical-plane-0001-caed1840971c47bdb8795e6dcf3869dc | CC BY | Real plastinated dog heart cut coronally (internal chambers and valves) | yes | About 800k faces each, photogrammetry textures. Excellent realism for a "cut-open heart" view. |
| Canine Skin (UQ Vet School) — Nick Wiggins | https://sketchfab.com/3d-models/canine-skin-dcdd68fa8cfd41ea9a95fac171f86ec7 | CC BY | Whole-dog external skin surface **from MRI DICOM**, processed in 3D Slicer | yes | 2.4 M faces. Useful as an anatomically true body shell to register organs inside. |
| Canine Forelimb V1 / V2 — OVCanatomy (Ontario Vet College) | https://sketchfab.com/3d-models/canine-forelimb-v1-98b75ec29f8649da888ed28f42505ad5 · https://sketchfab.com/3d-models/canine-forelimb-v2-10364efcdf294aecaf4ca3ec7b239059 | CC BY | Forelimb model (modelled by Joshua Antunes) | yes | 99k / 44k faces, light. Check whether muscles are included. |
| Dog Transverse / Sagittal / Coronal Plane demos — UoNVet_COI (Nottingham SVMS) | https://sketchfab.com/3d-models/dog-transverse-plane-demo-317fbdd8a4134f1f9ab12f49bef8049b · https://sketchfab.com/3d-models/dog-sagital-plane-demo-427a932ee6514fa39ce23b34a20277a5 · https://sketchfab.com/3d-models/dog-coronal-planes-demo-9d46b02ca1564674b021a291d6595f98 | CC BY | Anatomical planes teaching models | yes | 34–41k faces. Ready-made content for a "body planes and directions" lesson. |
| 3D Dog Bone Project (Massey Univ., NZ) — nzfauna: Partial skeleton, upper skull, lower jaw, scapula, humerus, ulna, femur, hip bone, C7, L1 | https://sketchfab.com/3d-models/3d-dog-bone-project-partial-dog-skeleton-65a6c5db1c4c477aba475af5d86d59a5 (hub with links to each bone) | **CC BY-SA** for the bones listed | High-fidelity scans of individual real dog bones | yes (BY-SA) | 0.5–2.8 M faces each, so decimate. ⚠ **Atlas, radius, tibia and fibula from the same project are CC BY-NC → needs permission.** |
| Dog (Canis familiaris) Dolichocephalic / Brachycephalic — Univ. of Edinburgh Open.Ed (R(D)SVS) | https://sketchfab.com/3d-models/dog-canis-familiaris-dolichcephalic-5d8d86a270b64f05aab45c3d09f350a6 · https://sketchfab.com/3d-models/dog-canis-familiaris-brachycephalic-610867e1995a48a5a80be342291e4520 | CC BY | CT reconstructions (CT courtesy Dr T. Schwarz) comparing long-nosed vs flat-faced dogs | yes | 555k / 284k faces. Good for teaching breathing problems in brachycephalic (flat-faced) breeds. |
| Basenji (Canis familiaris) cranium, mandible, scapula, humerus, pelvis — DigitalZooarch | https://sketchfab.com/3d-models/basenji-canis-familiaris-cranium-8956d301a50c45f1a1c348462e0d1fd7 | CC BY | Bones of a Basenji, an **African breed** | yes | 0.8–1.5 M faces. Good local relevance (African dog). |
| Canine (dog) Molar — Melbourne Dental School | https://sketchfab.com/3d-models/canine-dog-molar-9f5473b7a7e54b22927bd48cc34b5bdc | CC BY | Dog molar from **micro-CT at 27 µm** | yes | 1.8 M faces. For the teeth / dental lesson. |
| Dog skulls (several) — Yale Peabody (Pekinese), RISD Nature Lab (domestic, bulldog), Univ. Birmingham CTL, Mammal Research Inst. PAS, Univ. Toulouse (JChanteloupUPS) | https://sketchfab.com/3d-models/canis-familiaris-domestic-dog-pies-domowy-b02b74081f9e45389b027c7568799538 · https://sketchfab.com/3d-models/dog-skull-58b3f22e325e4de6a2cb973176e7fed2 (others: search the API) | CC BY | Museum-grade dog skulls of several breeds | yes | We do not need many of these. Pick one or two for a skull-comparison feature. |
| Canine pelvis / Domestic Dog Pelvis — RISD Nature Lab | https://sketchfab.com/3d-models/canine-pelvis-530e74d37a26414eb53f7ca5ffdf296b | CC BY | Pelvis scan | yes | For a hip dysplasia lesson. |
| Dog 3D Scan Post-Surgery — Laserdesign | https://sketchfab.com/3d-models/dog-3d-scan-post-surgery-bd0658c94bbc42139e25aee2f0617da4 | CC BY | 3D scan of a dog after surgery | yes | 1.4 M faces. Not yet inspected. Possible use: wound / surgery-care visual. |
| Low-Poly Dog Skeleton — Henrique Grecov | https://sketchfab.com/3d-models/low-poly-dog-skeleton-84020a503651456e93efecdded3183e8 | CC BY | Stylised skeleton, only 5.9k faces | yes | Good for very low-end phones or the "village" UI mode. Not anatomically exact. |
| Dog Skull (CT scan) — NIH 3D, LeeDock | https://3d.nih.gov/entries/3DPX-000282 | **CC0** | Dog skull from a CT scan, colour-printable mesh | yes | No attribution required. |

### 1b. Outstanding but NOT commercially licensed (would need permission)

| Name | Link | Licence | What it gives us | Usable? | Notes |
|---|---|---|---|---|---|
| LMU Munich vet anatomy (vetanatMunich): almost every individual dog bone (humerus, radius, femur, tibia, patella, carpals, vertebrae, sternebrae…) plus a dog **kidney** | https://sketchfab.com/vetanatMunich | CC BY-NC-ND (bones); kidney not downloadable | The most complete per-bone dog set online | needs permission | Ask LMU (Institute of Veterinary Anatomy). |
| Univ. of Georgia (jmoore.uga): Canine brain & brainstem, cranial nerves, arterial supply and venous drainage of the brain | https://sketchfab.com/jmoore.uga | Not downloadable (all rights reserved) | Exactly the **brain / nerve / vessel** content we lack | needs permission | **High-value permission request.** |
| Univ. of Zurich (vetanat.uzh): plastinated dog internal organs situs, male and female reproductive organs | https://sketchfab.com/vetanat.uzh | Not downloadable | Real organ situs | needs permission | |
| pixelbeaker: Canine Head Anatomy Cutaway, Canine Skull and Brain, Heart muscle tissue + blood volume | https://sketchfab.com/pixelbeaker | Not downloadable | Head, brain and myocardium | needs permission | Same author as our CC BY heart and abdomen, so a friendly ask. |
| Dog Forelimb Musculature 1 & 2 — billryerson; muscles of the canine head / medial brachium — benk | https://sketchfab.com/3d-models/dog-forelimb-musculature-fb75243ace594892883b3340dc77b1c4 | Not downloadable | **Muscles (écorché)**, which we lack | needs permission | |
| VetVis3D: dog kidney cortex / medulla | https://sketchfab.com/3d-models/dog-right-kidney-cortex-c81668a1236f4af2b4ea4d8dbf3c3648 | Not downloadable | Kidney | needs permission | |
| Dog Anatomy 1 / 2 — David Wigforss (dwigfor) | https://sketchfab.com/3d-models/dog-anatomy-1-3cc3b755813446a5adbd8c9faa37f30d | CC BY-NC | Scans of an anatomy specimen | needs permission | Only about 10k faces. |
| Explodable 3D Dog Skull for Veterinary Education (Hooker et al., MorphoMuseuM 2025) | https://www.morphomuseum.com/specimenfiles/view/1858 | **Unverified.** Page shows only "© CNRS ISEM / Assoc. Palaeovertebrata" | Each cranial bone segmented separately from CT of a juvenile dog (PLY) | needs permission / verify | Perfect for an "explode the skull" feature. Email the authors. |
| American Bulldog skull (NIH 3D 3DPX-022753) | https://3d.nih.gov/entries/3DPX-022753 | CC BY-NC-ND (per NIH 3D listing, seen in search results) | High-detail CT skull | needs permission | |

### 1c. Repositories checked with nothing new usable
- **MorphoSource:** checked via API. All 26 *Canis familiaris* media records and the "dog" query return `CommercialUseNotPermitted`. Not usable without permission.
- **Smithsonian:** only a CC0 *record* of a partial dog cranium (https://si.edu/object/canis-familiaris:nmnhvz_7261579). No dog 3D model found on 3d.si.edu.
- **Thingiverse / Printables:** no CC-licensed dog anatomy model could be verified (search engines returned only paid stores). Not checked through their own search, which needs an account or API key.
- **Gap:** no commercially usable downloadable model of **muscles, nerves, brain, eye, lungs, kidney or stomach on its own** exists. We must build these ourselves from the CT/MRI data in section 2, or get permission (UGA / pixelbeaker / LMU).

---

## 2. Open dog CT / MRI data (for segmenting in 3D Slicer)

| Name | Link | Licence | What it gives us | Usable? | Notes |
|---|---|---|---|---|---|
| Cortical Atlas of the Canine Brain — Johnson & Barry, Cornell (2019; paper: Sci Rep 2020) | https://ecommons.cornell.edu/entities/publication/2b2e5e6a-42d7-4f68-8039-53f220c9d838 | **CC0 1.0** | Population **T1 MRI brain template** (30 normal dogs), grey/white matter and ventricle probability maps, 234 cortical regions | yes | 4 MB zip. **The fastest route to a real 3D dog brain:** threshold the template, then surface it in Slicer. A newer version exists ("CornDog" v3 in AFNI). |
| Structure and scaling of the middle ear in domestic dog breeds — M. J. Mason, Cambridge | https://zenodo.org/records/10410546 | CC BY 4.0 | **Micro-CT stacks** (8-bit JPEG + voxel size) of ear regions of 17 breeds, a mongrel and a wolf | yes | 1–5 GB per breed. Use for ear / tympanic bulla models. |
| Auditory fMRI in dogs (anaesthetised beagles) — Bach et al. | https://zenodo.org/records/5001226 | CC0 | Beagle **brain MRI** volumes (with normalisation templates per the paper) | yes | About 1.8 GB. Contents not inspected file-by-file. |
| Awake fMRI face area in dogs — Dilks et al. | https://zenodo.org/records/4980718 | CC0 | Dog brain MRI/fMRI | yes | 351 MB. |
| Body- and animacy-responsive areas in dog and human — Boch et al. | https://zenodo.org/records/7691966 | CC BY 4.0 | `struc_scans.zip` (258 MB) **structural brain MRI of 15 dogs** plus functional scans | yes | |
| VetXRay — 9,882 annotated canine & feline thoracic radiographs (Univ. Padua) | https://zenodo.org/records/19051776 | CC BY 4.0 | Chest X-rays with 17 lesion labels and image-quality labels | yes | About 40 GB. 2D X-ray, not CT, but excellent for a "read the chest X-ray" module and ML. |
| Endocasts and brain volume of dogs — Garamszegi | https://zenodo.org/records/7846643 | CC0 | Brain volume table by breed (spreadsheet only) | yes | Data only, no images. |
| CATCH — canine cutaneous tumour histology (Vetmeduni Vienna) | https://phaidra.vetmeduni.ac.at/o:2101 | CC BY 4.0 | 350 annotated whole-slide images, 7 skin tumour types | yes | Microscopy. Professor-level pathology. |
| Stereotaxic breed-averaged T2w canine brain atlas — Nitzsche et al., NeuroImage 2019 | (repository pages only: https://boris.unibe.ch/116460) | Not open; "request a copy" | T2 brain atlas | needs permission | |
| Dog skull GLB — Scan-the-World (Zenodo) | https://zenodo.org/records/21243371 | CC BY-NC-SA 4.0 | CT-derived skull mesh | needs permission | |

**Not found:** an openly licensed **whole-body dog CT** (DICOM) on Zenodo, Figshare, TCIA, MorphoSource or Dryad. The closest usable whole-body sources are the CC BY "Canine Skin" (MRI) mesh and the pixelbeaker CT abdomen mesh. **Action:** ask a Nigerian vet school (Ibadan, ABU Zaria, UNN, Ilorin) or the Edinburgh / Massey / UQ teams for one anonymised normal whole-body CT under CC BY.

---

## 3. Open textbooks, OER and reference text

| Name | Link | Licence | What it covers | Usable? | Notes |
|---|---|---|---|---|---|
| Anatomy and Physiology of Animals (Wikibooks; R. Lawson, for vet nurses) | https://en.wikibooks.org/wiki/Anatomy_and_Physiology_of_Animals | CC BY-SA (Wikibooks footer) | 16 chapters: cells, skin, skeleton, muscles, circulation, respiration, digestion, urinary, reproduction, nerves, endocrine, senses, plus self-tests | yes (BY-SA) | ⚠ The Otago/CUNY copy elsewhere is listed as CC BY-NC-SA. **Use the Wikibooks version only**, and check each image's own licence. |
| The Organ-ised Life of Animals (Charles Sturt Univ.) | https://opentext.csu.edu.au/organisedlifeofanimals/ | CC BY-SA 4.0 (book home page) | Animal body systems, with self-tests | yes (BY-SA) | |
| Sisson, *The Anatomy of the Domestic Animals* (1914) | https://archive.org/details/cu31924001263270 | Public domain (published in the US in 1914) | Classic anatomy including the dog, with hundreds of line drawings | yes | **Illustrations are reusable without credit.** The text is outdated (old terminology), so use it for drawings only. |
| Bradley, *A Guide to the Dissection of the Dog* (1912) | https://archive.org/details/cu31924021941830 | Public domain (1912; author died 1937) | Region-by-region dog dissection | yes | Same caveat as Sisson. |
| Wikipedia (dog anatomy, diseases) | https://en.wikipedia.org | CC BY-SA 4.0 (text) | Broad coverage | yes (BY-SA) | Text only. Every image has its own licence. Have a vet verify facts before use. |
| OpenStax *Anatomy and Physiology* (1st ed.) and *Biology* (1st ed.) | https://openstax.org | CC BY 4.0 (OpenStax API) | Human A&P / general physiology (comparative background) | yes | ⚠ **The 2e editions are now CC BY-NC-SA.** Use the 1st editions only. |
| CDC (US) rabies, zoonoses and parasite pages; CDC PHIL images | https://www.cdc.gov/other/agencymaterials.html | **Public domain** (most content) | Rabies, ticks, worms, dog-bite first aid (human side) | yes | Credit CDC, do not imply endorsement, do not use the CDC logo. Some PHIL images are third-party: check each one. |
| FAO publications (2024 onwards) | e.g. https://doi.org/10.4060/cd1587en | Many recent titles are **CC BY 4.0** | Livestock / One-Health / rabies-related manuals | yes, per title | ⚠ Older FAO titles are **CC BY-NC-SA 3.0 IGO**, which needs permission (request at fao.org/contact-us/licence-request). **Check the copyright page of each title.** |
| WikiVet | https://en.wikivet.net | Footer: **CC BY-NC-ND 3.0** ("except where otherwise noted") | Huge vet encyclopaedia | needs permission | The Terms of Service mention CC BY for contributions, but the footer, which applies to readers, is NC-ND. |
| eClinPath (Cornell, clinical pathology) | https://eclinpath.com/terms-of-service/ | CC BY-NC-SA 4.0 | **Normal blood values**, haematology and chemistry explanations | needs permission | Outstanding, so ask Cornell. (Reference-range *numbers* are facts, but re-check them from a primary source.) |
| WOAH (World Organisation for Animal Health) Terrestrial Code / Manual | https://www.woah.org/en/terms-and-conditions/ | WOAH terms: unaltered, informational reuse only; **commercial use needs prior written permission** | Rabies, notifiable diseases | needs permission | Link to it rather than copying. |
| Veterinary Histology (Ohio State, Pressbooks) | https://ohiostate.pressbooks.pub/vethisto/ | CC BY-NC 4.0 | Histology of domestic species | needs permission | |
| Introduction to Veterinary Terminology (NorQuest, Pressbooks) | https://pressbooks.openeducationalberta.ca/veterinarymedicalterminology/ | CC BY-NC-SA 4.0 | Vet terms with H5P activities | needs permission | |
| *Where There Is No Animal Doctor* (Christian Veterinary Mission) | https://cvm.org/book/animal-health-where-there-is-no-animal-doctor | **Unverified** (licence page not reachable) | Village-level animal health, exactly our audience | needs permission | Contact CVM. Highly relevant for the farmer level. |

**Not found:** a CC BY / CC0 dog-specific clinical textbook (diseases, first aid, normal values). Clinical text will have to be written in-house (vet-reviewed), using public-domain CDC material and CC BY FAO titles as sources.

---

## 4. Images of dog health signs and icon sets

### 4a. Wikimedia Commons categories (checked via the Commons API; licences counted for files directly in each category)

| Category | Link | Licence mix (files) | Relevance | Usable? | Notes |
|---|---|---|---|---|---|
| Diseases and disorders of dogs (parent) | https://commons.wikimedia.org/wiki/Category:Diseases_and_disorders_of_dogs | Mixed (138 files, 20 subcats) | Index of everything below | yes, per file | |
| Dermatological diseases and disorders of dogs | https://commons.wikimedia.org/wiki/Category:Dermatological_diseases_and_disorders_of_dogs | 62 files: mostly CC BY-SA 3.0, some CC BY 2.0/3.0, PD, CC0 | Allergic dermatitis, Malassezia, alopecia | yes, per file | Subcats: **Canine mange (16)**, Atopic dermatitis in dogs (5), Canine alopecia (7), Perioral dermatitis (11), Sebaceous adenitis (8), Pemphigus (4), Discoid lupus (3), Nasal hyperkeratosis (4). |
| Canine mange | https://commons.wikimedia.org/wiki/Category:Canine_mange | per file | **Mange**, very common in Nigeria | yes, per file | Also see Category:Sarcoptic mange (29 files, mostly PD / CC BY; many are foxes or coyotes, so select dog images only). |
| Diseases and disorders of the eyes in dogs | https://commons.wikimedia.org/wiki/Category:Diseases_and_disorders_of_the_eyes_in_dogs | 59 files: PD 7, CC0 3, CC BY 2.0/3.0/4.0 8, BY-SA rest | Eye signs | yes, per file | Subcats: Cataracts in dogs (5), Ectropion (42), Tear stains (11), Exophthalmos (6), Microphthalmia (8). |
| Canine parvovirus | https://commons.wikimedia.org/wiki/Category:Canine_parvovirus | 6 files (PD 3, BY-SA 3) | Parvo signs and test kit | yes, per file | Few images, so we may need our own photos. |
| Canine distemper | https://commons.wikimedia.org/wiki/Category:Canine_distemper | 10 files (mostly CC BY 4.0) | Distemper | yes, per file | |
| Rabies in dogs | https://commons.wikimedia.org/wiki/Category:Rabies_in_dogs | 28 files (PD 16, CC0 4, CC BY 4.0 7) | Rabies awareness | yes | Many are historical Wellcome engravings (CC BY 4.0), good for a "danger" illustration. |
| Wounded dogs | https://commons.wikimedia.org/wiki/Category:Wounded_dogs | 52 files (PD 18, CC0 4, CC BY 2.0 8, BY-SA rest) | Wounds, bandaging | yes, per file | Some images are graphic. |
| Rhipicephalus sanguineus (brown dog tick) | https://commons.wikimedia.org/wiki/Category:Rhipicephalus_sanguineus | 24 files (CC0 9, PD 2, CC BY 2.0/4.0 9) | **Ticks** | yes | Also Category:Ctenocephalides canis (dog flea, 9 files). |
| Thin dogs / Fat dogs | https://commons.wikimedia.org/wiki/Category:Thin_dogs · https://commons.wikimedia.org/wiki/Category:Fat_dogs | per file (41 / 62 files) | **Body condition scoring** pictures | yes, per file | |
| Neoplasms in dogs | https://commons.wikimedia.org/wiki/Category:Neoplasms_in_dogs | per file (21 files) | Tumours (look for TVT) | yes, per file | |
| Canine leishmaniasis, Dirofilaria immitis, Myiasis, Tungiasis, Dog bites | e.g. https://commons.wikimedia.org/wiki/Category:Myiasis | per file | Parasites relevant to West Africa | yes, per file | Myiasis and tungiasis categories mix species (check each file is a dog). |

Not found as categories: "Gastric dilatation volvulus" (bloat), "dehydration", "dog vaccination", "ticks on dogs". These signs need commissioned illustrations or our own photos.

### 4b. Icon / pictogram sets

| Name | Link | Licence (verified from repo) | Relevant icons | Usable? | Notes |
|---|---|---|---|---|---|
| **Health Icons** (Resolve to Save Lives) | https://healthicons.org · https://github.com/resolvetosavelives/healthicons | **Icons CC0**; site code MIT | `zoonoses/` set: tick, cow, chicken, donkey, pig, rat, bat, snake, spider, mosquito; plus body, conditions, medications, diagnostics, PPE | yes | ⚠ **No generic dog icon** (only "guide-dog"). Human symptom icons (fever, vomiting, diarrhoea) adapt well. Built for low-literacy health workers, so it matches our users best. |
| Tabler Icons | https://github.com/tabler/tabler-icons | MIT | `dog`, `paw`, `bone`, `vaccine`, `first-aid-kit`, `thermometer`, `bug`, `virus`, `droplet` (confirmed to exist) | yes | 5,000+ line icons, consistent style. |
| Phosphor Icons | https://github.com/phosphor-icons/core | MIT | `dog`, `paw-print`, `first-aid`, `syringe`, `bug`, `thermometer`, `drop` (confirmed) | yes | 6 weights, including a "duotone" style friendly to low literacy. |
| Lucide | https://github.com/lucide-icons/lucide | ISC | dog, paw-print, syringe, etc. | yes | |
| Font Awesome Free 6 | https://github.com/FortAwesome/Font-Awesome | Icons CC BY 4.0, fonts OFL 1.1, code MIT | dog, paw, bone, syringe, tick/bug | yes | Attribution needed for the icons (CC BY). |
| OpenMoji | https://github.com/hfg-gmuend/openmoji | CC BY-SA 4.0 | Colour emoji: dog 🐕 (1F415), bone, worm 🪱, microbe 🦠 (confirmed) | yes (BY-SA) | Colourful, so good for village mode. |
| Twemoji (jdecked fork) | https://github.com/jdecked/twemoji | Graphics CC BY 4.0 | Dog, paw, microbe, syringe, drop | yes | |
| Noto Emoji (Google) | https://github.com/googlefonts/noto-emoji | Font OFL 1.1; most image resources Apache 2.0 | Same emoji set | yes | |

---

## 5. Offline text-to-speech (TTS) and voice for Nigerian languages

| Name | Link | Licence | Languages | Usable? | Offline feasibility / size / quality |
|---|---|---|---|---|---|
| **WAXAL TTS dataset** (Google + Media Trust Nigeria et al., 2026) | https://huggingface.co/datasets/google/WaxalNLP | Media Trust (Nigerian part): **CC BY-SA 4.0**; Univ. Ghana part: CC BY 4.0 | **Hausa, Igbo, Yoruba, Nigerian Pidgin, Fula** (configs `hau_tts`, `ibo_tts`, `yor_tts`, `pcm_tts`, `ful_tts`) | yes (BY-SA) | Single-speaker studio recordings of phonetically balanced scripts (over 180 h in total across 17 languages). **The best commercial-safe training data for all five of our languages.** Train small VITS/Piper voices on it, then export to ONNX. |
| Coqui TTS `hau/openbible/vits`, `yor/openbible/vits` | https://github.com/coqui-ai/TTS (see `TTS/.models.json`) | **CC BY-SA 4.0** (audio/text by Biblica, open.bible) | Hausa, Yoruba (also Ewe, Lingala, Twi) | yes (BY-SA) | Ready-trained VITS. The download zip is about 920 MB (includes training state); inference weights are much smaller after export. Runs on Android/browser via ONNX (sherpa-onnx has Coqui-VITS export scripts; these two voices are not pre-converted). Bible-reading style voice. |
| VITS-OpenBible-Hausa / -Igbo / -Yoruba (multilingual-tts) | https://huggingface.co/multilingual-tts/VITS-OpenBible-Igbo | **CC BY-SA 4.0**, trained **from scratch** (not from MMS) | Hausa, **Igbo**, Yoruba | yes (BY-SA) | Multispeaker VITS (22 kHz). The checkpoint is 998 MB (`model_last.pth`, probably includes optimizer state), so prune and export to ONNX. **Only commercial-safe ready model with Igbo** found. Quality not yet listened to. |
| BibleTTS (OpenSLR SLR129) | https://www.openslr.org/129/ | CC BY-SA 4.0 | Hausa (21 GB), Yoruba (6.3 GB), + Ewe, Lingala, Twi | yes (BY-SA) | Up to 80 h per language of 48 kHz studio speech. Training data. |
| Crowdsourced high-quality Yoruba speech (OpenSLR SLR86, Google) | https://www.openslr.org/86/ | CC BY-SA 4.0 | Yoruba (male + female) | yes (BY-SA) | About 907 MB. Training data with natural, non-Bible voices. |
| Mozilla Common Voice | https://commonvoice.mozilla.org | CC0 (Common Voice datasets) | Hausa (14 h recorded / 4.4 h validated), Yoruba (9.3 / 6.5 h), Igbo (20 / 2.6 h), **Nigerian Pidgin (16 / 13 h)**, Adamawa & Borgu Fulfulde (open for contribution) | yes | Stats read live from the CV API today. Many speakers but noisy phone audio: better for **speech recognition** than TTS. |
| Meta MMS-TTS (`facebook/mms-tts-hau`, `-yor`, `-pcm`, `-ful`) | https://huggingface.co/facebook/mms-tts-hau | **CC BY-NC 4.0** | Hausa, Yoruba, Pidgin, Fula (no Igbo model found) | **no** (needs permission) | 145 MB each, good quality, offline-capable. ⚠ **Any fine-tune of MMS inherits NC** (e.g. many community Hausa/Yoruba models of exactly 145 MB). |
| Piper voices (rhasspy/piper-voices) | https://huggingface.co/rhasspy/piper-voices | Per voice | **No Hausa / Yoruba / Igbo / Pidgin / Fulfulde** (has English and Swahili) | n/a | Piper is still our best *engine*: runs offline on Android and in the browser (WASM). Train our own Piper voices on WAXAL. |
| Coqui XTTS-v2 / YourTTS | (Coqui `.models.json`) | CPML / CC BY-NC-ND | Multilingual | **no** | |
| NaijaVoices (about 1,800 h, Hausa/Igbo/Yoruba) | https://arxiv.org/abs/2505.20564 | Reported as CC BY-NC-SA 4.0 (secondary source only) | ha, ig, yo | needs permission / verify | Large, but NC as far as we can tell. |
| CLEAR Global TWB-Voice-Hausa-TTS-1.0; Murya Piper Hausa | https://huggingface.co/CLEAR-Global/TWB-Voice-Hausa-TTS-1.0 · https://huggingface.co/adab-tech/murya-piper-hausa-tts | CC BY-NC 4.0 / CC BY-NC-SA 4.0 | Hausa | needs permission | The Murya Hausa voice is already in **Piper** format, so it is the easiest option if permission is granted. |
| FarmerlineML/main_hausa_TTS | https://huggingface.co/FarmerlineML/main_hausa_TTS | Card says CC BY 4.0 | Hausa | **treat as needs permission** | 145.2 MB, the same size as MMS, which suggests an MMS fine-tune. If so, the NC terms carry over. Ask Farmerline. |

**Recommendation:** use the Piper or sherpa-onnx runtime (MIT/Apache) and train our own small voices (about 20–60 MB each) on **WAXAL** (+ BibleTTS / SLR86). Until then, ship the CC BY-SA OpenBible VITS voices for Hausa, Yoruba and Igbo, and **pre-recorded human audio** for key phrases (the most reliable option for illiterate users).

---

## 6. Open dog-disease photo datasets (for a future on-device classifier)

⚠ **Provenance warning.** Many Kaggle and Roboflow datasets are images scraped from the web and re-uploaded under CC0 or Apache by people who do not own them. Several "dog skin disease" uploads are identical 229 MB copies with *different* licences. A licence label on Kaggle does **not** prove the uploader had the rights. Prefer datasets from an identifiable institution (rows marked ★).

| Name | Link | Licence | What it gives us | Usable? | Notes |
|---|---|---|---|---|---|
| ★ Pet dog skin diseases, multispectral (Mendeley Data, 2022) | https://data.mendeley.com/datasets/5dbht54kw7 | CC BY 4.0 | 95 dogs: bacterial dermatosis, fungal infection, allergic dermatitis, healthy (clinical images) | yes | Hospital-sourced, so clean provenance. The multispectral device differs from a phone camera. |
| ★ VetXRay (Univ. Padua) | https://zenodo.org/records/19051776 | CC BY 4.0 | 9,882 labelled thoracic X-rays | yes | For a vet-professional X-ray model. |
| ★ 7 Common Canine Tumours Cytology (L. Ressel, Liverpool) | https://zenodo.org/records/19493409 | CC BY 4.0 | Cytology tiles of 7 tumour types | yes | Microscope images, professor level. |
| Dogs Skin disease dataset (yashmotiani) | https://www.kaggle.com/datasets/yashmotiani/dogs-skin-disease-dataset | CC0 (Kaggle label) | 4 classes: fungal, bacterial, hypersensitivity, healthy (197 MB) | yes, with provenance risk | Uploader states "many flaws". The class names match the Mendeley set, so it may be derived from it. |
| Dog's skin diseases (Image Dataset) (youssefmohmmed) / Dog's skin diseases (josephsudheer0506) | https://www.kaggle.com/datasets/youssefmohmmed/dogs-skin-diseases-image-dataset · https://www.kaggle.com/datasets/josephsudheer0506/dogs-skin-diseases | Apache 2.0 / CC0 (labels) | Skin disease classes (229 MB each, apparently the same data) | provenance risk | Two different licences on what looks like the same data, a red flag. |
| Eye diseases in dogs (qdqdeqsaaa) | https://www.kaggle.com/datasets/qdqdeqsaaa/eye-diseases-in-dogs | CC BY-SA 4.0 (label) | Dog eye disease images (318 MB) | provenance risk | No description. |
| Dog-Eyes dataset (sumitpaul789) | https://www.kaggle.com/datasets/sumitpaul789/dog-eyes-dataset | Apache 2.0 (label) | Dog eye images (484 MB) | provenance risk | No description. |
| Pet Disease Images (smadive) | https://www.kaggle.com/datasets/smadive/pet-disease-images | Apache 2.0 (label) | About 5,000 images, 27 classes (cats, dogs, others) | provenance risk | Likely web-scraped. |
| dog's diseases (amartya0roy) | https://www.kaggle.com/datasets/amartya0roy/dogs-diseases | CC0 (label) | 786 MB, no description | provenance risk | |
| animal_skin_disease (alexis12375) | https://www.kaggle.com/datasets/alexis12375/animal-skin-disease | CC BY-SA 4.0 (label) | 844 MB, multi-species | provenance risk | |
| Roboflow: DogSkinDisease (melisa); Tick_Detector (116 imgs); Tick and Flea Detection (343 imgs; adult/flea/larva); brown dog (R. sanguineus) | https://universe.roboflow.com/melisa/dogskindisease · https://universe.roboflow.com/tickdetector/tick_detector · https://universe.roboflow.com/ric-workspace/tick-and-flea-detection · https://universe.roboflow.com/brown-dog-tickkk/brown-dog | CC BY 4.0 (from Roboflow listing text in the search index; the pages blocked automated fetch, so **confirm manually**) | Hotspot / Malassezia classes; tick and flea bounding boxes | yes, after manual check | Small sets, but object detection for **ticks** is directly useful. |
| Kaggle sets marked "Unknown" licence (e.g. diemhuongnt12 dog-diseases-9class, "5 skin dog diseases", vekified v3) | https://www.kaggle.com/datasets/diemhuongnt12/dog-diseases-9class | Unknown | | **no** | |

**Recommendation:** for a classifier that works on Nigerian dogs and phone cameras, plan our **own consented photo collection** with partner vet clinics (license the photos to us, ideally CC BY so the dataset can be shared). Use the CC BY Mendeley set plus Commons images for pre-training and evaluation.

---

## Top picks to use next

1. **pixelbeaker "3D Canine Anatomy: Normal Abdomen" (CC BY, CT-segmented):** decimate and split into stomach, liver, intestines, kidneys and spleen for the organ module.
2. **Cornell Canine Brain Atlas (CC0):** generate the 3D brain mesh (plus grey/white matter) in 3D Slicer. No credit is legally required.
3. **Visible Heart Lab plastinated canine heart (CC BY):** real cut-open heart for the "inside the heart" view; pair it with the pixelbeaker heart blood-volume and PDA models for cardiology.
4. **pixelbeaker Canine Ear Trainer (CC BY) + Cambridge middle-ear micro-CT (CC BY):** ear and otitis lesson.
5. **Massey 3D Dog Bone Project (CC BY-SA bones only) + Basenji bones (CC BY) + NIH CC0 dog skull:** upgrade the skeleton beyond the wolf model, with an African breed.
6. **Nottingham dog anatomical-planes models + Edinburgh brachy/dolichocephalic CT models (CC BY):** quick wins for the vet-student content.
7. **Health Icons (CC0) + Tabler/Phosphor (MIT):** pictogram system for the symptom checker; add an OpenMoji/Twemoji colour layer for village mode.
8. **Wikimedia Commons:** dog mange / dermatology, eye, tick, wound, thin/fat-dog categories, keeping only CC0 / PD / CC BY files first. Record credits in the asset manifest.
9. **WAXAL TTS (CC BY-SA) → our own Piper voices** for Hausa, Igbo, Yoruba, Pidgin and Fula. Interim: CC BY-SA OpenBible VITS voices (Hausa / Yoruba / Igbo).
10. **Permission emails (high value):** UGA jmoore (canine brain, cranial nerves, brain vessels), pixelbeaker (head cutaway, brain), LMU Munich (full bone set, kidney), Cornell eClinPath (normal values), CVM *Where There Is No Animal Doctor*.

Not usable, so do not use: Meta MMS-TTS and any fine-tune of it, WikiVet content, MorphoSource dog scans, OpenStax 2e editions, older FAO NC-SA titles, Coqui XTTS.
