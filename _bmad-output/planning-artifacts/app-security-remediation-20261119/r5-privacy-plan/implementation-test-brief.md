# Bounded implementation and proving brief

Planning only. Every case below is proposed, not authored/executed. Parent owns lifecycle, independent reviews and qualification. Source mismatch recorded in `current-behavior.md` must be reconciled before product claims; no additional user elicitation is required.

## Ordered work and boundaries

1. Parent reconciles merged PR751 into the candidate while preserving R1–R4, records exact source/tree/ownership/route and decides affected receipt reuse. Fresh leaves reread committed task/DOX and their one assigned skill. The present plan commits first; it creates no canonical story/sprint transition.
2. Fresh ATDD leaf freezes P01–P14 cases and uses the hook-safe contact sequence below. Execute meaningful RED through sanctioned wrappers, preserving named assertion failures and positive actual counters. Missing-module/config crashes do not establish feature RED. Re-pins are explicit expectation amendments; preserve every unrelated test and earlier R1–R4 proof.
3. Fresh implementation leaf changes the bounded paths below, materializes exact CONTACT-1, adds route/copy/policy and minimal INF-02 wording, then performs DOX/doc reconciliation. No storage/backup/share/key/threshold/SDK/runtime implementation change is needed.
4. Run cheap source-shape/size/diff checks, focused host Node/render, then FULL host Node and FULL host render on frozen candidate with positive authoritative totals. Parent retains integration/typecheck/dependency gaps, conducts required independent reviews and exact-candidate qualification. No device or delivery is implied by this plan.

## Bounded future path set

| Purpose | Intended paths / restrictions |
|---|---|
| Product | `apps/mobile/app/settings.tsx` About only and existing fixed recipient; `apps/mobile/app/privacy.tsx` new; `apps/mobile/src/strings/en.ts` exact cells + one minimal sharpening change. Existing router file-based route discovery should suffice; no global navigation/auth/boot rewrite. |
| Policy and evidence docs | `docs/privacy-policy.md` identical policy; `docs/privacy-claims.md` claim→source→proof map; `docs/security-remediation/sec-05-ios-deferral.md` documentation only. |
| Privacy tests | Proposed `apps/mobile/src/strings/privacy-policy.test.ts` and `apps/mobile/app/privacy.render.test.tsx`, `apps/mobile/app/settings-privacy.render.test.tsx`, one necessary `apps/mobile/src/strings/privacy-contact.fixture.json`; amend only identified existing copy/census pins. Final filenames may follow existing subject splitting, preserving P IDs and scope. |
| Scanner tests/config | `.gitleaks.toml` new exact AND allowlist only; `scripts/tests/test-precommit-pii-gate.sh` extend existing isolated scratch arm, no new broad exception. Existing fixture exemptions remain unchanged. |
| Owned docs | Exact WDS5.1/3.1, sketch, PRD and UX bridge targets listed in `copy-policy.md`, plus root AGENTS current-contract corrections. No canonical story/sprint edits or framework/config/skill edits. |
| Preserve | R1–R4 implementation and frozen suites, PR751 deletion implementation, all unrelated paths, errors/vocabulary, dependencies/lock/security receipts, telemetry/network/auth bans, zero-nag registry, native/release records. |

## Policy access and UI contract

- Add one `settings-about-privacy-link` Pressable immediately after the ONE short About body and before existing feedback. `accessible={true}`, link role, `accessibilityLabel` exactly visible `settingsAboutPrivacyLink`; Text child `accessible={false}`. Host minWidth/minHeight use `platformConstants.tapTarget` (44pt iOS/48dp Android); quiet text-sm/500, token spacing. One tap calls `router.push('/privacy')` exactly once, string path with no params; no auto-open/effect, registry addition, state token/spinner/announcement or data read/write.
- Keep caps section headings with their current roles, `sectionLabel` space-sm/space-xs and `sectionSeparator` space-2xl/space-md. Preserve State B's omitted automatic-backup label. Policy/feedback remain present/live in A/B/E and gate/verified/invalid/unverified/unknown overlays; overlays still replace sections 2–3 only. Do not redesign Settings scrolling or other sections as collateral work.
- New `app/privacy.tsx` lives outside `(tabs)`. Back-only consumed `DrillInHeader`, title from `privacyPolicyTitle`, back label from existing `backActionLabel`, exit uses existing router back contract. ONE ordinary ScrollView below chrome, token-only body/headings, OS font scaling enabled, contact text selectable. No second scroll container, tabs, CTA, browser/WebView, request, account/backend, store/runtime import, focus read, announcement, telemetry or automatic mail invocation. It reads bundled string cells only.
- Local page headings expose header roles; prose order matches hosting content. Test back once returns to held Settings state without triggering any backup/restore/feedback operation. Renderer evidence covers component invocation/accessibility props, not native AT traversal, clipping or spoken output; those remain separate.

## Hook-safe contact RED and allowance sequencing

The address is public only under the frozen CONTACT-1 authorization. It is not copied into this plan. Do not use encoded/concatenated strings, runtime guessing or hook bypass to smuggle it into a commit.

1. In the later ATDD working tree, create the one actual `apps/mobile/src/strings/privacy-contact.fixture.json` containing the exact literal CONTACT-1, loaded privately from root-prompt line 1. Verify fixture equality against that authority without printing it. Tests import this pinned expected value independently of settings/en/policy; exact equality is required, not merely a mailto shape or comparison of two implementation values.
2. Before adding any contact-specific allowlist, execute the contact RED via the existing truncated Node/render wrapper. Against current product, expect named placeholder-recipient/absent-policy or missing exact exception failures, with harness functioning and actual test counts. The fixture can exist uncommitted during execution; no commit is attempted while hooks would reject it. Capture RED source/fixture hashes and failure names without leaking address payloads in logs: compare real bytes for exact equality but emit symbolic CONTACT-1 mismatch diagnostics, not expected/received addresses or whole mock argument arrays. This changes diagnostic formatting only, never the literal fixture or exact-value assertion.
3. Only after executed RED, add one `pii-personal-email` rule `[[rules.allowlists]]` entry with `condition = "AND"`, `regexTarget = "match"`, root-anchored exact fixture path and a regex for the exact escaped CONTACT-1 literal bounded by `^` and `$`. Fixture must actually exist and be the only newly allowed path in this ATDD commit. No future product path is pre-exempted. Keep original global/default rules intact.
4. Extend the EXISTING scratch precommit arm and execute it through the capped adapter. Real CONTACT-1 control values are loaded from the necessary fixture at runtime, never reproduced in unrelated tracked fixture sources. The same exact address at `docs/unapproved-contact.txt` must block; exact address plus suffix-lookalike at the approved fixture path must block. Both negatives must name `pii-personal-email`, leave scratch HEAD unchanged and restore scratch state. Also reject nested path lookalikes and a different fictional address in the approved path. Exact address + exact fixture path must pass through the real precommit hook. Existing scripts/tests path-wide fixture exemption must not contain the negative target paths.
5. Commit only executed RED scaffold, actual fixture, its minimal allowance and scanner regression with normal hooks active. Re-run the bounded feature RED after scanner controls if required to bind the committed scaffold. No `--no-verify`, skip-hook environment, amended fixture encoding or forced green. The existing scratch helper's historical baseline bootstrap is not authority to bypass CONTACT-1 checks.
6. During implementation, add the actual fixed recipient in existing settings.tsx, contact display cell in en.ts and literal contact line in docs/privacy-policy.md. Only when each file actually bears that literal, extend the SAME AND allowlist's exact path set to `^apps/mobile/app/settings\.tsx$`, `^apps/mobile/src/strings/en\.ts$`, `^docs/privacy-policy\.md$`; retain exact fixture path `^apps/mobile/src/strings/privacy-contact\.fixture\.json$`. No directory glob, domain-wide match, unanchored prefix/suffix or unrelated test/document exception. A file that does not bear the address gets no allowance.
7. Prove exact address+each allowed path passes, same address outside paths blocks, and suffix lookalike at EVERY allowed path blocks. Tests may derive suffix plants in scratch from the actual fixture solely to prove rejection. All other fixtures stay fictional. Commit normal hook-verified product changes only after checks; no broad scanner installation or suppression.

The real-value fixture is necessary because it provides an independent exact oracle for product/display/hosting and scanner cases. Merely reading a recipient back from settings, replacing the contact with a hash comparison everywhere, or asserting only an address-shaped URL cannot prove the requested value. A material alternative requires equivalent independent exact-value evidence and hook integrity, not another approval ritual.

## Feedback handoff and external checks

- Retain core `Linking.openURL` and existing stateless handler, replace only its recipient constant. URL is exactly `mailto:` plus CONTACT-1, no query/fragment/second recipient/subject/body/attachment/extra call. Verify the literal authority's URI encoding: for this frozen address, preserve recipient bytes and do not percent-encode `@` or mutate an alias. No `Linking.canOpenURL` preflight, permission prompt or network/mail SDK is needed. Verify the actual literal before selecting any encoding change.
- One handoff per tap, including repeated distinct taps and pending previous composer promises; no autosend. Rejection/no handler stays CALM SILENT: no UI/error/toast/announcement, no navigation, no lock/spinner/epoch changes; records and draft intact. Core API returns no cancel status: model cancellation as an OS-owned departure/return with unchanged app state and zero second handoff. Do not invent app-level delivery/cancel receipts. Offline policy displays usable public contact/fallback without automatic failure UI.
- Owner check preparation: owner manually taps feedback, confirms destination in their own composer, types a synthetic message containing no journal/tester/private data, deliberately sends, then checks intended inbox. Record app candidate/source, platform/mail client, coarse time, synthetic subject token and observed arrival/result; redact addresses/headers and all identifiers beyond CONTACT-1 reference. This leaf and implementation tests send no email. Inbox arrival, mail-client UX and public hosting/URL/Console wiring remain pending until genuine owner evidence.
- SEC05 doc must record numeric installed `KeychainAccessibilityConstant`, exported `WHEN_UNLOCKED_THIS_DEVICE_ONLY` and `SecureStoreOptions` requirements; cite current loose/string option and misleading test, scope later correction to typed read/write seam + constant-aware tests + native iOS custody evidence. No code or iOS build now; not an Android blocker.

## Planned RED and proving cases

| ID | Meaningful RED / final proof | AC mapping |
|---|---|---|
| P01 | Source/config/key fixtures bind useSQLCipher, keyed-first schema storage and lifecycle. About/policy claims fail against old universal text; retained key suites remain unchanged. No new cryptography certification. | R5-AC1, R5-AC5 |
| P02 | Actual serializer/export synthetic fixture proves notes, price_paid, logged_at/activity_at/exportedAt inclusion, flags-only meta and draft/key/device-local exclusion. Policy must describe the full-file class distinctly. | R5-AC1, R5-AC2, R5-AC5 |
| P03 | Actual domain composer over snapshot: named+unnamed friend/date, named+unnamed similar/no date, named buy/unnamed refusal; notes/price poisoned getters never read. Pins reject claims that all text shares include private fields. | R5-AC1, R5-AC2, R5-AC5 |
| P04 | Render real share preview editing: deliberate synthetic private text reaches OS message verbatim, no attachment; target switch/reset/cancel retains existing semantics and no store effects. Reuse frozen share suites when hashes support reuse. | R5-AC1, R5-AC2, R5-AC5 |
| P05 | Actual Settings tap calls mocked core Linking exactly once with independently pinned exact CONTACT-1 mailto and no extras. Current placeholder is the intended RED. Assert label/name merged and per-tap behavior in every page state. | R5-AC4, R5-AC5 |
| P06 | Pending/resolved/rejected/no-handler and OS-return/cancel simulation retain exact real SQLite entries/draft and local form state. Silence and next-tap liveness must be asserted; collect zero queue/meta/backup calls, no announcement/navigation. No inbox inference. | R5-AC4, R5-AC6 |
| P07 | Preserve R4 ownership/fault/cleanup tests and source hashes; policy pins enumerate attempt/partial-write/unknown-URI/interrupt/recipient limits. No new device or cleanup implementation. | R5-AC1, R5-AC2, R5-AC5 |
| P08 | After reconciliation, preserve PR751 one-row real-SQLite deletion, draft/meta retention, confirmation Keep/dismiss, onRecordMutation and page-lifetime tests. Policy rejects undo/trash/erase-everywhere guarantees and describes backup-refresh limits. | R5-AC1, R5-AC2, R5-AC5 |
| P09 | Retained R3 real-store restore proves replace/draft deletion/flags, old snapshot resurrection possibility and unchanged/unknown/unverified limits. Copy audit bounds uninstall to app-local storage; no destructive platform proof. | R5-AC1, R5-AC2, R5-AC5 |
| P10 | Exact deferral doc cites numeric installed type/constant and string-test defect, retains MEDIUM/later-iOS/no Android-blocker wording. | R5-AC7 |
| P11 | New route renders every externalized cell offline in declared order, one ScrollView/back-only DrillInHeader, no data/network hooks, contact selectable, Android+ iOS minimum targets and font scaling. Render A/B/E/gate/verified/invalid/unverified/unknown About inventory, one summary body, link/feedback roles, heading/spacing preservation. Current absent route/link is feature RED, not an uncaught import crash. | R5-AC1, R5-AC3, R5-AC5 |
| P12 | Tap privacy link → exactly one push('/privacy'), no params/effect; back once, Settings state/draft unchanged; never zero-nag registry mutation. Ordered Markdown heading/paragraph byte equality, including literal contact, proves hosting artifact content only. | R5-AC1, R5-AC3, R5-AC5 |
| P13 | Real precommit scratch matrix: exact literal AND exact file positives; wrong-file, nested-file, suffix-lookalike and other-address negatives. Each plant verifies named blocker, scratch HEAD invariant and cleanup; hooks never bypassed for contact. | R5-AC4, R5-AC5 |
| P14 | Full user-facing copy inventory plus new policy cells: re-pin only sharpening-line encouragement with INF02 reason, keep all count thresholds/state mapping and other frozen cells unchanged. No volume/rate/urgency/breathalyzer/health framing introduced. | R5-AC7 |

## Execution plan: existing truncated wrappers only

Commands below are future executions by authorized leaves/parent, not receipts from this planning phase. Use host Git/execution escalation where required; no sandbox-related partial execution becomes a product result.

```bash
# Focused subject selectors through existing wrapper; filenames frozen by ATDD.
scripts/dev/test-unit.sh --filter=mobile -- --test-name-pattern='R5|privacy'
NODE_OPTIONS=--experimental-vm-modules scripts/dev/test-unit.sh --render --filter=mobile -- --runInBand --testPathPattern='privacy|settings-matrices-part(11|12|16|17|18|19)'
# Existing capped adapter for the existing precommit/gate arm (not a direct uncapped test).
bash -c 'source scripts/dev/lib-filter.sh; run_capped "R5 precommit PII" -- bash scripts/tests/test-precommit-pii-gate.sh'
# FULL host suites, package selectors omitted; force execution instead of a stale cache receipt.
scripts/dev/test-unit.sh --force
NODE_OPTIONS=--experimental-vm-modules scripts/dev/test-unit.sh --render --force
# Parent final deterministic loop qualification, expected current inventory 211:
scripts/dev/test-loop.sh
```

- A focused pattern must positively select the intended cases; record skips and actual executed totals. Supplement targeted frozen suites as dictated by the copy/behavior dependency map, never accept selector-zero-work green. Existing Jest `@jest/globals` import-first barrier remains binding.
- Full host Node + full host render must both finish with positive authoritative Node/Jest suites/tests and Turbo task totals, no unaccounted skip/cancel/missing evidence; cached summaries alone are not fresh executions. Bind exact source/tree, input hashes, command/environment, raw local log path, output digest and actual totals. Require intentional RED names and first root cause; `VERBOSE=1` on same wrapper if its tail is insufficient.
- Existing capped adapter may run named externalized-strings, network/telemetry/auth, zero-nag and palate-copy gates, including their positive/negative selftest controls, without executing the already blocked whole integration lane merely to rediscover its unrelated failure. Parent decides any required full integration attempt; existing blocked/red status is never waived or converted to PASS.
- Parent runs final loop check and read-only candidate preflight, verifies exact candidate/runtime/route qualification against supplied launch receipt dependencies and obtains new evidence when invalidated. Actual final loop totals replace expectation only after observation; initial211 has no retained raw full log. Do not invent unknown command flags or claim initial qualification follows every later source change.
- Every fixture/scratch repo/database/mock/timer/spied native handler restores on green/red/interruption; cleanup failure is named RED. Tests must not call real Linking/Share, mail, network or devices. Preserve TS2375/TS2307/Zod/integration/Actions dispositions. Product, test-quality, trace/security/accessibility judgments and any release ruling belong to fresh independent workers, never this author.

## Closeout boundary

This planning leaf runs document coherence/preservation and scoped diff checks only. No product tests are executed and unknown test metrics remain null. The plan's source discrepancy is a parent action; the draft is not a readiness approval. Root DOX intentionally unchanged for this scoped planning artifact; later implementation updates stable actual contracts and child indexes only when needed. Parent handles stopped/registered/closed state after terminal result.
