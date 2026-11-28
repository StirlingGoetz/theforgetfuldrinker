---
runKey: story-8-5
runScope: story-delta
workflowStatus: done
independentApproval: accepted
nextStep: source-merge-complete-release-held
lastSaved: 2026-11-28
---

# Story 8.5 risk and verification plan

Verification evidence and AC1–AC6 independently accepted for private source PR #780; source merge and full post-merge checks are complete. RELEASE HOLD and invitations held. Existing native execution preceded this plan: readiness assessments compared design and results posthoc, never design-before-execution. The [transition table](../story-8-5-state-transitions.md) is a shipped-state reference, with later independent readiness support; formal acceptance is bound by the [merge closeout](../story-8-5-merge-closeout.json).

## Binding and scope

Production source `7e5d01a95ee97f4be33cdde1bbd1c388313ebbfe` plus only `apps/mobile/app.json` android.versionCode 10→11 binds the authentic native candidate. Historical specification checkpoint `67b103bc8b788cde0b3e7f1c60a864863e770e8b` and focused-test source `881d69facd34ab9afd491adcf1f8b201d901a785` retain their original provenance; later changes are documentation only. Exact requirements remain in the Story 8.5 record and `_bmad-output/planning-artifacts/epics.md`; inherited `test-design-epic-8.md` remains unchanged. Root Backup/Draft/Catalog/Palate/R1–R4 contracts govern.

Original risk-plan preparation used the installed test-design skill and inspected shipped source/contracts. This bounded document completion applies only installed `bmad-build` through its successful renderer; no nested skill, delegation, test execution, build or device work. Assigned Codex primary-high `gpt-6.1-sol`, desired/configured effort high; observed effort/usage null. No native worker identifiers or exact evidence locations belong in tracked documents.

Keep one six-AC verification story. Explicit ACs and actual fixtures govern; the example corpus and richer cases below are optional explorations. Native composition and qualified lower-layer faults may jointly support an AC; do not impose a retroactive fixture or native full-matrix requirement. Parent owns formal six-role review/ruling, substantive concern resolution and full pre/post-merge verification. Source/artifact/command sufficiency remains subject to that independent judgment.

## Risk assessment

P=1 unlikely, 2 possible/partly unknown, 3 likely/high ambiguity; I=1 minor, 2 bounded workaround, 3 record/security/authority harm. Score=P×I. Six inherited high risks: one9, five6; evidence assembled for independent mitigation judgment, residual risk unquantified. Scores are not rerated by this documentation task. Score6–8 needs mitigation;9 blocks the affected gate. P0 follows data/security consequence and absence of safe workaround, not score alone.

| Risk | Category | Grounded failure | P | I | Score | Mitigation / owner / due |
|---|---|---|---|---|---|---|
| E8-R04 | TECH | AC3/5: source/build/install mismatch borrows evidence | 3 | 3 | 9 | Exact source/config/artifact/install tuple and dependency comparison; root + independent TEA before acceptance |
| E8-R05 | DATA | AC3: reinstall/signing/key/preference loss mistaken for update | 2 | 3 | 6 | Authentic code10→11 in-place replacement, exact records/preferences and ordinary cold read; HOST/TEA before AC3 |
| E8-R06 | DATA | AC1/2/6: interruption/restore/draft loses or resurrects facts | 2 | 3 | 6 | Existing transaction/fault proofs plus native manifests/consent/settlement; TEA/HOST before AC1/2 |
| E8-R07 | SEC | AC4: unreadability alone proves neither usable encryption nor safe verification | 2 | 3 | 6 | Combined negative at-rest and positive ordinary-read proof, no key access; HOST/TEA before AC4 |
| E8-R11 | OPS | AC5/6: Boolean/zero-work/stale results or cleanup declarations falsely close story | 2 | 3 | 6 | Counted exact receipts, independent assessment, every-exit cleanup; parent/runner before AC5/6 |
| E8-R12 | TECH | AC1/5: deletion absent or later input change invalidates results | 2 | 3 | 6 | Shipped delete included; freeze actual candidate and invalidate affected evidence only; root before acceptance |

BETA-NFR1: encrypted nonempty DB and zero verifier key exposure. NFR2: exact records/draft/preferences, consent, preservation and cleanup. NFR3: source→native→installed identity with unknown observations null. NFR5: all-six-AC non-vacuous trace and independent judgment. No invented performance threshold. Preserve candidate-performance equivalence UNKNOWN, interactive startup UNMEASURED, RQ-4.1 OPEN, E7-A4/E2-A1/E3-A1 and all other release obligations.

## Six-AC test mapping

All six explicit scenario groups remain P0; no P1/P2/P3 deferrals. The table maps obligations and possible proving variants, not a claim that every named case was executed natively. Actual receipt values and qualified lower-layer results govern; optional richer variants are not additional ACs. A Boolean summary alone cannot replace a missing comparison.

| AC / inherited scenario | Risks | Lower-layer obligation | Native obligation / exact oracle |
|---|---|---|---|
| 1 / 8.5-E2E-001 | R06,R12 | Capture INSERT+draft DELETE atomicity; edit changed-only/no-op; target-only delete; failed write/held retry/cancel; draft debounce/flush/discard/rearm; stale-read suppression | Actual save/edit/delete/draft/cancel observations, applicable record comparisons, Catalog/filter and Palate results after reopen; richer order/query/corpus variants optional |
| 2 / 8.5-E2E-002 | R06,R11 | Validate-before-write; FIFO/singleton/coalescing; R1 authority/retention; bounded restore admission/drain; rollback vs known/unknown commit; record-meta exact-set; cache ownership | Android SAF valid/cancel/malformed; full before/after records/meta; later settled snapshot excludes deletion, old independent export unchanged; failure preservation uses qualified fault tests |
| 3 / 8.5-E2E-003 | R04,R05 | Source/config/dependency equivalence, original receipt linkage | Authentic upload-signed code10→11 replacement without uninstall/clear; same installation identity, complete rows and applicable preferences plus positive cold read; no preexisting dirty-draft update fixture is claimed; not Play delivery |
| 4 / 8.5-INT-004 | R04,R07 | Existing key lifecycle/security contracts, no release-hook substitution | Exact candidate SQLCipher library + nonempty DB/no header/no fictional marker + unkeyed SQLITE_NOTADB + ordinary legitimate cold reopen/read of exact known rows |
| 5 / 8.5-INT-005 | R04,R11,R12 | Dependency-bound source/command/fixture/assertion receipts; affected-only invalidation | Independent frozen plan/results comparison; each AC has result or named gap; no old derived-QA pass reuse |
| 6 / 8.5-E2E-006 | R06,R11 | Green/red/SIGINT/SIGTERM drain/join/close/destroy, mock/timer/runtime restoration; exact owned cache cleanup | Owned disposable emulator/scratch/driver destroyed and absence verified, unowned phone/emulators/backups untouched; cleanup failure named red |

Risk shorthand R04 etc means E8-R04 etc. Existing suite anchors: mobile data `entry-save-sqlite.atdd.test.ts` I01–I04; `entry-update-real-save.atdd.test.ts` E01-2…7; `entry-update-sqlite.atdd.test.ts`; `entry-delete-sqlite.atdd.test.ts`; `draft-sqlite.atdd.test.ts` I01–I02 and `draft-discard-behavior.test.ts` U07–U09/R5; `catalog-search*.test.ts`, `palate-states.test.ts`, `palate-evidence.test.ts`, domain `palate.test.ts`; backup `queue.test.ts` T-Q1…7, `restore-flow.drain.test.ts` C45-14…16, `restore-outcomes-sqlite.test.ts` R3-S01…S09/H01, admission/security suites, `restore-cache-cleanup.test.ts`, `manual-export-cleanup.test.ts`, Settings R3 outcomes/R1 settlement render suites. Source presence is not execution proof. Legacy rename/double results do not establish current native SAF durability.

## Optional fictional corpus and richer oracles

Use actual executed fixtures first. This optional three-row example explores the pattern floor3 and deletion3→2; it is not an account of the executed two-row native fixture or an acceptance prerequisite. No three-row/ten-row native rerun follows. Full-view threshold10 and richer intensity/search cases remain lower-layer or exploratory options, with no execution claim.

A/B/C ids respectively `85000000-0000-4000-8000-000000000001`, `85000000-0000-4000-8000-000000000002`, `85000000-0000-4000-8000-000000000003`.

| Field | A | B | C |
|---|---|---|---|
| type | other | other | other |
| distillery | Example Distillery | Example House | null |
| expression | Example Reserve | Example Batch | null |
| name_override | null | Example Lantern | null |
| origin | null | null | null |
| flavor_tags | ["flavor-caramel","flavor-honey","Example orchard","flavor-retired-story85"] | ["flavor-caramel"] | ["flavor-honey","flavor-smoke"] |
| slider_sweet_dry | 0 | 0.25 | 1 |
| slider_light_full | null | 0 | 1 |
| slider_smooth_punchy | 1 | 0.5 | null |
| verdict | Loved | Liked | Fine |
| notes | Example note alpha | Example note beta 100%_proof | Example note gamma |
| price_paid | "12.50" | null | "0" |
| logged_at | 2026-11-20T08:00:00.000Z | 2026-11-20T09:00:00.000Z | 2026-11-20T10:00:00.000Z |
| activity_at | same as A.logged_at | same as B.logged_at | same as C.logged_at |

M0 is those three rows, draft absent, record meta `{"milestone_backup_suggestion_dismissed":"1"}`. Draft D exact serialized payload: `{"type":"other","flavors":["flavor-honey"],"intensity":{"sweetDry":0},"distillery":"Example Draft","expression":"Example Unfinished"}`, singleton1; restored silently, never included in backup. Capture-created ids/times must use actual generated values recorded before subsequent comparisons rather than force these fixture timestamps through UI. Canonical tags follow bundled v3: caramel/honey→Sweet, smoke→Smoke & Earth. Custom `Example orchard` and absent canonical-shaped `flavor-retired-story85` contribute no Palate support. Retired fixture enters only validated backup/lower-layer setup, never an invented retired picker choice.

M1 changes only B.verdict Liked→Fine and B.activity_at→`2026-11-20T11:00:00.000Z`. No-op/cancel leaves M1 exact. M2 deletes only A from M1; draft/meta unchanged. Check all 15 fields by id and authoritative order; flavor order/string/null/zero retained.

| Oracle | M0 | M1 | M2 |
|---|---|---|---|
| Catalog IDs | C,B,A | B,C,A | B,C |
| Names by id | A=Example Distillery Example Reserve; B=Example Lantern; C=Untitled Other | unchanged | B/C unchanged |
| Liked / Loved / Fine IDs | B / A / C | empty / A / B,C | empty / empty / B,C |
| Search example reserve | A | A | empty |
| Search LANTERN / literal 100%_proof | B / B | B / B | B / B |
| Search Sweet / Sweet AND Fine | C,B,A / C | B,C,A / B,C | B,C / B,C |
| Search Loved or raw A UUID | empty | empty | empty |
| Palate total/Liked/Loved | 3/1/1 | 3/0/1 | 2/0/0 |
| Palate state/headline | Emerging; Your palate leans Sweet so far. | same | Near-empty; no pattern headline |
| Sweet support / tag order | 3 / honey,caramel | 3 / caramel,honey | 2 / caramel,honey |
| Sweet fraction | Sweet — 1 of 3 Liked · 1 of 3 Loved | Sweet — 0 of 3 Liked · 1 of 3 Loved | not rendered |
| Smoke & Earth support | 1, no fraction | same | 1, no pattern |
| sweet/light/smooth (answered,pole) | (3,low)/(2,null)/(2,high) | same | (2,null)/(2,null)/(1,null) |
| Intensity pattern | You lean Sweet over Dry (3 of 3 answered), only | same | none |

Family discovery order Sweet then Smoke & Earth; per-row membership counts once despite A's two Sweet tags. Zero answered, null absent, midpoint answered/poleless. M0/M1 context `Early signal from 3 pours:`; M2 `2 pours logged · 0 Liked · 0 Loved`. Catalog dates derive logged_at; lower-layer ties use activity DESC/logged DESC/id ASC. The retained native exact-oracles receipt supplies actual `(pours,Liked,Loved)` values `(1,1,0)` → `(2,0,1)` → `(1,0,1)` after restore, edit/new save and delete/cold restart. These observations supply the actual near-empty counts; this optional example does not supersede them.

## Snapshot, restore and applicable update preferences

Compare all 15 fields including id; version1 root `{format:"forgetfuldrinker-backup",version:1,exportedAt,entryCount,entries,meta}`, actual valid exportedAt and authoritative entry order. Only exact-"1" milestone record flag travels. Restore replaces that exact set (absent import removes old flag), clears draft atomically and excludes all device-local/journal keys. The supplemental native cancel/malformed receipt compares whole records and record-owned meta, with only export timestamp excluded; counts alone are not the comparison. Lower-layer invalid cases include wrong format/version/count, malformed fields/UTF8/depth/size, forbidden meta, read/close faults. Preserve post-drain baseline for rollback; throwing COMMIT/failed rollback never implies unchanged.

| Enumerated update state | Exact before/after expectation |
|---|---|
| Entries | Supplemental fresh before/after backups compare two records, all 15 fields and record-owned meta after genuine update; no preexisting dirty-draft update fixture was executed |
| backup_folder_reference + Android grant | Same exact reference privately; role alias/digest publicly; same tree supports established new app backup, not string retention alone |
| backup_auto_configured | Configured-backup status observed after update with the selected folder; no extra raw-meta inspection claim |
| backup_last_timestamp | Internal bookkeeping, not a user-selected preference; prior backup retained, later advance belongs to established new F, not update acceptance |
| taxonomy_versions / first_open_done | Internal boot bookkeeping; no raw before/after equality claim and no new user-selected preference obligation |
| replacement/retention journals | Folder-bound internal authority, excluded from portable meta; broader native recovery qualification remains separate |
| milestone dismissal | Record-owned exact set retained across update; only consented restore replaces it |
| Appearance | Shipped Settings/root layout exposes no persisted appearance selector/key; inapplicable as an app preference, with no invented before/after OS-mode comparison |
| Encryption access | Ordinary app-managed cold read; key never extracted, hashed or logged |

First forced stop BEFORE background snapshot settlement retained previous backup: preserve this original diagnostic alongside later foreground-settled pass. Committed deletion, queue scheduling and provider establishment are distinct. The new settled native snapshot excludes the deleted record; the old independent export is unchanged. No crash/power-loss/fsync/cloud durability claim.

## Retained procedure and receipt interpretation

Procedures describe the evidence oracle and existing ownership contract; they are not a new execution request. Use retained native receipts and qualified lower-layer results. This task performs no device/build/signing/credential/network work. No Play-signing custody claim.

1. Bind exact source/config/native/lock/artifact/cert/package/version and target role/ABI, command/time and fixture manifest. Re-prove owned emulator before every mutation; explicit target every call; no shared ADB lifecycle or real-phone targeting.
2. Existing genuine update uses `adb -s "$STORY85_SERIAL" install -r "$STORY85_CANDIDATE_APK"`, never clear/uninstall. Record expected code10→11, same appId/firstInstallTime, higher updateTime, actual APK identity and all rows/preferences after cold launch; private paths use role aliases.
3. Ordinary UI supplies save/edit/no-op/Keep/Discard/delete, Catalog and Palate observations. Store expected/actual IDs/values and positive assertion counts, not raw private user content or screen-open checks.
4. Actual picker/consent/export/restore uses only owned fictional files. Record full before/after state, all 15 comparisons, meta and snapshot/export hashes. Await provider establishment before stop. Transaction/provider fault injection belongs in existing qualified lower-layer tests, never release-binary instrumentation.
5. AC4 COMBINED: exact candidate APK SQLCipher library; owned populated encrypted DB bytecount>0/no plaintext SQLite header/no known fictional marker; unkeyed SQLite reports SQLITE_NOTADB; ordinary cold candidate launch reads EXACT known fictional rows through its app-managed key. Use only already supported HOST emulator filesystem observation, sanitized result/error class, no raw pages or SecureStore/key retrieval. Non-debuggable release needs no invented run-as access. Never instrument/repackage it. Legacy `run-store-native-arms.sh` N1/N2 / `test-e2e.sh arms` hooks are design references and unsafe for ordinary release acceptance.
6. Register cleanup before creating owned resources; on green/red/interruption await calls/workers, close handles/DB, remove only exact owned cache paths and destroy disposable emulator/data/scratch/driver. Verify absence and untouched unowned targets/old exports; retained vetted receipts/signed pair stay private. Persistent project AVD runners instead use existing every-exit baseline restore. Failed cleanup is named red, never skip-green; emulator stop alone is insufficient.

Receipt: case/AC, actual source/dependency/config/artifact tuple, target role/ABI, actual sanitized command/step/time, fixture hash, exact expected/actual safe values or per-field comparisons, attempted/completed/passed/failed counters and cleanup. Index may supply common provenance. Missing observation null; field-name lists alone do not prove equality. Preserve originals and uncertainty; posthoc judgment is not fresh execution.

## Frozen evidence by role

Exact locations and source-continuity mappings remain in the private ledger. Public-safe role descriptions and immutable SHA-256 values bind these observations. The root independently verified all 14 index-linked files; the native index binds 11 JSON receipts and 3 binaries. Additional receipts supplement it without rewriting original results.

| Evidence role | SHA-256 | Observation / limit |
|---|---|---|
| Native index | `6f2818f49aef3eec37be9f7d7c412f298ee7a1732afc34f423603fbd16b3e035` | Actual original-upload-signed pair, candidate source overlay, artifact lineage and original native results; no Play delivery |
| Original baseline bundle receipt | `0d79e3eb92b72ec57a7a4445c2d1397c6a79a680d3d3dab4369b18b7b8eb8d93` | Source `8ea0ad61c538528c0a41841abe2ab0abc0483d94`, AAB49476fc3… and Hermes36b415ea…; independent ancestry/AAB/certificate proof supplements fresh `buildSource:null` |
| Historical QA APK receipt | `cd2263c467d5bc4cbf03d381af464b9ea7648fe051a3eede2406e0897fa5e383` | Different QA APK/signer; never substituted for authentic baseline APK79a874b5… |
| Original app-config binding | `0f279f962a62e5a3ada78d096a23d1b3c432204f7d5116ce91ec0f877511463d` | Original specification checkpoint and exact versionCode11 config match; no fresh build claim |
| Native exact oracles | `f71f99ee8e1f9673ea19b73a4d3b1c3c83a3886976cfc5e660dd63ab8d000c86` | Actual edit/filter/delete/draft and Palate counts `(1,1,0)`→`(2,0,1)`→`(1,0,1)`; old export preserved, settled backup excludes deletion |
| Supplemental in-place full records | `81e64f8f45488e8c25f072e73d7e11231df18913c35e11bca8c81ccfd891a7aa` | Two fresh app backups code10→11 compare all 15 fields and record-owned meta; only export timestamp excluded; original folder observed before reconfiguration |
| Supplemental restore full state | `ce461157f97695c38aeefa83086e83f3063a34f2939539e831a59b656ae1110e` | Cancel/malformed cold-state equality; valid one-entry restore includes nonempty milestone flag; all 15 fields, only export timestamp excluded |
| Candidate encryption | `8c1db3e14ed6e72b2005dbfc2eb4525fe575c2f277f2d7078a06d0ccc04bac01` | Exact installed APK,57344-byte DB,no header/marker,unkeyed SQLITE_NOTADB,SQLCipher library and ordinary cold known-row read; no verifier key access |
| First native cleanup | `ad5876f621d64e586412ba246d11f2f09eb140efe8b8d24dd1c7656cc4cf7470` | Owned emulator/scratch/database/backup/driver absent; two unrelated emulators retained, physical target never selected |
| Supplemental native cleanup | `326e3be094e17c65d4f99db17f140559e1960e5f9dd8fba9d8608561f57328ad` | Second emulator/both owned scratch directories absent; fixtures removed, physical device never selected |
| Focused fault attribution | `3cf1ef1cc37c78423dbd21a59e30464640cbfdcf811cf1f998817c11c6c14aeb` | Source `881d69facd34ab9afd491adcf1f8b201d901a785`; nine named files,165/165,19 suites,zero failures/skips. Invocation absent; no wrapper command invented |
| Supplemental wrapper membership | `722bc476a6ed255ce96388d174df331f23265aa21e9f17eaf92ea000f80e2cfd` | Same source; exact capped-wrapper argv and six Node files 63/63,zero failures;19 Settings render suites 67/67; both exit0. Resolves earlier named inclusion gaps only |

Supplemental update/cancel/malformed canonical digest is `73e8fbbfd21a60d57e5d13e760d992afdbaec24283330e035c28c5ab7eb98fda`; one-entry valid import/restore digest is `464fcf9992261be14efe03b14ca47761a50cc9e7cecb894325fe600d99e02269`. Equality includes record-owned meta; only export timestamp is excluded. Native transaction fault injection is not claimed.

Focused membership records `scripts/dev/test-unit.sh --filter=mobile --force --` for entry-save-sqlite, draft-discard-behavior, queue, restore-flow.drain, restore-cache-cleanup and manual-export-cleanup files. Its separate `--render --filter=mobile --force --` command enumerates all 19 Settings matrices files. These are retained invocations, not commands executed here. The 165-test attribution names draft-runtime/draft-sqlite, real-save/update SQLite, delete/delete SQLite and restore outcome/security/journey files; it remains distinct from63/67 and does not gain their command provenance. Composed journey and fault results are lower-layer evidence, not native fault injection.

Historical quality 19/19,unit 1241/1241,integration 80 PASS and focused release-gate 169/169 retain their original source attribution. They are not current full-candidate execution. Historical derived/substituted QA index `429dffa4c3a7121b3ffa1473fadf205258054236e1ff50bb2642c1d07a0a0819` and cleanup `0f728126eb1c14f1bcf44d4075d891dc54c0311ea43f4003aa37d702255a68e4` remain historical only. Preserve first pre-settlement interruption and later settled success; no crash/power-loss/fsync/cloud claim.

## Readiness assessment, remaining work and DOX

Independent readiness assessments support the six-AC scope, shipped-state reference and actual-fixture/optional-corpus interpretation. Earlier provisional concerns about full update/restore comparisons, second cleanup and named suite inclusion are addressed only by the corresponding later receipts above. Original assessments remain unchanged. The original preparation issued no formal approval; subsequent independent review and ruling are recorded separately in the machine closeout.

Completed: formal six-role design/table/evidence review, consolidated remediation, independent acceptance, full candidate checks and required post-merge verification. The machine closeout retains the original judgment and execution hashes. The 165-test invocation is not present in its attribution receipt; preserve that provenance limit for review rather than reconstructing it. No extra native/device run is requested. Release/performance/AT/store obligations remain separate and unchanged.

Reuse requires unchanged production/native/config/lock/test/wrapper dependencies and actual execution provenance. Document-only completion preserves binaries; a later affected production/native/config fix invalidates its dependent evidence and requires a new signed candidate where relevant. No blanket borrowed8.3/8.4/QA pass. Tests run by this task: none. Existing truncated wrappers govern parent-owned checks with positive authoritative counts and no hidden skips.

All six P0 scenario groups remain required; no additional acceptance threshold or retroactive fixture requirement is introduced. Final AC and NFR/release judgments remain independent. The old draft estimate P0~3–8person-hours (~0.5–2working days),P1/P2/P3 zero assigned was a planning estimate, not remaining execution time or spend authorization.

DOX pass: root AGENTS owns these existing evidence paths; no intervening child contract. Root and Child DOX Index remain unchanged because this applies established contracts without a new durable workflow, permission, preference or boundary. Parent owns lifecycle; this task commits only the five approved paths, retaining the exact versionCode11 overlay.
