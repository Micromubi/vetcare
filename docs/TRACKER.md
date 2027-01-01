# "My animals" — tracker & analysis engine

Owners and farmers record an animal's weight, condition and daily signs over time; the app compares them with breed and species norms and says when something needs attention. **No account in this version**: data stays on the device.

## User flow

1. **Add an animal** (`#/animals/new`): name, species, breed (from the pack's `breeds.json`, ★ = local), sex, neutered, birth date *or* approximate age, ID tag (ear tag, microchip, leg ring), photo (downscaled to ≤320 px), notes. A "flock" or "herd" can be tracked as one profile.
2. **Check in** (weekly or when unwell): the form shows only the metrics relevant to the species (`clinical.monitoring.metrics`), e.g. eggs for chickens and milk for cows/goats. Scales use words, not numbers (*None / Reduced / Normal / Increased*).
3. **Health records**: vaccination, deworming, vet visit, treatment, illness, test, breeding, other — with optional *next due* date. Vaccine and parasite names are suggested from `clinical.json`.
4. **Overview**: weight chart with the breed's typical band shaded, other metric charts, analysis (alerts + insights), "coming up" reminders, breed watch-list and the species' normal values.
5. **Home** shows "Needs your attention" for any animal with alerts or a due check-in.

## Data model (`src/core/tracker.js`)

```jsonc
{
  "version": 1,
  "animals": [{ "id", "name", "species", "breedId", "sex", "neutered", "birthDate", "birthEstimated", "photo", "idTag", "notes", "createdAt" }],
  "logs":    [{ "id", "animalId", "date", "metrics": { "weight": 21.1, "temperature": 39.9, "appetite": 1 }, "note" }],
  "events":  [{ "id", "animalId", "date", "type", "title", "notes", "nextDue" }]
}
```

Stored under `localStorage["vetcare3d.tracker.v1"]`. Backup downloads a JSON copy. Restore validates the entire file before adding new records by ID. Existing device records take precedence, so repeated imports do not create duplicates. If device storage is full, export a backup before closing the tab. Calendar dates follow the device’s local time.

## Analysis (`src/core/analysis.js`)

Pure functions: `analyze({ animal, logs, events, clinical, breed })` → `{ status, alerts[], insights[], band, due[], next, age }`.

| Step | Logic |
|---|---|
| Age | From birth date; approximate ages are converted to an estimated birth date and flagged. |
| Growth band | `breed.growth.points` (min–max kg by age), linear interpolation; beyond the last point the adult band for the animal's sex holds. |
| Pack rules (`clinical.monitoring.alerts`) | `pctChange` (change over a window, e.g. −10 % in 30 days); `outOfRange` (explicit range, or the species' vital-sign range, young vs adult); `belowGrowthCurve` (< 95 % of band minimum); `missingLog` (no entry for N days). |
| Built-in checks | Weight above/below breed band; body-condition score outside the species' ideal; appetite / droppings / activity at zero within 48 h (→ see a vet today); overdue health records. |
| Insights | 6-week weight slope vs the breed's expected gain at this age; position in the band; laying rate; milk average. |
| Status | Highest urgency of all alerts: `ok` → `monitor` → `soon` → `emergency`. |
| Next check-in | Soonest due metric by its frequency (daily / weekly / monthly), never in the past. |

Every alert carries a plain-language message and the evidence (e.g. "−12.4 % in 28 days"). The engine is **decision support, not diagnosis**: thresholds are conservative, pack data is vet-reviewed, and the UI repeats that reference ranges vary by laboratory and breed.

## Privacy

- Nothing leaves the device; no analytics event contains tracker data.
- Photos are downscaled before storage.
- Clearing browser data deletes the tracker, so the UI promotes backups.
- When accounts arrive, Nigerian users are covered by the **Nigeria Data Protection Act 2023**: explicit consent, purpose limitation, export and deletion on request.

## Roadmap

1. **Reminders** — local notifications in the Capacitor app; optional WhatsApp/SMS reminders (needs a backend and opt-in).
2. **Accounts & sync** — Supabase/Postgres tables mirroring the JSON shape; per-record `updatedAt`; last-write-wins merge; end-to-end export.
3. **Vet sharing** — share a read-only health summary (PDF or link) with a clinic; QR code on the animal card.
4. **Herd/flock mode** — group records, per-group production (eggs/day, milk/day, mortality %), feed-conversion ratio.
5. **Smarter analysis** — breed-specific curves from collected (consented) data; seasonality; anomaly detection on daily signs; nearby disease alerts from veterinary services.
6. **Clinic edition** — reference only; competing clinic-management systems (e.g. Veterian) cover appointments and invoicing, so the opportunity is to connect to them, not to replace them.
