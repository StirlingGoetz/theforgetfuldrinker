# Blind Hunter — adversarial review of Story 2.5 delta (loop §3 step 7)

**Date:** 2026-08-26 · **Layer:** Blind Hunter (`bmad-review-adversarial-general` method — cynical defect hunt over the delta, no regard to intent; independent fresh session, zero shared context with the step-5 implementation session) · **Target:** `agent/E2-S5` @ `41344498ad6fb36b57668ec3f0bc50cc35f75586` (origin tip; tree verified clean at start), base `045b9d23793444bdc89bd5953d931b4655ce0580` = origin/main — 70 files, +5402/−79 · **Method:** full read of every implementation file in the delta (validation family, loader/boundary, boot extension, layout mount, strings, domain pins, artifacts, baseline, gate harness); call-site censuses by grep; independent re-execution of the toolchain at HEAD (biome per-package with exit codes, unit lanes with native counters, gate + selftest, sha256 recomputation) — no implementer-record claim taken on trust.

## Findings

### F-7-1 — HIGH · implicated step 5 (implementation)

**`packages/validation/src/taxonomy.ts` carries Biome FORMATTER drift at HEAD under the repo's own pinned toolchain — the story record claims "biome clean on the touched surface" and CI will RED on this PR.**

Evidence (all reproduced this session):
- The committed file (blob `2443ec36…`, byte-identical since commit `bce5606` — the biome `--write` pass itself) does not match what repo-pinned **Biome 2.5.7 + root `biome.json`** (`indentStyle: tab, lineWidth: 100`) produces: formatter diff at lines 246–250 (the `DISTILLERY` chain — committed form wraps `.string()`/`.refine(` onto separate lines; the pinned formatter folds them).
- `pnpm exec biome check .` from `packages/validation` → `Checked 10 files … Found 1 error`, **exit code 1** (control run: `packages/domain` → rc=0, zero errors — toolchain itself is sound).
- CI Quality job runs `pnpm lint` = per-package `turbo run lint`; `packages/validation/package.json` defines `"lint": "biome check ."` ⇒ **the validation lint task fails ⇒ the PR's Quality job goes RED at §3-integration pre-ruling validation.** (The other six packages' lint tasks pass: mobile 107 files / 0 errors — 38 warnings only; domain/design-tokens/ui-native/config-typescript/test-utils all rc=0.)
- The story record asserts the opposite: step-5 loop-record row + change-log 0.4 ("biome clean on the touched surface"; "JSON artifact bytes verified untouched so taxonomy-baseline hashes hold") and `bce5606`'s message ("8 mechanical fixes … full battery re-green"). A claimed green over a red state violates the no-false-green conventions, and the drift SURVIVED the very commit that ran `biome check --write` — i.e., step 5's biome verification did not actually exercise this file with the repo toolchain as-is (the DISTILLERY block sits at the tail of the file; the write pass evidently left it unstable).
- Context, OUT OF SCOPE for this delta: `scripts/gates/lib/scan.mjs` also carries one pre-existing biome error (not touched by this story; CI never lints `scripts/` — per-package turbo tasks only) → noted for attribution elsewhere, not a finding here.

Fix guidance (step 8): run `pnpm exec biome check --write packages/validation/src/taxonomy.ts`; then prove: (a) `biome check .` from that package dir exits 0 with zero errors; (b) the three JSON artifacts' sha256 are UNCHANGED vs `taxonomy-baseline.json` and the gate still PASSES on the real root + `--selftest` rc=0 (the formatter must not touch artifact bytes); (c) validation lane re-runs 13/13; (d) append a change-log line recording F-7-1's fix so the record matches reality.

### F-7-2 — LOW · implicated step 5 (implementation)

**The recorded loader scaffold-tension resolution never entered the canonical deviation registers — an unrecorded-deviation finding per the manual glossary.**

Evidence:
- `taxonomy-loader.ts` header (lines 8–17): "RECORDED RESOLUTION (scaffold tension, never silent)" — distilleries + flavorLexicon validated through their STRICT Zod schemas; **originOptions validated by a constant-based key-closure over `SPIRIT_TYPE_KEYS` + the integer-version rule, deliberately LIGHTER than `OriginOptionsSchema`** (L1's legal trio carries a partial 2-of-10 type map that must resolve ok:true while S3/S4 pin FULL closedness on the schema side).
- The resolution is recorded in exactly two places: the module header + story change-log 0.4 ("scaffold-tension resolution recorded"). It appears NOWHERE in the ATDD checklist deviation register (entries #1–#8 read in full — none covers it) and NOT in the story Rulings Ledger, although register clause #1 requires "the deviation recorded here [checklist] AND in the story rulings ledger" whenever DEV finalizes differently from proposal. Design §D pins "validates all three via the validation PUBLIC entry only"; originOptions is validated through a public-entry CONSTANT plus hand-rolled checks, not through `OriginOptionsSchema` — a real (if defensible) departure from §D's letter.
- The resolution itself was adjudicated SOUND by this layer: the tension is intrinsic to the design's own pinned arms (§D full-public-entry validation vs S3 missing/invented-key rejection vs L1 partial-map legal trio — no single strict-schema pass satisfies all three); and compensating nets hold for the lighter runtime check: T4 parses the SHIPPED artifact through `OriginOptionsSchema` in CI (per-type shape corruption can't ship green), D-25-6 fingerprints committed bytes, and E3 will consume the strict schema. A malformed origin-options with all ten keys present but garbage per-type values passes `originOptionsOk` at boot — unreachable on device without a red CI build (static bundle + both nets above).

Fix guidance (step 8, records-only): append ATDD checklist register entry #9 (the tension + its resolution + the compensating-net rationale) and one line to the story Rulings Ledger; ensure it rides the merge-evidence packet's deviation list (§3 integration item 4(vi)). No code change.

## Candidates considered — all cleared (no finding)

- **Baseline sha256 contract integrity:** recomputed `sha256sum` of all three artifacts at HEAD — each byte-for-byte matches its `taxonomy-baseline.json` v1 row (`86c7e9c2…/fa6a565d…/f86d2846…`). Gate PASS on the real root with per-artifact counters; `--selftest` legal-pass + planted-drift-both-hold reproduced rc=0.
- **Gate harness soundness:** every regime emits a NAMED red (artifact absent / invalid JSON / non-integer version / baseline missing·empty·unparseable / artifact key absent / row absent-or-non-string / mismatch), counters printed in every regime, exit codes 0/1/2 per canon; `rowFor` over an array-shaped perVersion yields undefined ⇒ vacuity red (not a silent pass); selftest builds its temp tree under `os.tmpdir()` and cleans it in `finally` — no worktree pollution. The PASS line's hardcoded "baseline state = present" is correct by construction (any other baseline state forces failures for every found artifact).
- **Boot-seam update completeness:** full census of `createBoot`/`validateTaxonomy` references — the ONLY production call site is `_layout.tsx`, and it supplies the seam; every other caller is a test double that intentionally omits it (boot.test.ts ×5, first-open.test.ts ×2, B-family suites), and those standing 2.4 suites re-ran green this session (inside mobile unit 195/195) — no pre-existing call site was missed or silently altered; the seam is optional-by-pin so omission is byte-for-byte 2.4 behavior.
- **Domain eighth-code pins:** `errors.ts`/`index.ts` carry the D-25-3 provenance headers (founder-level process in motion, flag to Stirling, bounded flip-revert note); suite pins updated seven→eight with the same header; my repo-wide grep census shows the shape-A extension referenced from EXACTLY the eight files of the recorded flip scope (`_layout.tsx`, boundary module, `live-shape-pin.ts`, `en.ts`, domain ×4) — the loader is correctly excluded (reads `SHAPES[LIVE_SHAPE].code` dynamically). No stray reference anywhere.
- **Strings:** frozen 2.2/2.3 cells byte-identical; additive pair present with non-empty values; X2 re-ran green inside the mobile lane.
- **Lockfile:** diff vs base = exactly the two mandated hunks (mobile → validation workspace link; validation + `zod@3.25.76`) — promotion, not new resolution.
- **Meta recording:** corrupt-but-parseable stored values (string/number/array/boolean) all route to a rewrite (self-heal); equal maps compare key-order-insensitively; the internal parse-catch is correctly scoped (a rejecting `meta.get/set` propagates — but that is the pre-existing TD-3 rejection class, already covered by `_layout.tsx`'s defensive catch branch and predating this delta via `isFirstOpen`/`markFirstOpenDone`).
- **CI wiring / docs:** Quality job names the gate explicitly (2.1/2.2 lesson); docs rows present and consistent with the shipped bytes; mobile manifest declares the workspace dep exactly as the lockfile records it.
- **Biome at repo root, `.` argument:** `biome check .` from this worktree's root checks 0 files while any named directory arg works (reproduced; extensively isolated in throwaway /tmp repos — never reproduced structurally). Treated as a LOCAL devcontainer quirk of Biome 2.5.7 file-discovery, NOT a repo defect: CI runs the per-package shape (`pnpm lint` = turbo tasks from each package dir), which behaves normally and was verified per-package above; no tracked artifact is affected. Recorded here so step 8/10 don't rediscover it.

## Layer bottom line

Two findings (F-7-1 HIGH — a false-green record + guaranteed CI red on the PR; F-7-2 LOW — canonical-registration gap for an otherwise-sound recorded resolution). Everything else hunted — schema strictness, baseline integrity, gate soundness, seam completeness, flip-scope coherence, lockfile minimalism — re-derived clean from code and fresh execution at HEAD.

---

## Re-run — loop step 7 CLEAN re-entry (bounce closure gate for bounces #2+#3; fresh context-isolated session, 2026-08-27)

**Target:** `agent/E2-S5` @ `2fe76f7c…` (= origin tip `refs/heads/agent/E2-S5`, push verified via ls-remote; tree clean at start), base `045b9d2`. Independent of the original step-7 run, all remediation sessions, and this dispatch's prior chain — zero shared conversation. **Method:** full fresh-ground re-read of every changed surface since pass 1 + independent re-execution (no implementer-record claim taken on trust).

### F-7-1 closure re-proof (executed): **CLOSED at HEAD**
Per-package CI-shape biome census, run from INSIDE each package dir (root `.` = the recorded Biome-2.5.7 devcontainer discovery quirk, 0 files — bypassed by design of this probe):

| Package | rc | Census line | Warning class composition |
|---|---|---|---|
| packages/validation | **0** | Checked **10** files · No fixes applied (the F-7-1 re-proof target, verbatim) | exactly `noNonNullAssertion` ×15 — zero error-class diagnostics |
| domain / design-tokens / ui-native / config-typescript / test-utils | 0 each | 7/10/19/3/5 files · No fixes applied | 0 warnings |
| apps/mobile | **0** | Checked 107 files · No fixes applied | all diagnostics `noNonNullAssertion` (FIXABLE) in EXACTLY four pre-existing non-story-touched files (`entry-read.test.ts` · `[id].render.test.tsx` · `draft-read.test.ts` · `(tabs)/_layout.render.test.tsx`) — zero error-class, zero story-file diagnostics |

Root `pnpm lint` (the CI Quality job's exact shape) rc=0. The pass-1 failure mode (validation package-dir check exit 1 on the DISTILLERY formatter drift) is no longer reproducible in any form; the record correction at change-log 0.12 stands verified.

### F-7-2 closure re-proof: **CLOSED**
ATDD checklist deviation register **#9** present verbatim (loader originOptions key-closure over `SPIRIT_TYPE_KEYS` + compensating-net rationale) and the story Rulings Ledger line present; both cohere with `taxonomy-loader.ts`'s module header, which is byte-identical to pass 1's target (`4134449`) — blob-verified. Register clause #1's dual-registration requirement satisfied. No code change was owed or made.

### NEW FINDING F-7r-1 (LOW · implicated step 5)
**The story-added gate `scripts/gates/check-taxonomy-version.{sh,mjs}` violates its own documented default: bare invocation exits 2 with a misleading ERROR on a healthy tree.**
Evidence (reproduced twice this session, stable):
- Both file headers document `Usage: check-taxonomy-version.sh [target-root | --selftest] — target root defaults to the repo root`. Bare run from the repo root instead yields exit **2**: `ERROR: check-taxonomy-version: data dir missing under the target root: <repo>/scripts/apps/mobile/src/assets/data` — a false "missing" signal on a healthy tree.
- Root cause at `lib/check-taxonomy-version.mjs:221`: `args[0] ?? join(import.meta.dirname, "../..")` — from `scripts/gates/lib/`, `"../.."` resolves to `<repo>/scripts` (one segment short of the repo root), regardless of caller cwd.
- House convention deviation: every sibling gate lib defaults to `process.argv[2] ?? "."` (caller cwd); this story's new lib is the only one using an import.meta-relative path, and a wrong one at that.
- **No canonical execution path is affected** (all verified passing at HEAD by my own runs): CI passes `"$PWD"` explicitly (`ci.yml:101`) · `scripts/check-all.sh` passes `$REPO_ROOT` · the G wrapper's all seven arms pass explicit fixture roots + `--selftest` (wrapper rc=0; selftest rc=0, both pairs named) — and `--selftest` branches before the default resolution, so it is structurally immune. The defect is reachable ONLY by bare manual invocation.
- **No false-green exposure:** the failure mode is a LOUD named ERROR (exit 2), never a silent pass or vacuous green; CI/loop evidence surfaces are untouched. Severity LOW on that basis — but it is a documented-contract violation in this story's own new artifact, latent since wave 3 (`ab8e300`): every prior pass invoked the gate with explicit roots, so none exercised the default regime.
Fix guidance (step-5 harness surface; one line + re-run): change `lib/check-taxonomy-version.mjs:221` to the house convention `process.argv[2] ?? "."` (or correct the depth to `"../../.."`), then prove: bare invocation from repo root ⇒ PASS with per-artifact counters · gate real-root explicit-arg PASS 3/3 sha=match · G wrapper G1–G7 rc=0 · `--selftest` rc=0.

### Cleared-candidate census (re-run — fresh ground)
- **Remediation-surface invariance:** every application-code file is blob-identical between pass 1's target (`4134449`) and this HEAD: definitive `git diff --name-only 4134449..HEAD` census: the ONLY changed files are this story's records (story file · three review reports · four test artifacts) + two colocated test suites (`taxonomy.test.ts` · `taxonomy-artifacts.test.ts`) + `packages/validation/src/taxonomy.ts` — loader/boundary/boot/`_layout.tsx`/`en.ts`/domain errors/index (+both domain test files)/validation index/retirement-helpers/gate mjs are ALL blob-identical to pass 1's target, so pass 1's cleared determinations carry over unchanged. The ONLY application file changed since is `packages/validation/src/taxonomy.ts`.
- **Shared-helper consolidation re-read (full file, 357 lines):** `closedNameSet` priority missing→extra→duplicate preserves every pre-A1 rejection class byte-for-byte (string-diff of all closednessMsgs against historical blob `2443ec36`: scotch/trio/rum/preselect wordings identical at both endpoints); self-comparison isolates the uniqueness half for CP-1/CP-2 and the consolidated preselect site; `closureFailure` routes ONLY the duplicate kind to its own per-site template. Examined-and-closed corner: rum's two-condition refine (closedNameSet ∧ Agricole-kind conjunct) with a SIMULTANEOUS dup+wrong-kind fixture still REJECTS in every branch — only message routing varies by declared priority; no acceptance path exists outside `ok`.
- **Constant sync rot:** exported `RUM_ORIGINS` is content-pinned against §B by S6 in every run (test-file line 348), and module-private `RUM_PINNED_NAMES` drives the schema closure proven exact by S15/S6 — divergence between them reds on execution; no silent drift path.
- **Lockfile:** unchanged since pass 1's target (blob) — the two mandated hunks stand as reviewed.
- **Biome root `.` quirk** (pass-1 recorded): re-observed identically this session (`biome check .` from repo root = Checked 0 files, rc=1) — stands as a local devcontainer discovery artifact of Biome 2.5.7, not a repo defect; CI's per-package shape is the canonical one and is green (table above).

### Layer bottom line (re-run)
F-7-1 **CLOSED** · F-7-2 **CLOSED** — both by fresh execution at this HEAD. One new finding: **F-7r-1 LOW** (step 5 — the story's own gate harness default-root contract violation; no CI/loop impact, loud-failure only). Everything else hunted on the remediation surface re-derived clean.
