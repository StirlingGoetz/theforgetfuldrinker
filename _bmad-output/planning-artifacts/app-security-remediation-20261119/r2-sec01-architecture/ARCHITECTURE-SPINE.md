---
name: R2 SEC-01 hostile restore admission
type: architecture-spine
purpose: build-substrate
altitude: feature
paradigm: ports-and-adapters with staged read-only admission
scope: story8.102 R2 SEC-01 only
status: draft
created: 2026-11-19
updated: 2026-11-19
binds: [R2-AC1, R2-AC2, R2-AC3, R2-AC4, R2-AC5]
sources: []
companions: [transport-validation-state-table.md]
---

# R2 restore admission spine

Unapproved build substrate at HEAD `1ac15f85b04ddd6d960e81888c3737f9e3503275`, tree `b1d9e78d06a4f4c98cc067533bfbf5dc4c6e2a79`. SEC-01 remains audit HIGH/local MEDIUM. No implementation, tests, dependency admission, native qualification or release assurance is established here.

## Design paradigm

Transport owns its read-only handle; pure admission owns bounded parsing/validation; the existing flow alone owns confirmation and subsequent persistence. Dependencies point toward pure decisions, never from validation toward store or draft machinery.

```mermaid
flowchart LR
  P[Existing picker] --> T[Bounded read-only transport]
  T --> U[Byte admission and handle close]
  U --> D[Strict chunked UTF8 decode]
  D --> V[Depth scan then parse then fail-fast validation]
  V --> G[Existing queued count read and confirmation gate]
  G --> C[Explicit confirm only]
  C --> R[Existing restore and R1 writer consumers]
```

## Inherited constraints

Root DOX and committed parent `../SPEC.md` R2-AC1–5 govern. `../backup-restore-integrity.md` AD-1–3 and current R1 addenda remain unchanged for writer/recovery consumers; its prospective R3 AD-4–6 are outside this slice. Preserve version-1 producer envelope, stored facts, single writer/FIFO, confirmation and existing errors/copy. The expected fresh sibling plan is `../r2-sec01-plan/SPEC.md` with `.memlog.md`; neither unfinished sibling artifact was read or approved by this author.

## Invariants and rules

### AD-1 — Byte admission owns the handle

- **Binds:** R2-AC1; native read in `restore-flow.ts`.
- **Prevents:** eager whole-file allocation and trusting provider metadata as an allocation bound.
- **Rule:** B = 33,554,432 bytes; C = 65,536 bytes. Construct `File`, inspect advisory size, then `open(FileMode.ReadOnly)` explicitly. Never use `File.text()`, `bytes()`, `arrayBuffer()` or writable default mode for this import. Read requests never exceed C or remaining B+1. Actual returned bytes, including a one-byte sentinel at B, decide admission. Accumulate short reads without treating them as EOF. At most one owned handle; close once in `finally` on every acquired-handle exit. Decode/gate requires successful close. Never delete the input or change picker/cache policy.

### AD-2 — Separate transport admission from decode and parse

- **Binds:** R2-AC1/2/5; transport and pure validator.
- **Prevents:** decode before byte proof, recursive parse of hostile nesting, and a string-only alternate bypass.
- **Rule:** after EOF, actual bytes ≤ B and handle closure, strictly decode UTF8 in C-sized chunks and flush the decoder; reject malformed/truncated UTF8. Assemble decoded text once. The existing public string validator independently performs allocation-free, saturating UTF8 byte counting, then an iterative quote/escape-aware container-depth scan; root depth is 1, producer maximum is 4. Reject the opening of depth 5 before `JSON.parse`. Call `JSON.parse` once only after these gates. Braces inside strings do not affect depth. No recursive untrusted-object traversal.

### AD-3 — One failure, bounded work

- **Binds:** R2-AC2/5; envelope, entry, flavor and metadata admission.
- **Prevents:** large issue trees, schema clones and traversing invalid children after rejection.
- **Rule:** replace hostile whole-envelope recursive `safeParse` with fixed-shape checks and iterative early-return validation. Check container type/cardinality before children; check each field type before value work. Stop on the first failed field/tag/entry; retain at most one fixed reason, no payload/path-derived diagnostics. Enumerate at most the allowed key count plus one before refusing unknown/surplus keys; do not allocate attacker-sized key arrays. Preserve all existing scalar predicates. Own byte/character work is linear in B; validation visits ≤ 64 + 32E + F + K for E entries, F flavor elements and K allowed meta keys. No additional flavor-count or free-text budget is introduced. No full second validated graph is cloned.

### AD-4 — Preserve producer and error compatibility [ADOPTED]

- **Binds:** R2-AC2/3; serializer, validator and flow.
- **Prevents:** denial of recovery from new field/tag caps or changed snapshot semantics.
- **Rule:** preserve fixed root key order, version-1/count/unique-ID/vocabulary/date/meta gates and current bounded-field limits. After resource admission, unsupported present versions retain existing version-reason precedence; resource/UTF8/depth failures use the existing generic reason. `name_override`, `notes`, `price_paid` stay field-uncapped and verbatim; flavor count stays uncapped, per-ID existing 128 limit remains, unknown/custom/retired IDs survive. Never truncate, normalize or change producer bytes. Empty snapshots remain valid. Producer files exceeding B may reject; B is a transport policy, not an assertion that every possible backup fits.

### AD-5 — Admission cannot authorize persistence [ADOPTED]

- **Binds:** R2-AC2/5; `pickAndValidate`, held snapshot, gate and existing confirm.
- **Prevents:** rejected input, canceled gate or an obsolete held snapshot causing record/draft changes.
- **Rule:** before successful admission, no DB/draft/meta/provider writes, writer drain, backup bookkeeping or discard. Invalid/read-failed attempts clear held snapshot authority; picker cancellation retains existing silent behavior. Gate cancellation is zero-write. Successful validation permits only the existing queued count READ and gate composition. Only existing explicit confirm enters the unchanged restore path. Real-state proofs include pending draft delivery and a valid-gate → invalid-attempt → confirm-refusal sequence. No R3 outcome, flag atomicity or draft protocol repair is authorized.

### AD-6 — Dependency mitigation has a separate admission boundary [ADOPTED]

- **Binds:** R2-AC4; future dependency owner.
- **Prevents:** treating local bounds or a published patched version as graph admission/security clearance.
- **Rule:** Zod 4.6.5 → 4.6.6 only after Project 017 exact registry, graph and release-age admission, with candidate-bound lock/security receipt/OpenVEX evidence under root/security DOX. Otherwise retain the graph and explicitly unresolved GHSA-mrhx-c7xc-m3w5 gap while implementing fail-fast bounds. No suppression, broad upgrade or whole-app assurance follows. No dependency command ran in this planning phase.

## Stack seed and source bearings

| Name | Version |
| --- | --- |
| expo-file-system | 57.0.2 installed and tracked |
| expo-document-picker | 57.0.2 tracked; picker policy unchanged |
| Expo | 57.0.12 installed |
| Zod | 4.6.5 tracked/installed; 4.6.6 admission unresolved |

Local declarations control: installed `build/File.d.ts`, `build/internal/NativeFileSystem.types.d.ts:198–222`, `build/File.types.d.ts:48–85`. They expose read-only mode, synchronous `readBytes(length): Uint8Array`, `close(): void`, File size number (0 may mean unreadable), handle size/offset nullable. Expo's installed `src/winter/TextDecoder.ts` supports fatal/stream decoding but copies bytes into number arrays: use bounded decode chunks. Official [FileSystem docs](https://docs.expo.dev/versions/latest/sdk/filesystem/) were checked; current SDK 58 examples do not override installed SDK 57 types. [GitHub advisory](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5) lists affected versions below 4.6.6 and patched 4.6.6; this is not registry/graph admission.

Current seams: `restore-flow.ts:173–175,225–250` eager text read/late guard/count; `restore-decisions.ts:218–300,348–435` recursive schema and current predicates; `serializer.ts:97–126` producer; `data/restore-replace.ts` unchanged persistence; `restore-sqlite.test.helpers.ts` real migrated SQLite/DraftRuntime harness. Companion defines transition/proof details.

## Pending approval and deferred scope

- Independent rubric walker plus both configured lenses (technology reality-check; adversarial independently compliant implementations), security/privacy, data integrity and compatibility/resource scrutiny remain pending. No independent review was performed.
- Proposed core-processing limit: 5,000 ms/case and incremental peak RSS ≤ 512 MiB in an isolated frozen host/runtime. Exact test design must approve these numbers before ATDD. Observed timing/heap/RSS are null. A violation requires allocation/parser improvement and renewed approval, never tighter free-text/flavor caps.
- Native synchronous read/close may stall and cannot be forcibly aborted through these APIs. Cooperative checkpoints cannot prove a hard native-call wall bound. Native/provider and runtime memory qualification remain pending; stop short of an absolute device guarantee.
- Independent readiness must bind this spine, companion and fresh sibling plan hashes before ATDD. R1 repair/approval, R3–R5, cache policy, other operating/deployment dimensions, presentations and handoffs remain outside this feature slice.
