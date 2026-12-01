# scripts/ — maintenance, seeding, audit and drafting tools

For current work in progress, read HANDOFF.md if it exists.
(In this repo `../HANDOFF.md` is a historical 2026-05-20 handoff; current work is in `../log.md` — newest entries at the bottom.)

Project-wide rules are in [`../AGENTS.md`](../AGENTS.md) — read its data model and "two sources of truth" section first.
Run every script from the repo root (`node scripts/<name>.mjs …`).

## Rules for every script

- `scripts/*.mjs` are standalone Node tools. They use the service-role client via `scripts/_supabase.mjs`
  (which reads `.env.local` — the **real** project), NOT the `server-only` app modules. **Scripts bypass
  server-action guarantees — audit and dual-table sync are on you.** Always dry-run first; most take `--commit`/`--write`.
- **RPC rule:** any "make this version current" write goes through
  `svc.rpc("set_current_translation_version", …)` (migrations 0006/0007). **Never hand-write `is_current` in a one-off
  script without also updating `translation_current`** — that is exactly what desynced the corpus before (see log.md).
- Any new bulk/maintenance script: **dry-run by default**, print a full before→after diff, write new versions (never
  mutate text in place — the trigger blocks it anyway), and record `audit_logs`.
- AI/in-session drafts are only ever `ai_generated`, `is_current = false`: never current, never approved.

## Auditing a surah (run this before a surah is considered "done")

- `node scripts/audit-surah.mjs --surah N` — four-layer audit: structural integrity, mechanical
  conventions (D1/D2/typography), terminology vs the locked lexicon, completeness (quote spans,
  brackets, unnoted aqida verses, length-vs-Saheeh candidates). **Dry-run by default.**
  `--commit` applies ONLY the unambiguous mechanical class, as new append-only versions promoted
  through the RPC. `--status any` also lints `ai_drafted` segments. `--json <file>` for structured output.
  `--skip 21:87,22:5` holds those verses' mechanical fixes back: a verse that also carries a judgment
  note is annotated whole (typo included) instead of getting a new version that still has the defect.
- `node scripts/post-audit-annotations.mjs --surah N --file scripts/data/audit-findings/surah-N.json --commit`
  — publishes non-mechanical findings as open annotations on `/read/surah/N` so the sheikh rules on
  them in context. The JSON is `{ author, findings: [{ ayah, kind, text }] }` with `kind` ∈
  `kontni | non | ponktiyasyon` and Creole `text`. No flags = the original Surah 3 set. `--remove`
  withdraws that surah's audit annotations only.
- ⚠️ **The mechanical layer cannot catch a wrong verse.** Surah 3:17 was well-formed, correctly
  spelled, conventionally perfect — and was a duplicate of 3:16 with the real content missing.
  Only reading each ayah against the stored EN/FR references finds that class of defect. Do the
  meaning pass; don't let a green lint stand in for it.
- ⚠️ **Every approved surah needs the verse-by-verse meaning pass, not just the lint.** Until
  2026-09-25 it had only been done for 8–10; the corpus pass that day found ~200 meaning defects in 1–7
  and 11 (two more duplicated verses, 2:175 and 3:17; reversed referents; dropped clauses). Run it on
  every surah the sheikh finishes.
- Accepted notes and corpus-wide consistency changes are applied with
  `node scripts/apply-text-edits.mjs --file scripts/data/consistency/<batch>.json` (dry-run default,
  `--commit`, `--only 2:49,3:17`). Edits are exact find→replace data, reviewed before commit; each verse
  becomes one new append-only version through the RPC. Set `maxSurah` below the surah the sheikh is in.

## Drafting ahead of the sheikh

House style: [`../TEMPLATE_SURAH_DRAFT.md`](../TEMPLATE_SURAH_DRAFT.md) (from
[`../SHEIKH_STYLE_FEEDBACK_2026-06.md`](../SHEIKH_STYLE_FEEDBACK_2026-06.md)); file shape:
[`data/TRANSLATION_GUIDE.md`](data/TRANSLATION_GUIDE.md); independent review: [`data/REVIEW_GUIDE.md`](data/REVIEW_GUIDE.md).

- **Drafts ahead of the sheikh** (not yet reviewed) are fixed in their source files, not in the DB:
  `node scripts/apply-draft-edits.mjs --file scripts/data/consistency/<batch>.json [--write]` edits the
  `creole` strings in `scripts/data/translations/surah-0NN*.json` in place (same edit shape, plus
  `minSurah`), refusing any verse that is not `ai_drafted`, has a non-AI version, or whose file text
  differs from the DB. Then `node scripts/load-creole-drafts.mjs <file> --reason <batch> --model <id>`
  appends the revised drafts as new `ai_generated` versions (run loads in the background — many files
  exceed the 2-minute shell limit). Load after each batch; a second batch on an unloaded file is refused.
- ⚠️ **Juz Amma (78–114) is different:** imported (`import-juz-amma.mjs`) as ONE current `ai_generated` version,
  status `awaiting_review` — already visible in the reader. Its source is `scripts/data/final/surah-NNN.json` (not
  `translations/`, which holds the pre-review originals). Edit it with `apply-draft-edits.mjs` and `"dir": "final"` in
  the batch; **never** load it with `load-creole-drafts.mjs` (non-current versions → the old text stays current) —
  load it with `load-juz-amma-revisions.mjs` (new version promoted through the RPC, status stays `awaiting_review`).
- ⚠️ **`scripts/data/translations/surah-0NN*.json` for approved surahs (1–12…) are the ORIGINAL AI drafts,
  not the sheikh's text.** His approved wording lives only in the DB (`translation_current` / `is_current`).
  Never quote or copy from those files as "approved" — give drafting/review agents an export of the approved
  text from the DB instead. 2026-09-28: three Surah 39 draft notes cited superseded AI wording as approved
  (3:4 «Mèt vanjans», which he had replaced with «se Li ki gen pouvwa pou pini»; 10:32; 3:136).
- Before the sheikh reaches a drafted surah, give it the same meaning pass (read against AR/EN/FR +
  the approved parallels) — AI-draft errors he approves unchanged are the hardest to catch later.
  2026-09-26 pre-review of 13–28: ~180 fixes, 3 of them outright reversals (16:20, 25:3, 27:60).
- ⚠️ **JavaScript `\b` is ASCII-only.** In Creole text an accented letter creates a false word
  boundary (`/\b[nlkmtyws] ap\b/` matches inside `lòt ap`). Any new text rule must use the
  Unicode lookarounds (`LB`/`RB`/`uword`) in `audit-surah.mjs`, never bare `\b`.

## Sanity / integrity checks

- `node scripts/repair-current-flags.mjs` — dry-run report of `is_current` vs `translation_current` drift.
  ⚠️ Its `--write` mode trusts `translation_current` as truth and re-flags `is_current` to match; that is
  **wrong when the imam's `human_edit` is the real current but the denorm still points at an old AI draft**
  (it would demote the imam's edit). Use the reconciliation approach in log.md instead for that pattern —
  `reconcile-current.mjs` implements it (picks the right version, moves both tables through the RPC).

## Catalog

Default is read-only/dry-run unless the "Writes" column says otherwise.

| Script | What it does | Writes |
|---|---|---|
| `_supabase.mjs` | Helper: parses `.env.local`, returns a service-role client bound to `quran_ht` | — |
| `audit-surah.mjs` | Four-layer surah audit (above) | `--commit` (mechanical fixes via RPC) |
| `post-audit-annotations.mjs` | Posts audit findings as reader annotations; never touches text | `--commit`; `--remove` |
| `apply-text-edits.mjs` | Reviewed find→replace on **approved** segments (`data/consistency/*.json`) | `--commit` (via RPC) |
| `apply-draft-edits.mjs` | Same edit shape on **draft** JSON files in `data/translations/` (`"dir": "final"` → Juz Amma in `data/final/`) | `--write` (files only) |
| `load-creole-drafts.mjs` | Loads in-session drafts as `ai_generated`, not current; refuses approved/locked; skips identical | **writes immediately — no dry-run** |
| `seed-ai-drafts.mjs` | `<surah> <from> <to>`: OpenRouter drafts mirroring `requestAIDraft()`; skips ayahs already drafted | **writes immediately — no dry-run** |
| `promote-drafts-to-review.mjs` | Makes the latest AI draft current with status `in_review` (not approved) | `--write` (via RPC) |
| `normalize-approved.mjs` | Applies locked D1/D2 conventions to approved ayat (`--surah N`) | `--commit` (via RPC) |
| `reconcile-current.mjs` | Fixes `is_current` / `translation_current` drift without demoting the imam's edits | `--write` (via RPC) |
| `repair-current-flags.mjs` | Re-flags `is_current` to match `translation_current` (hazard above) | `--write` |
| `restore-imam-edits.mjs` | Recovery for the 2026-07-09 "Accept & Approve reverted my edit" bug; review the diff with the imam first | `--write` (via RPC) |
| `apostrophe-fix-surah003.mjs` | One-off 2026-06-28 D2 apostrophe update for Surah 3 drafts (files + DB) | `--commit` |
| `load-juz-amma-revisions.mjs` | Revised `data/final/` Juz Amma drafts → new current `ai_generated` version via RPC (`awaiting_review`); note-only updates; refuses anything the sheikh touched | `--write --reason` (via RPC) |
| `import-juz-amma.mjs` | Loads reviewed Juz Amma (78–114) as drafts awaiting review; first-time insert of both tables | `--write` |
| `dump-juz-amma-source.mjs` | Dumps DB Arabic for 78–114 to `data/juz-amma-source.json` | local file |
| `fetch-english-reference.mjs` / `fetch-french-reference.mjs` | quran.com API → `lib/reference/en-saheeh.json` / `fr-hamidullah.json` | repo files |
| `gen-clear-quran-intros.mjs` / `gen-clear-quran-sections.mjs` | Parse local `Clear Quran.pdf` → `lib/book/clear-quran-{intros,sections}.ts` | repo files |
| `seed-quran.mjs` | AlQuran Cloud API → `supabase/migrations/0005_quran_data.sql` | repo file |
| `push-quran-batches.mjs` | Splits 0005 into `supabase/migrations/chunks/` for MCP `apply_migration` | repo files |
| `seed-quran-push.mjs` | Pushes 0005 in batches over `SUPABASE_DB_URL` | DB |
| `seed-demo.mjs` + `seed-lib.mjs` | `npm run seed:demo`: seeds the **demo** project from `DEMO_SUPABASE_*` only; deletes before inserting | `--yes` (`--dry-run` available) |

Data: `data/translations/` (draft JSON), `data/consistency/` (edit batches), `data/audit-findings/`, `data/final/`,
`data/intro-ht.json`, `data/section-titles-ht.json`. `verify-types.md` — how to re-generate `types/database.ts`.
