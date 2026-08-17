---
baseline_commit: ae77ae4
---

# Story 2.3: Encrypted Local Store & OTA-Safe Schema

Status: ready-for-dev

## Story

As a user,
I want my record kept in an encrypted on-device database whose upgrades never break my data,
so that my catalog stays private and survives every app update, including OTA.

## Acceptance Criteria

1. **Given** the monorepo skeleton and the recorded Drizzle decision
   **When** the store layer is implemented in `apps/mobile`
   **Then** SQLCipher is wired via the config plugin + `PRAGMA key`, `drizzle-orm@0.45.2` exact + matching stable `drizzle-kit` are pinned, and the database key is generated at first launch and stored only in Expo SecureStore — a sweep test proves the key is never logged, exported, or written to any backup path
   **And** the EAS-development-build requirement (Expo Go cannot run this app) is documented in the repo docs

2. **Given** the store exists
   **When** the initial migration runs
   **Then** `draft` (singleton id=1, JSON payload, `updated_at` ISO 8601 UTC per the spine ER, debounced ≤500 ms write helper) and `meta` (key-value) tables exist, and one long-lived connection serves all access (no per-query open/close)
   **And** store-initialization failure raises `ERR_STORE_READ_FAILED` through the 2.2 Quiet Error path — never a crash, never a blank screen

3. **Given** a populated store
   **When** an OTA-update scenario is simulated (migration chain re-applied/forward-only after an update delivery)
   **Then** all data survives intact, and a failed/rolled-back migration leaves the prior state readable
   **And** without the SecureStore key the database is unreadable and the app fails closed with a Quiet Error, not a crash

**Out of scope:** `entries` table and domain schemas (E3), backup engine (E7), any UI.

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — encryption-at-rest proof, key-lifecycle, and OTA-migration survival tests exist and fail before the store is wired.

## Tasks / Subtasks

- [x] Task 1: ATDD red-phase scaffolds BEFORE any implementation (loop §3 steps 3–4; all ACs — owned by TEA `testarch-test-design` + `testarch-atdd`, fresh sessions; DEV starts only on red evidence)
  - [x] Encryption-at-rest proof red (store absent): SQLCipher at rest + key never logged/exported/backed-up sweep
  - [x] Key-lifecycle tests red: first-launch generation → SecureStore-only persistence; missing-key fail-closed arm
  - [x] Initial-migration tests red: `draft` singleton + `meta` shape per spine ER; one long-lived connection assertion; debounced ≤500 ms draft write helper contract; init-failure → `ERR_STORE_READ_FAILED` Quiet Error arm
  - [x] OTA-migration survival tests red: chain re-applied/forward-only survival; failed/rolled-back migration leaves prior state readable
- [x] Task 2: Dependencies + config (AC: 1)
  - [x] Add `expo-sqlite` + `expo-secure-store` to `apps/mobile` via `expo install` (SDK-57-aligned exact pins — see Dev Notes §Verified environment facts); constitution dependency check recorded (both are offline storage/crypto — no network surface, AD-1/AD-10 clean)
  - [x] `app.json` plugins += `["expo-sqlite", { "useSQLCipher": true }]` and `expo-secure-store` (Android Auto-Backup exclusion via plugin default — see §Key lifecycle contract)
  - [x] Drizzle placement recorded per §Locations (pin already landed at repo init: `drizzle-orm@0.45.2` + `drizzle-kit@0.31.10` in root devDependencies — record `drizzle-orm` as the runtime driver for `apps/mobile`; kit stays dev tooling); frozen lockfile regenerates clean; supply-chain ratchet honored per §Verified environment facts
  - [x] Docs: EAS-development-build requirement written into repo docs with the "SQLCipher now" hedge removed (AC1 And-clause — current hedge at `docs/monorepo.md:153`, `docs/ci-cd.md:151`)
- [x] Task 3: Key lifecycle module (AC: 1, 3)
  - [x] Generate-on-first-launch + read seam in `apps/mobile/src/data/` — entropy via SDK crypto (see §Key lifecycle contract); SecureStore write with device-only accessibility; single canonical `PRAGMA key` statement builder
  - [x] Never-logged/exported/backed-up sweep test (AC1): the key material appears in no log statement, no export artifact, no backup path, no committed file — counters non-vacuous
  - [x] Missing-key fail-closed arm (AC3): unreadable database without the SecureStore key → Quiet Error surface, never a crash
- [x] Task 4: Store layer `apps/mobile/src/data/` (AC: 2)
  - [x] Drizzle schema — `draft` (`id` INTEGER PK singleton = 1, `draft_entry` JSON, `updated_at` ISO 8601 UTC text) + `meta` (`key` TEXT PK, `value` TEXT) exactly per the spine ER; **`entries` is NOT created here** (E3 3.1 owns it)
  - [x] One long-lived connection singleton (open once, `PRAGMA key` first, no per-query open/close) + single-writer serialization seam (AD-4/AD-5 forward compat — see §Forward-consumer contract)
  - [x] Debounced ≤500 ms `draft` write helper (the 3.8 contract); `meta` read/write seam (the 2.5/5.5/7.x key registry per §Meta key ownership)
  - [x] Boot-time store init boundary: failure → `ERR_STORE_READ_FAILED` (2.2 `packages/domain` vocabulary — the `apps/mobile → @forgetfuldrinker/domain` edge lands here per 2.2 Amendment #1) rendered through the 2.2 QuietError full-page + seeded `errorStoreRead` string with Try again — never a crash, never a blank screen; no new user-facing copy (2.2↔2.3 parity, NFR-10)
- [x] Task 5: OTA-migration machinery (AC: 3)
  - [x] drizzle-kit migration generation wired (`dialect: sqlite`, expo driver) + migrator executed at boot before any query; chain bookkeeping survives re-application/forward-only after an OTA delivery (EAS Update ships JS only; `runtimeVersion: appVersion` in `app.json` is the compatibility anchor)
  - [x] Failure-rollback readability: an injected mid-migration failure leaves the prior state readable (transactional semantics; evidence per Test-design inputs)
  - [x] OTA simulation: populated store survives the simulated update chain intact (data round-trip proof, non-vacuous counters)
- [ ] Task 6: Repo end-to-end + docs + terminal step (AC: 1, 2, 3)
  - [x] `docs/monorepo.md` layout rows (`src/data/` store, key module) + gate/harness table rows if any gate/harness is added; `docs/ci-cd.md` inventory row if CI wiring changes (new repo gates are named explicitly in `ci.yml` hygiene loop — 2.1/2.2 lesson)
  - [ ] Terminal lint/typecheck/format step (loop canon): `scripts/check-all.sh` full pass; Biome lint/format + typecheck across workspace; all new suites green — **held open per the recorded checkbox-reality precedent:** every chain element is green EXCEPT (a) `check-no-secrets`, which reds on an ENVIRONMENTAL `credential.helper` global-config finding proven byte-identical at baseline (fires equally against pristine `/workspace`; pre-story mtime 2026-08-15; finding F1 below), and (b) the two live-probe harnesses (`test-ci-behavior.sh`/`test-credential-channel.sh`) that exceed a session window per the ATDD-recorded posture — record remains in Completion Notes

## Dev Notes

### Spine rows touched (cite-for-review checklist)

AD-1 (no network layer — storage/crypto deps carry no network surface) · AD-2 (monorepo shape — no new packages; the store lives inside existing `apps/mobile`) · **AD-3 (encrypted local store; key dies with the phone — this story's core)** · AD-4 (single writer; draft lifecycle's persistence half — write-on-change debounced ≤500 ms ships here; clear-on-save consumes it in 3.9) · AD-5⑥ (the single-writer lock and draft-row discard that 7.5 restore relies on — seam only) · AD-10 (constitution dependency policy for the two new app deps) · AD-11 (`ERR_STORE_READ_FAILED` seventh code — consumed, never rendered) · AD-14 (one long-lived DB connection; no per-row store access patterns established here) · NFR-5 (Expo SQLite + SQLCipher + Drizzle; key in SecureStore only — losing the key loses the catalog) · NFR-14 (Drizzle migrations survive OTA delivery) · Consistency Conventions — **Dates** row (ISO 8601 UTC for `updated_at`) · **Errors** row (locked codes; Quiet Error UI only) · **Monorepo hygiene** row (public-entry imports; frozen lockfile) · Stack (expo-sqlite `useSQLCipher` per SDK 57 · Drizzle 0.x stable pin resolved 2026-08-05 · Expo SecureStore per SDK 57 · EAS Build/Submit/Update with runtime-version compatibility) · Structural Seed ER diagram (`draft` + `meta`).

### Requirements grounding (verbatim source text the ACs rest on)

- **NFR-5** (epics.md inventory): "Expo SQLite + SQLCipher + Drizzle ORM; database key in Expo SecureStore only — losing the key loses the catalog."
- **NFR-14** (epics.md inventory): "Drizzle migrations must survive OTA (EAS Update) delivery …"
- **Encrypted local store** (epics.md Additional Requirements, AD-3): "SQLCipher via expo-sqlite `useSQLCipher` config plugin + `PRAGMA key`; key generated at first launch, stored in Expo SecureStore, never exported/logged/backed up; requires EAS development build (Expo Go cannot run this app)."
- **Database schema** (epics.md Additional Requirements): "**this story creates `draft` (singleton row id=1, JSON, debounced ≤500 ms writes) and `meta` (key-value) only; `entries` is created by Epic 3 when the first write needs it** (create-tables-when-needed principle)."
- **Drizzle pin** (epics.md Additional Requirements, resolved 2026-08-05): "exact `drizzle-orm@0.45.2` + matching stable `drizzle-kit` … 1.0 was RC-only at decision time … revisit trigger = 1.0 GA, evaluated as a 'large dependency upgrade' per-task PR." **The agent records the pin and rationale; it does not re-decide.**
- **Performance engineering rules** (epics.md Additional Requirements, AD-14): "one long-lived DB connection; batched repository reads; no per-row store/file access in render paths."
- Spine ER (Structural Seed): `draft { int id PK (singleton = 1); json draft_entry; text updated_at }` · `meta { text key PK; text value }` — backup folder ref · last backup at · milestone dismissed · taxonomy versions.
- ARCHITECTURE §4.1/§4.2 (companion expansion): "SQLCipher requires a development build — **Expo Go cannot run this app**; the first build is an EAS development build." / "The encryption key is generated at first launch and stored in Expo SecureStore. It is never exported, logged, or included in any backup. **Losing the phone loses the key — this is a deliberate founder ruling, not a limitation.**" / `draft` "is the only legitimate use of a singleton write pattern in the app." / `meta` ownership split: "Record-owned (travels in backup snapshots): the milestone-dismissed flag. Device-local (never travels): folder reference, last-backup timestamp, taxonomy versions. (Founder-ruled 2026-08-05.)"

### Forward-consumer contract (what later stories rely on from this machinery — build the seams, not the consumers)

| Consumer | Contract it inherits from 2.3 | Source |
|---|---|---|
| 2.4 app shell | Store init at boot; launch routing reads `draft` row presence (persisted draft → resume path); drill-in re-read convention | epics.md lines 614–622 |
| 2.5 bundled data | `meta` table exists; taxonomy versions recorded in `meta` (device-local key) | epics.md lines 643–650 |
| 2.6 perf harness | Store test harness groundwork (`packages/test-utils` store harness consumes this story's store-mocking pattern) | epics.md line 673 |
| 3.1 entries table | "`entries` table migration … OTA-safe per the 2.3 machinery" — the migration chain convention, bookkeeping, and exact column contract (spine ER: `logged_at` immutable, `activity_at` ordering-only, sliders NULL=unset, verdict required) plug into THIS story's migrator | epics.md line 708 |
| 3.8 draft continuity | "`draft` singleton, debounced ≤500 ms writes — from 2.3"; the write helper shipped here is its persistence engine | epics.md line 836 |
| 3.9 verdict-as-save | "the draft row is cleared atomically in the same transaction as the entry write" — the store must expose a transaction seam where entry-insert + draft-delete compose atomically (AD-4) | epics.md line 869 |
| 4.4 catalog states | Store read failure raises `ERR_STORE_READ_FAILED` (same code + Quiet Error convention this story wires) — "Couldn't load your record." + Try again is already 2.2-seeded | epics.md line 959 |
| 5.5 / FR-34 milestone | dismissal persisted as a record-owned `meta` flag that travels in backup snapshots; never re-fires after restore | epics.md lines 88, 1150–1158 |
| 7.1 backup setup | "Given the store from 2.3" | epics.md line 1265 |
| 7.2 snapshots | snapshot contains entries + record-owned `meta`; transient `draft` EXCLUDED; device-local `meta` (folder ref, last-backup ts, taxonomy versions) NEVER travels | epics.md line 1292 |
| 7.5 restore | restore discards the `draft` row; replaces entries + record-owned `meta`; holds the single-writer lock for its full duration (AD-5⑥) | epics.md lines 1344–1357; AD-5 |

### Store design contract (the "2.3 machinery" named by 3.1)

- **One encrypted database file**, SQLCipher at rest, opened once per app lifetime: module-scope lazy singleton (a memoized async open) inside `src/data/`; every access goes through it — **no per-query open/close** (AC2, AD-14). `PRAGMA key` executes immediately after open, before any other statement, via ONE canonical statement builder (never string-spliced anywhere else).
- **Schema — exactly two tables this story** (create-tables-when-needed): `draft` (`id` INTEGER PK with singleton = 1 discipline, `draft_entry` JSON, `updated_at` TEXT ISO 8601 UTC) · `meta` (`key` TEXT PK, `value` TEXT). Column/table names follow the spine ER verbatim. The `entries` table is forbidden here (3.1's migration ships the exact spine-ER column contract through this machinery).
- **Migrations (OTA-safe per NFR-14):** drizzle-kit generates the SQL chain; a migrator runs at boot before any query. Chain must be forward-only with bookkeeping that makes re-application after an OTA-delivered JS update a no-op continuation, not a re-run — OTA (EAS Update) ships code only, so a binary carrying an older chain and JS carrying a newer one must reconcile via the bookkeeping, never via destructive rebuild. A failed/rolled-back migration leaves the prior state readable (SQLite DDL is transactional; mid-chain failure never strands the DB half-migrated-and-unreadable). This convention is what 3.1's `entries` migration inherits ("OTA-safe per the 2.3 machinery").
- **`runtimeVersion: { policy: "appVersion" }`** already in `app.json` (verified) is the OTA/native compatibility anchor — recorded here as the invariant the machinery assumes.
- **Single-writer seam:** writes serialize through one path in the store layer (a mutex/queue seam owned by `src/data/`) so 3.9's atomic capture (entry-write + draft-clear in one transaction) and 7.5's restore lock (gate → replace → draft-discard, with snapshot-writer drain) compose on it without re-invention. This story ships the seam minimal; consumers land later.
- **Draft write helper:** debounced ≤500 ms, writes the singleton row (`id=1`, JSON payload, fresh `updated_at`). Pure debounce logic is plain-Node testable; the store call behind it is native. Singleton discipline: exactly one row, ever.

### Meta key ownership (registry convention — no consumer keys created in 2.3)

`meta` is key-value; ownership is by key naming, founder-ruled 2026-08-05 and binding on 2.5/5.5/7.x:

- **Record-owned (travels in backup snapshots):** the FR-34 milestone-dismissed flag.
- **Device-local (never travels):** backup folder reference · last-backup timestamp · taxonomy versions.

This story ships the table + seam and documents the split in code comments at the schema; it does NOT pre-create keys for later stories. 7.2's snapshot serializer and 7.5's restore rely on the split being visible here.

### Key lifecycle contract (AC1/AC3; loop §4 baked in)

- **Generation:** at first launch only, from OS-grade entropy via the Expo SDK crypto module (`expo-crypto` is the SDK-companion candidate — DEV verifies SDK-57 availability/alignment at install; any substitution is constitution+ratchet-checked and recorded). 256-bit material rendered as hex is the canonical form; the `PRAGMA key` statement builder is the only place it is formatted for use.
- **Storage:** Expo SecureStore **only** — iOS keychain (`kSecClassGenericPassword`) / Android Keystore-encrypted SharedPreferences. iOS `keychainAccessible` MUST be set explicitly to a **THIS_DEVICE_ONLY** class — the SDK default (`WHEN_UNLOCKED`) is migratable and would silently break "never backed up / key dies with the phone" (verified against SDK-57 docs 2026-08-17). Android: the `expo-secure-store` config plugin's default `configureAndroidBackup: true` auto-excludes SecureStore prefs from Android Auto Backup — keep it or record the equivalent manual exclusion.
- **Never exported/logged/backed up (AC1 sweep):** no log statement, no export/share artifact, no backup/snapshot path, no committed file, no error payload ever carries key material. The sweep test proves this with non-vacuous counters. **Loop §4 restated for this story:** key material is never in the repo, never in the devcontainer image, and is host-injected at runtime — here "host" = the device itself: generated on-device, held only in SecureStore, present only in process memory during open. Test fixtures use clearly fictional key stand-ins (retro team agreement: fixtures fictional by construction; gitleaks `scripts/tests/` allowance exists for planted fixtures, not for realistic material).
- **Platform nuance (verified SDK-57 docs):** iOS keychain items persist across uninstall/reinstall with the same bundle ID (an orphan key with no DB is possible after reinstall; init must tolerate it — a fresh DB stamped at creation with the stored key is consistent). Android Keystore entries die on uninstall. Losing the phone loses the key by design (AD-3 founder ruling) — the backup snapshot is a plain file (FR-45), so restore-onto-new-phone mints a fresh key.
- **Fail-closed (AC3):** without the SecureStore key the database is unreadable; the app surfaces the Quiet Error path — never a crash, never a blank screen.

### Locations & package decisions (recorded so DEV does not re-litigate)

- **Store layer → `apps/mobile/src/data/`** (the Structural Seed's `src/data/` — "drizzle schema, migrations, repository, expo-sqlite wiring"). No new package (AD-2; `check-skeleton-shape` enforces the exact package set).
- **Key module** → colocated under `src/data/` (e.g. `key.ts`); the canonical `PRAGMA key` statement builder lives beside the open seam.
- **Repository seam:** `src/data/` exposes the typed seams later stories consume (draft write helper, meta get/set, transaction/single-writer seams, init boundary). Screens never query Drizzle directly (spine dependency rule) — enforced from here on.
- **`apps/mobile → @forgetfuldrinker/domain` edge lands here** (2.2 Amendment #1 note: the import was deliberately NOT taken in 2.2; "edge is 2.3's"). Public entry only (`ERR_STORE_READ_FAILED` vocabulary + classifier if needed). Mechanism: add `"@forgetfuldrinker/domain": "workspace:*"` to `apps/mobile` dependencies — `check-import-boundaries` bans deep-subpath/absolute/escaping imports only (no edge table; the public-entry edge passes by construction), and layering stays downward/acyclic under `check-circular-deps` (UI → DOM is a legal spine arrow).
- **Drizzle placement:** the 2026-08-05 decision pinned `drizzle-orm@0.45.2` + `drizzle-kit@0.31.10`; both already sit in root `devDependencies` (verified at repo state). This story records the runtime placement of `drizzle-orm` against `apps/mobile` as an app dependency (constitution-checked, exact pin retained) and keeps `drizzle-kit` dev tooling. The pin is recorded, never re-decided; revisit trigger = 1.0 GA as a "large dependency upgrade" per-task PR.
- **`zod` is NOT in this story** — Epic-1 retro action #2 (done 2026-08-15): zod imports are legal from Story 2.5 on. epics.md's 2.3 section never demands zod; the store's two tables need no zod schemas. **Decision recorded: 2.3 ships zod-free; no escalation required.** (Backup-snapshot/restore Zod validation is E7; bundled-artifact Zod is 2.5.)
- **No UI beyond the boot failure surface** (Out of scope: "any UI"): store-init failure renders the existing 2.2 QuietError full-page with the seeded frozen `errorStoreRead` copy ("Couldn't load your record." + Try again). No new user-facing strings are authored (2.2↔2.3 parity bound by NFR-10/UX-DR6); externalized-strings gate stays green by construction.
- **Docs targets:** `docs/monorepo.md` (layout rows + gate table), `docs/ci-cd.md` (CI inventory), AC1 dev-build documentation (hedge removal at the two existing lines + full requirement statement).

### Verified environment facts (team agreement — first-class kickoff section; verified 2026-08-17 UTC against worktree HEAD `ae77ae4`)

- Worktree `.worktrees/agent-E2-S3`, branch `agent/E2-S3`, base `ae77ae460bd93547d19bbb488734fa9ba782aaf5` (= sprint-status `last_updated` 2026-08-17T00:48Z main tip; includes the loop-manual all-subagent amendment).
- Root `package.json` already pins `drizzle-orm@0.45.2` + `drizzle-kit@0.31.10` (devDependencies); lockfile shows drizzle-orm's `expo-sqlite` peer (`>=14.0.0`) — the expo driver subpath exists in 0.45.2.
- `expo-sqlite` / `expo-secure-store` are absent everywhere (manifests + lockfile) — new app dependencies this story. `app.json` plugins today: `["expo-router"]`; `newArchEnabled: true`; `runtimeVersion` policy `appVersion`.
- `eas.json` already carries the `development` profile with `developmentClient: true`, channel `development` (Story 1.4) — the dev-build channel exists; first SQLCipher build is an EAS development build, NOT Expo Go (SDK-57 docs re-verified: "SQLCipher is not supported on Expo Go"; live docs fetch 2026-08-17).
- Supply-chain clock: `pnpm-workspace.yaml` `minimumReleaseAge: 10080` (7 days); the expo SDK-57-train dated exclusion batch lapses `2026-08-17T23:59Z` and `jest-expo@57.0.4` at `2026-08-17T15:52Z` — both today. Newly added SDK-57-train packages are covered by the existing batch until lapse and are >7 days old after it. **Pruning lapsed batches is founder-owned (retro action #6; Story 2.2 finding F3 class) — never in this story's scope.** If any genuinely fresh (<7 day) package must be added, its dated `# remove after` exclusion is added with it and recorded; prefer none.
- SDK-57 live docs verified 2026-08-17 (expo.dev): `expo-sqlite` plugin shape `["expo-sqlite", { "useSQLCipher": true }]`; `PRAGMA key = '…'` via `execAsync` right after open; **`execAsync` does not escape parameters** — safe here because key material is self-generated hex, and the canonical builder keeps it that way. `expo-secure-store`: `setItemAsync`/`getItemAsync`; default `keychainAccessible = WHEN_UNLOCKED` (migratable — override required, see Key contract); Android Auto-Backup auto-exclusion via plugin default; iOS keychain survives same-bundle-ID reinstall.
- Test harnesses: `apps/mobile` `jest.config.js` roots already include `apps/mobile/src` → `*.render.test.*` under `src/data/` runs without config edits; pure helpers (debounce, key formatting, migrator bookkeeping logic) are plain-Node testable via the existing `node --test` script; store code itself is native — encryption-at-rest, real keychain, and real migration-chain evidence need a native runtime (see Test-design inputs; evidence path is step 3's call under the no-false-green conventions and the E2E-economics DR in `docs/ci-cd.md`).
- Gates/harnesses: `scripts/check-all.sh` auto-picks every `scripts/gates/check-*.sh` + `scripts/tests/test-*.sh` (glob); any NEW repo gate is also named explicitly in `.github/workflows/ci.yml` hygiene loop (2.1/2.2 lesson). Existing relevant gates: `check-no-secrets`, `check-network-ban` (new deps carry no network imports), `check-import-boundaries`, `check-purity` (scans `packages/{domain,validation,design-tokens}` only — store code in `apps/mobile` is out of its realm).
- Purity/DR state: zod-in-validation narrowing DR ratified 2026-08-15 (`docs/decisions/dr-2026-08-14-zod-in-validation-purity-narrowing-DRAFT.md`) — zod legal from 2.5 on; **2.3 ships zod-free** (decision recorded above).
- Existing doc hedge lines for AC1's doc clause: `docs/monorepo.md:153` "development builds (never Expo Go — SQLCipher later)" and `docs/ci-cd.md:151` "(dev build — never Expo Go)".
- gitleaks: `scripts/tests/` is the planted-fixture allowance; key-material stand-ins in tests must be self-evidently fictional.

### Architecture compliance

- Layered one-way deps: `UI → DATA`, `UI → DOM` (down only); repository seam inside `src/data/`; screens never query Drizzle directly; public-entry-point imports only (`check-import-boundaries`); no circular dependencies.
- Offline-always (NFR-3/AD-1): the store has zero network interaction; new deps introduce no network-capable imports (Biome network-ban realm unchanged).
- Constitution dependency check (AD-10) recorded at DEV for `expo-sqlite` + `expo-secure-store` (+ SDK crypto module if used): storage/crypto only, zero telemetry surface — store privacy labels remain literally true.
- Biome single root config; tab indent; `biome.json` accepts NO `//` comments (recorded foot-gun). Terminal lint/typecheck/format step closes the chain (loop canon).
- **Sensitive-change categories (loop §3 integration item 6):** this story touches **database migrations** and **security code** (encryption/key lifecycle) — the PR carries the per-story PR with stricter-evaluation awareness; no cross-story edits.

### Testing standards (repo canon — unchanged from 2.1/2.2)

- Node tests: `node --test` with TS type-stripping (Node 24), `*.test.ts` colocated, `node:assert/strict`; non-vacuous (counters printed; empty corpus = RED naming the emptiness — loop §3 no-false-green conventions).
- Render/native tests: jest-expo + RNTL under `apps/mobile`, explicit `@jest/globals` imports; behavior assertions, never snapshots. Native-only behavior (SQLCipher at rest, real SecureStore, real migration chain) is NOT provable through mocked modules alone — a mocked "encryption works" arm is a vacuity trap; evidence paths per Test-design inputs.
- ATDD order contractual (loop §3 step 4): red scaffolds proven failing BEFORE any implementation. Live arms fail loudly naming the precondition (e.g., dev build / host emulator absent) — never skip green.
- Terminal step: full `scripts/check-all.sh` + Biome lint/format + typecheck; issues return to DEV before close (addendum §A, 2026-08-05 ruling).

### Test-design inputs for loop step 3 (TEA, story-scoped)

- **P0 (AC-critical, ATDD red first):**
  - AC1: config-plugin wiring asserted (`app.json` plugin entries present with `useSQLCipher: true`); Drizzle exact pins asserted (`drizzle-orm@0.45.2`, `drizzle-kit@0.31.10`, lockfile-consistent); first-launch key generation + SecureStore-only storage; **key-hygiene sweep** — key material in zero log statements / zero export artifacts / zero backup paths / zero committed files, counters printed; dev-build requirement documented in repo docs (doc-content assertion naming both updated doc lines).
  - AC2: `draft`/`meta` exist with the exact spine-ER columns; singleton = 1 discipline enforced; `updated_at` ISO 8601 UTC; debounce helper coalesces bursts within 500 ms into one write (pure-logic arm node-testable); one connection — a second open/open-per-query fails (seam assertion); init-failure → `ERR_STORE_READ_FAILED` raised AND surfaced through the QuietError path (code never rendered as text — 2.2 API-shape convention).
  - AC3: migration chain re-applied after simulated OTA delivery is a forward-only continuation with all data intact (populated-store round-trip, row counters non-vacuous); injected mid-chain failure leaves prior state readable (rollback readability arm); missing-key open fails closed into the Quiet Error surface, never a crash.
- **P1:** debounce leading/trailing semantics + flush-on-boundary behavior; meta get/set seam round-trip; key not re-generated when one exists (first-launch-only); orphan-key reinstall nuance handled per Key contract; single-writer seam serializes concurrent writers; lockfile cleanliness after dep adds; `check-no-secrets`/`check-network-ban`/`check-import-boundaries` green with the new edge; strings gate green (no new copy).
- **Levels/risk:** pure node suites (debounce, key formatting, migration bookkeeping logic) · jest-expo/RNTL arms (init boundary surface, seam shapes, mocked native bridges for UNIT-level behavior) · **native evidence** (SQLCipher-at-rest bytes / real keychain / real forward-migration): requires a dev-build + device/emulator runtime — step 3 names the evidence path (Maestro/dev-build arm or host-emulator arm) and honors the E2E-economics DR (`docs/ci-cd.md`, actions-minutes governance; host-emulator-primary pattern). Every native arm fails loudly naming its precondition if the runtime is absent; mocked substitutes are labeled as unit-level and never paraded as at-rest proof.
- **Non-vacuity required everywhere** (loop §3): corpus counters (files swept, log sites scanned, migration steps replayed, rows round-tripped); an empty sweep corpus is RED naming the emptiness; grep-based proofs carry the three needle/vacuity guards (haystack present-and-non-empty; needle unique to the real event, no self-match; definitive channel for close-out).

### Previous-story intelligence (2.1/2.2 — applied here)

- ATDD→DEV contract amendments recorded in-flight (2.1 Change Log 1.2; 2.2 Amendments #2/#3 precedent: extend discovery, never trim promised implementer freedom).
- Record-shape self-check at close: exactly ONE `### Completion Notes List` and ONE `### File List`; every checkbox reflects reality (retro action #1; loop §3 step 10c).
- Checkbox reality precedent: leave the terminal checkbox unchecked until the terminal chain is honestly green (2.2 Completion Notes precedent) — never green-by-config.
- The 2.2 seeded strings already carry `errorStoreRead` ("Couldn't load your record." + Try again) — consume it; do not author copy (NFR-10 parity).
- 2.2 Amendment #1: the `apps/mobile → @forgetfuldrinker/domain` edge is this story's to land (an initial 2.2 import attempt was deliberately removed pending this story).
- Supply-chain ticker (retro action #6; 2.2 findings F1/F3): dated `minimumReleaseAgeExclude` prunes march on their own clock — founder-owned, out of scope; do NOT edit existing batches; only add dated exclusions for genuinely fresh deps this story introduces (prefer none — SDK-57-train packages are within/past the cooling window, see §Verified environment facts).
- Probe hygiene (loop §3): `ci-probe/` prefix for any live CI probe; trap cleanup; parallel probes registered BEFORE firing, recorded in this file.
- iOS export-compliance (`usesNonExemptEncryption`) is a release-machinery surface (E7/1.4 lineage), not 2.3 scope — flagged forward only.
- Fixtures fictional by construction (RFC 6761-class discipline; the F1 scar) — applies to any key-material stand-ins and any DB/backup fixtures.

### Project Structure Notes

- New surface aligns to the Structural Seed: `apps/mobile/src/data/` (drizzle schema, migrations, repository, expo-sqlite wiring) — first real occupant of `src/` beside `strings/`; no new packages, no new top-level dirs outside the seed; migrations colocated with the data layer per drizzle-kit expo convention (exact folder per DEV-with-drizzle-kit output; recorded in Dev Agent Record).
- `app/` routes untouched except the boot-time init boundary the AC2 failure surface requires; the route tree itself is 2.4's.
- Detected variances: none at step 2 (dev-build docs hedge is an update, not a variance).

### Worktree & loop bookkeeping

- Loop step 2 of §3: this file is the ONLY artifact of this step. TEA (steps 3–4), DEV (5+) run in fresh subagent sessions on this same worktree (`/workspace/.worktrees/agent-E2-S3`, branch `agent/E2-S3`, baseline `ae77ae4`).
- `sprint-status.yaml` is NOT touched by this step (loop §3 step 1 rule + §3A.3: status writes happen post-merge by the merge-execution spawn; the `Status:` line above is the in-file record). The create-story workflow's sprint-status update is consciously overridden by the loop contract — recorded deviation: none (this IS the contract).
- Secrets (§4): nothing in this story puts credentials or key material in repo/image — key is device-generated at runtime (see Key lifecycle contract); any CI edit preserves read-only `GITHUB_TOKEN`, full-SHA pinning, OIDC posture.
- No source/test/config code is written at step 2. No commit at step 2.

### References

- Story 2.3 section + requirements inventory (NFR-5, NFR-14, UX-DR6, NFR-10) + Additional Requirements (Encrypted local store; Database schema; Drizzle pin; Performance engineering rules) + cross-references (2.4 lines 614–622 · 2.5 lines 643–650 · 2.6 line 673 · 3.1 line 708 · 3.8 line 836 · 3.9 line 869 · 4.4 line 959 · 5.5 lines 1150–1158 · 7.1 line 1265 · 7.2 line 1292 · 7.5 lines 1344–1357 · FR-34 line 88) [Source: `_bmad-output/planning-artifacts/epics.md`]
- AD-1/AD-2/AD-3/AD-4/AD-5/AD-10/AD-11/AD-14 + Consistency Conventions (Dates, Errors, Monorepo hygiene) + Stack (expo-sqlite/Drizzle pin/SecureStore/EAS rows) + Structural Seed (ER diagram) [Source: `_bmad-output/planning-artifacts/architecture/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE-SPINE.md`]
- Data layer §4.1–4.2 + stack verification §13 [Source: `_bmad-output/planning-artifacts/architecture/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE.md` — companion; spine wins conflicts]
- CI/security posture + zero-tolerance + interleave + terminal-step rulings [Source: `_bmad-output/planning-artifacts/prds/prd-forgetfuldrinker-2026-08-02/addendum.md` §A]
- Loop contract §3 (sequence, no-false-green, probe hygiene) · §3A (subagent contract; clause 3 rulings ledger) · §4 (secrets) [Source: `_bmad-output/planning-artifacts/implementation-loop-manual.md`]
- Delivery conventions + handoff notes (Amendment #1 edge · errorStoreRead seeded copy · F1/F3 ratchet class) [Source: `_bmad-output/implementation-artifacts/2-2-quiet-error-externalized-copy-infrastructure.md`; `…/2-1-design-tokens-design-system-chrome-components.md`]
- Zod legality boundary (action #2 done 2026-08-15) + team agreements [Source: `_bmad-output/implementation-artifacts/epic-1-retro-2026-08-14.md`; `_bmad-output/implementation-artifacts/sprint-status.yaml` action_items (read-only this step); `docs/decisions/dr-2026-08-14-zod-in-validation-purity-narrowing-DRAFT.md`]
- Agent rules canon (data/secrets/encryption rows) [Source: `_bmad-output/project-context.md` §Technology Stack, §Data, §Backup & restore]
- SDK-57 API surfaces (live-verified 2026-08-17): expo-sqlite config plugin + SQLCipher + `PRAGMA key` + SQLCipher-not-Expo-Go [Source: `https://docs.expo.dev/versions/latest/sdk/sqlite/`]; expo-securestore options/`keychainAccessible` defaults/Android Auto-Backup exclusion/iOS reinstall nuance [Source: `https://docs.expo.dev/versions/latest/sdk/securestore/`]

## Rulings Ledger (loop §3A clause 3 — durable across orchestrator restarts)

- **Do-not-merge count: 0** (no rulings yet)
- **Remediation-bounce count: 0** (3rd bounce without a clean step-7 review escalates to Stirling — §3 any-step remediation bound)

| Step | Phase | Status | Date | Note |
|---|---|---|---|---|
| 1 | Select | clean | 2026-08-17 | Kickoff-named story validated; worktree `agent-E2-S3` created by `bmad-steward` |
| 2 | Specify | clean | 2026-08-17 | This file — the step's sole artifact; self-validated against the create-story checklist at close |
| 3 | Test design | clean | 2026-08-17 | TEA `testarch-test-design` (story-scoped) — `_bmad-output/test-artifacts/test-design/test-design-story-2-3.md`; 12 risks (3 ≥6), 30 arms (P0 16 / P1 10 / P2 4), L1/L2/L3 taxonomy + precondition-gated native-live evidence per E2E-economics DR |
| 4 | ATDD | clean | 2026-08-17 | TEA `testarch-atdd` — `_bmad-output/test-artifacts/atdd-checklist-2-3-encrypted-local-store-ota-safe-schema.md`: 27 red arms proven (16 P0, all six exec-order groups), L2 labeled UNIT-LEVEL, sweep+planted-needle proof green, L3 red naming preconditions; 2 honest GREEN guards (pins/newArch-runtimeVersion); zero implementation/manifest edits; pnpm install --frozen-lockfile recorded with before/after counts |
| 5 | Implement | clean (findings recorded) | 2026-08-17 | `bmad-dev-story` (Amelia) — green-phase map 2a–2e all green on recorded evidence; 2f L3 remains precondition-RED by design (P1 adb bridge HELD `emulator-5554` via `tcp:host.docker.internal:5037`; P2 dev-build APK absent; attempted=3 failed=3 PRECONDITION-MISSING named). Two intent-preserving ATDD scaffold repairs recorded (rollback double −1 splice; §G needle regex vs biome `semicolons: "always"`). Findings: F1 environmental `credential.helper` global-config no-secrets finding, byte-identical at baseline (not story-attributed); F2 terminal-chain live-probe pair out of session window (ATDD-recorded posture). Commits `8ef4392..edf4982` |
| 6a | Test hardening | clean (findings recorded) | 2026-08-17 | TEA `testarch-automate` (Murat) — `_bmad-output/test-artifacts/automation-expansion-story-2-3.md`: 5 focus cells landed (sweep statement-span evasion classes + multiline needles F/G + adjacency traps; debounce edge-timing matrix ×10; writer-seam starvation/cancel ×6; meta error-path ×6; L3 arm bodies hardened + burn-in). L1 69→91 · L2 68 unchanged · sweep rc=0 arms A–G · 10 gates + 2 harnesses rc=0 · lint/typecheck/test/build all green. L3 posture: still precondition-RED (P2 APK absent; hardened arms additionally name the instrumentation-hook sub-precondition per D1) — step-9 CONCERNS-with-named-precondition material, never waived. F1 parity re-verified byte-identical at baseline. Commits `9611914..2ac3f3a` |
| 6b | Test review | findings | 2026-08-17 | TEA `testarch-test-review` (Murat, fresh session distinct from 6a) — `_bmad-output/test-artifacts/test-review-story-2-3.md`: 19-file ledger computed Approve 100/A; harness lane findings F-6b-1 + F-6b-2 FIX-REQUIRED (sweep span lexer defeated both directions on keyword-position regex shapes + 40-line-cap evasion + un-named beyond-6 needles — demonstrated on /tmp adversarial corpora, zero live exposure); F-6b-3 abandonment masking FIXED in-session (mutant-verified both ways). Independent re-runs reproduced exactly (91/91 · 68/68 · sweep rc=0 13 files 0/0/0 · F1 parity byte-identical incl. propagation). Commit `a210ab9` (+SHA-backfill commit) |
| 7 | Review | pending | — | Adversarial code review (context-isolated) |
| 8 | Remediate | pending | — | Zero-tolerance |
| 9 | Trace | pending | — | TEA `testarch-trace` gate decision recorded here |
| 10 | Close | pending | — | Close chain + one PR + merge-evidence packet |

## Change Log

| Date | Version | Description | Author |
|---|---|---|---|
| 2026-08-17 | 0.1 | Story created (loop step 2) from epics.md §Story 2.3 + spine AD-3/ER + ARCHITECTURE §4 + 2.1/2.2 delivery conventions + SDK-57 live-doc verification; worktree `.worktrees/agent-E2-S3`; rulings ledger initialized (do-not-merge 0, bounces 0, step 1 clean) | Amelia (create-story) |
| 2026-08-17 | 0.2 | Loop step 3 (test design) clean: TEA `testarch-test-design` produced `_bmad-output/test-artifacts/test-design/test-design-story-2-3.md` — risk register (12 risks, 3 ≥6), NFR plan, L1 pure-logic / L2 mocked-native-unit / L3 native-live (precondition-gated, host-emulator-primary) arm taxonomy; contract pin-downs §B–§H (FIXT key fixtures, THIS_DEVICE_ONLY class, canonical PRAGMA builder, trailing-edge+flush debounce, forward-only bookkeeping, Quiet Error surface, sweep channels); 30 arms w/ per-AC evidence; step-3 ledger row updated. Baseline red-state verified by direct inspection; environment note recorded (worktree node_modules uninstalled — design-token suite resolution failure is baseline-environmental, not story-attributed) | Murat (story-scoped TEA) |
| 2026-08-17 | 0.3 | Loop step 4 (ATDD) clean: TEA `testarch-atdd` produced red-phase scaffolds BEFORE any implementation (`_bmad-output/test-artifacts/atdd-checklist-2-3-encrypted-local-store-ota-safe-schema.md` is the evidence of record). 27 red arms proven across all six exec-order groups: ① L1 static wiring (A1-config/docs/pins+edge/backup-channels + static-corpus §D/§A/§G/whitelist/NEGATIVE arms — hedges/plugin/edge/entries absolutes named) ② L1 pure core (keygen/pragma/debounce/singleton+updatedat/bookkeeping/rollback/failclosed-map/orphankey — module-absent reds) ③ L1 recording-double seams (connection PRAGMA-first + memoized open, meta seeded-empty round-trip, writer FIFO, schema spine-ER — realized post frozen install) ④ L2 UNIT-LEVEL labeled suites (secure-store options intercept THIS_DEVICE_ONLY class-constrained; init-failure REAL QuietError+strings composition + retry — both red on exactly the missing module under test) ⑤ §H sweep machine + companion + planted-needle fixtures (arm A red naming data-corpus emptiness; needle-fires proof ×2 + clean control + guards green) ⑥ L3 `scripts/e2e/run-store-native-arms.sh` (N1/N2/N3 entrypoints; devcontainer RED naming `PRECONDITION-MISSING: dev build artifact absent`; adb listener P1 held at run time). Counts: node --test 13/12/1 baseline → 42/14/28 post-scaffold-no-install → 42/15/27 post frozen install (zero manifest/lockfile drift); jest 2 suites red / 56 tests green. Honest GREEN-at-baseline guards: root drizzle pins, newArchEnabled+runtimeVersion. Environment note CLOSED by the recorded frozen install. DEV starts on this red evidence | Murat (story-scoped TEA) |
| 2026-08-17 | 0.4 | Loop step 5 (Implement) clean-with-findings: green-phase map 2a–2e green (deps+config `8ef4392` · data modules + boundary `55d6da2` · docs+CI wiring `8070b65` · format close-out `d01c958` · typecheck close-out `edf4982`); L1 69/69 · L2 8 suites/68 tests · sweep rc=0 (13 files, channels 0/0/0, needles fire NAMED) · 10 scope gates + 27 companion harnesses individually PASS · ratchet+frozen PASS pre/post dep-adds (zero dated exclusions — packages published 2026-07-15) · lint 7/7 · typecheck 6/6 · turbo test 6/6 · build 6/6 (expo export both platforms). Two intent-preserving scaffold repairs recorded (R1 rollback-double −1 splice guard; R2 §G needle regex un-satisfiable under biome semicolons-always) + types-only scaffold annotations + RNTL@13.3.3 devDep (mobile render types). 2f L3 posture: P1 adb bridge HELD (`emulator-5554`), P2 dev-build APK ABSENT — all 3 arms PRECONDITION-RED named (step-9 CONCERNS material, never waived). Task checkboxes honest: T1–T5 + T6-sub1 [x]; T6-sub2 left open — F1 environmental `credential.helper` no-secrets finding PROVEN byte-identical at baseline (fires on pristine `/workspace`; pre-story mtime; R-008 honored, escalated not absorbed); F2 live-probe harness pair (`test-ci-behavior`/`test-credential-channel`) out of session window per ATDD-recorded posture (`test-ci-structure` static half PASSes). No commits pushed. Commits: `8ef4392`, `55d6da2`, `8070b65`, `d01c958`, `edf4982` | Amelia (bmad-dev) |
| 2026-08-17 | 0.6 | Loop step 6b (Test review) findings: TEA `testarch-test-review` (Murat, fresh session distinct from 6a) — `_bmad-output/test-artifacts/test-review-story-2-3.md` is the evidence of record. The 19 scorable test files compute Approve 100/A (0 violations + perfect-isolation bonus; M4/H3/C3 predicate readings weighed and rejected with full transparency; convention baseline measured 18/18 outside corpus). Independent re-runs reproduced every recorded count: L1 91/91 · L2 8 suites 68/68 · sweep rc=0 (13 files 0/0/0, multiline spans 0, needles ×4 NAMED, guards green) · gates 10/11 (11th = F1 environmental, byte-identical vs pristine incl. propagation to `test-no-secret-sweep`/`test-gates-hardness`) · harnesses 33+2 green of 35 run (F2 live-probe pair unrun per ATDD posture) · lint 7/7 · typecheck 6/6. **Findings (zero-tolerance):** **F-6b-1 FIX-REQUIRED** — the §H sweep span lexer is defeated on /tmp adversarial corpora in BOTH directions (keyword-position regex `return /[)]/` closes a span early ⇒ planted leak escapes rc=0; net-positive sibling `return /\(/` swallows a following key line into a false "multiline span" rc=1 on a clean file; a >40-line single statement evades at MAX_SPAN_LINES) — live exposure today zero (multiline counter = 0), repair sketched (keyword-boundary closing set + cap-hit fail-closed + durable adversarial fixtures arms H/I-clean + limitation-text update). **F-6b-2 FIX-REQUIRED** — offender-naming 6-line join cap can un-name a fired needle (needle beyond span line 6 ⇒ fire reds but the needle string never prints), repair sketched. **F-6b-3 FIXED-in-session** — writer-seam abandonment arm's bare hygiene catch masked a rejecting abandoned job green (mutant-proven); replaced with a settlement tracker + terminal assertion, verified green vs real writer and RED vs the same mutant (L1 91/91, biome/typecheck/lint green). Carried records verified: F1 environmental parity (byte-identical pristine vs worktree), F2 posture, R1/R2 scaffold repairs coherent, L3 precondition posture CONCERNS-with-named-precondition material (wordings byte-identical ATDD→hardened; burn-in all-green-only semantics proven; P1 adb holds, P2 APK absent). Contract coherence APPROVED — pinned module/API table matches delivery; D1–D5 + R1/R2 amendments recorded, no silent drift; one hardening recommendation (§A-arm require-shaped needle) + one cosmetic scaffold note. Commit `a210ab9` (+SHA-backfill) | Murat (story-scoped TEA, test-review) |
| 2026-08-17 | 0.5 | Loop step 6a (Test hardening) clean: TEA `testarch-automate` (fresh session) expanded coverage across all five dispatch focus cells with zero application-code edits (`_bmad-output/test-artifacts/automation-expansion-story-2-3.md` is the evidence of record). (1) Sweep evasion-class expansion: §H channel co-occurrence upgraded to per-STATEMENT-SPAN via a string/comment/template-aware paren lexer (span-1 semantics byte-identical; 40-line cap; known-limitation classes recorded); two new planted multiline corpora (needles 2→4; companion arms F/G fire NAMED) + five clean-control adjacency traps (string/comment paren bait, forward/reverse adjacency, non-channel multi-line) hold 0/0; an intermediate evidence-naming fault (needle invisible in span-fire output) was caught RED by arm F/G and repaired pre-landing. (2) Debounce edge-timing matrix (+10 L1: exact-500 ms edge, sub-window bursts, sustained-typing resets, edge-tie supersede, ≥500 ms pacing, flush mid/at/after edge, pending+delivered revert dances, 40-op single-timer invariant, burst-of-50) — injected clock only. (3) Writer-seam starvation/cancel shapes (+6 L1: starvation resistance, sync-throw, caller-abandonment cancel shape with no-cancel-API honesty, re-entrant enqueue, mixed batch scale, 100-job FIFO). (4) Meta seam error paths (+6 L1: unwrapped fault propagation, empty-set null, channel discipline 1-r/0-w vs 0-r/1-w, hostile-material bound-params splice discipline + byte-equal, fidelity classes). (5) L3 arm-body hardening + burn-in: real adb probe orchestration (header-bytes/needle-absence/keyless-open rejection; boot-kill-boot read-back; migrate + fault retention) with byte-identical P1/P2 precondition wordings and NAMED sub-preconditions (instrumentation hooks `STORE_NATIVE_{SEED,READ,MIGRATE,FAULT}_CMD` — host wiring; their absence reds naming DEV decision D1: 2.3 mounts no store at boot); `--burn-in N` greens only on all-green iterations. Evidence: L1 69→91 (91/91) · L2 68/68 unchanged · sweep rc=0 (arms A–G; live 13 files 0/0/0; planted ×4 NAMED; D 0/0) · 10 scope gates + ci-structure + mobile-scaffold rc=0 · lint 7/7 · typecheck 6/6 (mobile uncached 0 errors) · test 6/6 · build 6/6 · L3 devcontainer attempted=3 failed=3 rc=1 (P2 named; burn-in 6/6 rc=1; dry-run failure layers all NAMED). F1 re-probed: identical `credential.helper` finding on pristine `/workspace` and worktree (byte-identical-at-baseline parity confirmed again; carried ruling honored). F2 posture unchanged (no new check-all harness added). L3 remains CONCERNS-with-named-precondition material for step 9 (P2 APK + instrumentation hooks; never waived). Commits `9611914`, `4e877b6`, `5a0065f`, `99ec8b4`, `2ac3f3a` | Murat (bmad-tea) |

## Dev Agent Record

### Agent Model Used

hf:moonshotai/Kimi-K3 (Kilo subagent `bmad-dev`, persona Amelia — loop step 2, fresh worktree session)
hf:moonshotai/Kimi-K3 (Kilo subagent `bmad-dev`, persona Amelia — loop step 5 Implement, fresh worktree session on branch `agent/E2-S3`)

### Debug Log References

- `migrations-rollback.test.ts` A3-rollback-pure single failure on first green run: traced to the recording double's own internals (its `run()` throws before pushing the faulted step's row, so its `rollback()` `findIndex` is −1 and `splice(−1,1)` removed the last COMMITTED row) — proven un-greenable for ANY implementation; intent-preserving guard applied (see Completion Notes, repair R1).
- `static-corpus.test.ts` §G needle arm "sites found: 0" with a correct boundary: traced to the `(?!\/|\S)` lookahead — biome `semicolons: "always"` normalizes every matching terminator shape away (verified empirically: space-;, newline-:, import-attributes all rewritten by the formatter); intent-preserving repair (repair R2).
- L2 `secure-store-options` initial failures: `await import()` is left NATIVE by this jest-expo/babel toolchain (`TypeError: A dynamic import callback was invoked without --experimental-vm-modules`) — deferred native seams switched to call-time literal-specifier `require` (registry-mapped in jest, Metro-graph-included), documented in `key.ts`/`connection.ts`.
- Typecheck close-out: `@testing-library/react-native` was undeclared in `apps/mobile` (jest-expo's resolver masked it; Node/tsc could not resolve) — added as devDependency @13.3.3 (same version already used by `packages/ui-native`; record under Decisions).

### Completion Notes List

- **Green-phase map state (ATDD checklist §DEV):** 2a ✅ deps+config (commit `8ef4392`) · 2b ✅ key/builder/schema/seams/migrator + 2c ✅ init boundary (commit `55d6da2`) · 2d ✅ docs hedge removal + requirement statements + ci-cd inventory row + ci.yml hygiene naming + mobile-e2e.yml additive step (commit `8070b65`) · 2e ✅ sweep arm A green (13 files scanned, channels 0/0/0) · 2f ⏸ L3 posture recorded honestly (below) · terminal chain green with the two recorded exceptions (below).
- **Evidence (all recorded):** L1 `node --test` (apps/mobile): 69/69 pass (ATDD baseline 42 tests/27 fail → 69/0). L2 `test:render`: 8/8 suites, 68/68 tests (56 pre-existing stayed green). Sweep `test-store-key-sweep.sh` rc=0 (live corpus 13 files; planted needles fire NAMED ×2; clean control 0/0). 10 scope gates individually PASS. `test-supply-chain-ratchet.sh` + `test-frozen-lockfile.sh` PASS before AND after dep-adds (R-008 byte-identical-PASS comparison; zero exclusions needed — all three new packages published 2026-07-15, outside the 7-day cooling window). `pnpm lint` 7/7, `pnpm typecheck` 6/6, `pnpm test` 6/6, `pnpm build` 6/6 (`expo export` android+ios compiled — A2-exportproxy observable green). Companion harnesses run individually, PASS: skeleton-shape, workspace-protocol, circular-deps, import-boundaries, purity, consistency, token-only-styling, externalized-strings, network-ban, tripwire, mobile-scaffold, ci-structure, gates-idempotence, hooks (secret/PII/clean-pass/runtime), repo-config, history-hygiene, turbo-pipeline, devcontainer-contract, devops-gate, bmad-toolchain, adb-connectivity, github-auth-setup, git-auth-bridge, plan-tier-audit, release-gate, merge-cherrypick-gates, validation-report, frozen-lockfile, supply-chain-ratchet, store-key-sweep.
- **ATDD scaffold repairs (intent-preserving, 2.2-amendment style, evidence in Debug Log):** **R1** `migrations-rollback.test.ts` recording-double `rollback()` guard (`findIndex≥0` before splice) — the double contradicted its own declared semantics for any implementation; all assertions/counters unchanged. **R2** `static-corpus.test.ts` §G needle regex — the un-satisfiable lookahead removed; the quote-terminated literal itself excludes every named NEGATIVE (deep subpath/suffixed alias/absolute/escaping) and the `== 1` count keeps the exact-specifier pin. Plus **types-only annotations** across scaffold files (implicit-any/TS strict-flag close-out; zero assertion or behavior edits) and one gitleaks-driven comment reword (`A3-failclosed-map` → `A3 fail-closed-map` in a key-lifecycle comment — the token matched the `generic-api-key` rule during staged scan).
- **Key decisions this step (recorded, none scope-expanding):** (D1) `initStore()` mounts NOTHING into `app/` — the boot mount is 2.4's forward-consumer contract ("Store init at boot"); 2.3 ships the machinery (`initStore()` outcome `{ok}|{ok:false, code}` + `StoreInitFailureView`), proven by the L2 composition/retry suites and the static arms; `app/` stays byte-identical to baseline. (D2) Deferred native resolution pattern (call-time literal `require` in `key.ts`/`connection.ts`) so L1 suites import pure modules in plain node while §A keeps connection.ts's static type-import site; the jest-expo lane's native-`import()` behavior is the mechanical driver (Debug Log). (D3) `@testing-library/react-native@13.3.3` added to `apps/mobile` devDependencies — the first mobile-side render suites require it; version pinned identical to `packages/ui-native`'s (same lockfile entry). (D4) migration artifacts land at `apps/mobile/src/data/migrations/` (drizzle-kit expo convention, `drizzle.config.ts` records the regenerate + biome-format procedure); chain mirror `chain.ts` is append-only (journal idx 0 → chain id 1). (D5) `META_SEED_ROWS` typed empty — consumer keys stay 2.5/5.5/7.x-owned (R-012).
- **Production wiring shipped (Task 4/5 seams):** `createConnectionStore` (memoized; key statement FIRST — statement-order arm green), `initStore()` (ensure key → open → handshake probe → §F per-step-transactional migrator before any query; any failure → `{ok:false, code=ERR_STORE_READ_FAILED}` — fail-closed, never silent re-mint), `StoreRuntime` seams (meta seam, single-writer queue, debounced ≤500 ms draft writer with boundary flush), `StoreInitFailureView` (REAL QuietError full-page + seeded `errorStoreRead` pair ONLY — strings gate green by construction; tree carries no `ERR_` literal).
- **L3 posture (2f — honest record, step-9 CONCERNS-with-named-precondition material):** `scripts/e2e/run-store-native-arms.sh` run in this devcontainer 2026-08-17: P1 HOLDS (`emulator-5554 device` via contract socket `tcp:host.docker.internal:5037`), P2 ABSENT (dev-build APK; no Android SDK/JDK in the devcontainer by design — host-emulator-primary path builds on Stirling's host). All 3 arms PRECONDITION-RED: `attempted=3 failed=3 PRECONDITION-MISSING: dev build artifact absent`. Not waived silently; host-emulator green runs + counter values (header bytes, seeded rows before/after) are 6a hardening/scheduled-cadence work with the additive `mobile-e2e.yml` step already wired (dispatch+weekly, continue-on-error until CI runtime materializes).
- **Terminal-chain exceptions (checkbox-reality precedent — Task 6 sub 2 left unchecked):** (F1) `check-no-secrets` reds on an ENVIRONMENTAL `credential.helper` global-config channel (`store --file ~/.credentials/git-credentials`, mtime 2026-08-15 pre-story); proven byte-identical at baseline by running the gate against pristine `/workspace` (same finding) — NOT story-attributed (R-008 rule honored); escalated as a finding, never silently absorbed. (F2) `test-ci-behavior.sh`/`test-credential-channel.sh` not run this session (byte-identically tied to live CI probes per the ATDD-recorded convention); `test-ci-structure.sh` (the static half over the two workflows I edited) ran and PASSes. Full `check-all.sh` was therefore not claimed green-by-config.
- **Constitution dependency check (AD-10) recorded:** `expo-sqlite`, `expo-secure-store`, `expo-crypto` — offline storage/crypto only, zero network surface (`check-network-ban` green: 31 app-code files, counter vacuity-visible); `drizzle-orm@0.45.2` runtime placement + `@forgetfuldrinker/domain` workspace edge (2.2 Amendment #1) recorded; `@testing-library/react-native` dev-only test tooling. No fresh (<7 day) packages → zero dated exclusions; founder-owned exclusion batches untouched (R-008).

### File List

**Added (implementation):**
- `apps/mobile/src/data/key.ts`
- `apps/mobile/src/data/pragma-key.ts`
- `apps/mobile/src/data/schema.ts`
- `apps/mobile/src/data/connection.ts`
- `apps/mobile/src/data/meta.ts`
- `apps/mobile/src/data/writer.ts`
- `apps/mobile/src/data/draft-writer.ts`
- `apps/mobile/src/data/migrator-bookkeeping.ts`
- `apps/mobile/src/data/init-failure-boundary.ts`
- `apps/mobile/drizzle.config.ts`
- `apps/mobile/src/data/migrations/chain.ts`
- `apps/mobile/src/data/migrations/0000_melodic_songbird.sql`
- `apps/mobile/src/data/migrations/migrations.js`
- `apps/mobile/src/data/migrations/meta/_journal.json`
- `apps/mobile/src/data/migrations/meta/0000_snapshot.json`

**Modified (config/docs):**
- `apps/mobile/package.json` (runtime: `expo-sqlite@57.0.1`, `expo-secure-store@57.0.1`, `expo-crypto@57.0.1`, `drizzle-orm@0.45.2`, `@forgetfuldrinker/domain@workspace:*`; dev: `@testing-library/react-native@13.3.3`)
- `apps/mobile/app.json` (plugins: `["expo-sqlite", {"useSQLCipher": true}]`, `"expo-secure-store"`)
- `pnpm-lock.yaml`
- `docs/monorepo.md` (hedge removed + EAS dev-build requirement; `src/data/` layout row; sweep harness table row)
- `docs/ci-cd.md` (hedge replaced; mobile-e2e inventory row for `run-store-native-arms.sh` dispatch+weekly; EAS channels clause)
- `.github/workflows/ci.yml` (sweep companion named in hygiene loop — 2.1/2.2 lesson)
- `.github/workflows/mobile-e2e.yml` (additive L3 step, dispatch+weekly, never PR-gated, continue-on-error until CI runtime materializes)

**Modified (ATDD scaffolds — repairs R1/R2 + types-only annotations + one gitleaks comment reword; zero assertion/behavior change):**
- `apps/mobile/src/data/migrations-rollback.test.ts` (R1 double guard)
- `apps/mobile/src/data/static-corpus.test.ts` (R2 needle repair)
- `apps/mobile/src/data/key-lifecycle.test.ts` (comment reword + annotations)
- `apps/mobile/src/data/pragma-key.test.ts` (annotations)
- `apps/mobile/src/data/debounce.test.ts` (annotations)
- `apps/mobile/src/data/connection-open.test.ts` (annotations)
- `apps/mobile/src/data/meta.test.ts` (annotations)
- `apps/mobile/src/data/migrations-bookkeeping.test.ts` (annotations)
- `apps/mobile/src/data/writer-seam.test.ts` (annotations)
- `apps/mobile/src/data/wiring-config.test.ts` (annotations)
- `apps/mobile/src/data/wiring-docs.test.ts` (annotations)
- `apps/mobile/src/data/secure-store-options.render.test.tsx` (tuple-cast annotations)
