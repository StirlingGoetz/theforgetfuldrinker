# Edited Notes keyboard verification — 2026-10-23

Status: verification complete. The independent merge ruling and post-merge receipts are recorded separately in the local evidence store. Scope: the [frozen Android keyboard repair](../implementation-artifacts/spec-fix-edit-notes-keyboard.md), without a numeric story or sprint-status change.

Product candidate: `cc1283e2ef2a63118a071a110755076620a39db9`; base: `5308aa5165077221e5a159b4343380ac8369cb1b`. This documentation closeout does not change product bytes.

| Check | Result | Authoritative totals |
| --- | --- | --- |
| Final quality | Pass | 19 tasks, zero cached |
| Final workspace Node | Pass | 855 tests |
| Final mobile render | Pass | 81 suites / 675 tests / 1 task |
| Final integration | Pass | 73 scripts |
| Owned-AVD smoke, reused | Pass | 1 arm / 7 assertions |

Evidence store: common Git directory `implementation-loop-015/freeform-fix-edit-notes-keyboard-20261022/` (locally `/workspace/.git/implementation-loop-015/freeform-fix-edit-notes-keyboard-20261022/`). It is local control evidence, not a portable tracked attachment. `final-validation-receipt.json` binds the four final automated lanes to the candidate; all four referenced log SHA-256 values were checked during closeout. Original executed RED (18 tests, 3 intended failures) and focused GREEN (2 suites / 18 tests) remain in `atdd-red-receipt.json` and `implementation-green-receipt.json`, with their original source provenance and historical totals.

`native-avd-receipt.json` records owned `Pixel_9_Pro_XL_015` identity checks and six synthetic lines/caret plus Save above the keyboard; dismissal, scroll and keyboard reopen retain exact text. Saving the synthetic AVD fixture returns exact notes in freshly read Detail and Edit. This device evidence and smoke executed at `e51f303b7d5a4a51ebeb16f486fd465767d9ecad`; `source-equivalence.json` proves unchanged edit source, both test files and listed native/dependency inputs at the candidate after the independent settings fix. Reuse is not fresh execution at the candidate.

`native-phone-receipt.json` records a freshly identified physical Pixel 9 Pro XL / Android 17: six unsaved synthetic lines/caret and Save visible above the keyboard; dismissal, scroll/reopen and Keep preserve text; Discard exits. A fresh Edit read matches the original private note. Save invocations: **0**; original note preserved; no reset, force-stop or phone-settings change. Raw UI/XML, private notes and private-note hashes were not retained. The physical phone validates unsaved typing and cancellation; real Save/reopen is proven by the owned-AVD synthetic fixture and existing migrated SQLite coverage. The plan's earlier all-paths-on-both-targets wording is reconciled to this data-preserving split without changing frozen intent.

APK: 149,926,320 bytes; SHA-256 `62c0b496310895800336f3aa17d4c92a465eab877a87cc8fc44dd396fe6eb3a8`; native ABIs `arm64-v8a` and `x86_64`. Native build source remains `9fc78ddaa079e084b1f51ee9ba6b447a99cf119d`, with unchanged native inputs proven in `source-equivalence.json`. Debug JavaScript is served live from the candidate checkout; the phone receipt records Metro PID `2056519` and normal app Reload. `native-phone-source-binding.json` binds the current phone receipt/capture hashes, unchanged edit-source hash and resumed Metro process to the candidate; those receipt/capture hashes were checked during closeout. The equivalence receipt intentionally retains its historical process observation. The final-validation receipt's phone-pending field is an earlier snapshot superseded by the completed phone receipt/binding; no rerun is implied.

Earlier `code-r1.packet.json` and `trace-r1.packet.json` report clean at their recorded snapshot. `test-r1.packet.json` identifies missing native acceptance evidence; the AVD and completed phone receipts now supply that evidence. Fresh independent `test-r2.packet.json` closes that native-evidence finding with no remaining findings. The final merge decision is recorded separately in the local ruling packet.

Limits: smoke cold start was 5,668 ms, diagnostic only. No representative ARM performance or publish qualification is claimed; RQ-4.1 remains unchanged. Broader historical rotation/background, native assistive-technology/spoken-output and iOS device obligations remain pending; component coverage and this narrow Android run do not satisfy them. GitHub Actions remain paused. No test reruns occurred during documentation closeout.

DOX pass: root `AGENTS.md` already states the full-form keyboard avoidance and auto-height Save contracts. It is intentionally unchanged because this closeout records verification evidence without changing durable behavior, ownership or workflow. No applicable child contract or child index requires an update.
