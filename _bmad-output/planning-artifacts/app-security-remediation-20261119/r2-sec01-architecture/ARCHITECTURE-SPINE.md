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

Unapproved correction at HEAD `d7706262bc702894118e43fce9096a45913015a3`, tree `ee43be3eea8bb793e95cd594c0dfcddba2d152f0`, addressing batch6 RDY01–03. SEC-01 remains audit HIGH/local MEDIUM. No implementation, tests, dependency admission, native qualification or independent approval is established here.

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

Root DOX and committed parent `../SPEC.md` R2-AC1–5 govern. `../backup-restore-integrity.md` AD-1–3 and current R1 addenda remain unchanged for writer/recovery consumers; its prospective R3 AD-4–6 are outside this slice. Preserve version-1 producer envelope, stored facts, single writer/FIFO, confirmation and existing errors/copy. Only the frozen failed sibling plan was read to identify contradictions; its author must derive the correction from these frozen architecture artifacts. **Schedule S1 in `transport-validation-state-table.md` is the shared resource authority**, including counts, issue bounds, runtime and measurement; no competing plan constants. The approved a+c [evidence amendment](../r2-sec01-resolution.md) changes only size/partition case selection and definitions-only SDK preload. Original one-byte-B remains FAILED/unqualified; no original-S1/all-partition timing claim. Production decisions and every other obligation remain unchanged.

## Invariants and rules

### AD-1 — Byte admission owns the handle

- **Binds:** R2-AC1; native read in `restore-flow.ts`.
- **Prevents:** eager whole-file allocation and trusting provider metadata as an allocation bound.
- **Rule:** B = 33,554,432 bytes; C = 65,536 bytes. Construct `File`, inspect advisory size, then `open(FileMode.ReadOnly)` explicitly. Never use `File.text()`, `bytes()`, `arrayBuffer()` or writable default mode for this import. Read requests never exceed C or remaining B+1. Actual returned bytes, including a one-byte sentinel at B, decide admission. Accumulate short reads without treating them as EOF. At most one owned handle; close once in `finally` on every acquired-handle exit. Decode/gate requires successful close. Never delete the input or change picker/cache policy.

### AD-2 — Separate transport admission from decode and parse

- **Binds:** R2-AC1/2/5; transport and pure validator.
- **Prevents:** decode before byte proof, recursive parse of hostile nesting, and a string-only alternate bypass.
- **Rule:** EOF, actual bytes ≤ B and successful close precede strict UTF8 decoding in C-sized chunks plus final flush. Use the installed Expo decoder with `fatal: true, ignoreBOM: true`: preserve a leading U+FEFF, so native-byte and direct-string paths both reject it as generic invalid JSON; never strip/trim it. Preserve U+FEFF inside producer strings verbatim. Assemble text once. The public string validator independently performs saturating UTF8 byte counting without a full encoded copy, then iterative quote/escape-aware depth scanning. **D = 4**, root container depth 1: serializer root → entries → row → flavor array. Reject opening depth 5 (including depth-9 inputs) before `JSON.parse`; brackets in strings do not count. Parse once only after resource admission, without a recursive untrusted-object walk. Decode/depth failures encounter an already-closed handle and never close again.

### AD-3 — One failure, bounded work

- **Binds:** R2-AC2/5; envelope, entry, flavor and metadata admission.
- **Prevents:** large issue trees, schema clones and traversing invalid children after rejection.
- **Rule:** fixed-shape admission and iterative fail-fast rows/tags replace whole-envelope recursive `safeParse`. Container/cardinality and primitive checks precede children; unknown/surplus keys stop bounded enumeration, without explicit attacker-sized key arrays. Preserve scalar predicates. Scalar-only Zod may produce **≤32 transient issues in one call**; no aggregate row/record/array schema, formatting or retained issue list. Dispose before the next scalar; retain **one existing fixed outward reason**, never private input/path diagnostics or a second full validated graph. S1 defines and preserves both ceilings: **V ≤ 64 + 32E + F + K** validation visits and **W ≤ 16(B + E + F + 1)** total own counted work. Delegated decoder/join/parser/enumerator allocations require authoritative peak observation too. No new field/tag caps.

### AD-4 — Preserve producer and error compatibility [ADOPTED]

- **Binds:** R2-AC2/3; serializer, validator and flow.
- **Prevents:** denial of recovery from new field/tag caps or changed snapshot semantics.
- **Rule:** resource-first precedence is byte/strict-decode/depth admission → parse/root-object admission → present unsupported version → key/order/row semantics. Resource, malformed JSON and missing-version failures use the existing generic reason. An admitted parseable object with version 2 retains the existing version reason even with wrong keys or rows; version 2 plus excessive depth is generic before parse. Preserve fixed root order, version-1/count/unique-ID/vocabulary/date/meta gates and bounded-field limits. `name_override`, `notes`, `price_paid` remain uncapped/verbatim; flavor count uncapped, existing per-ID 128 bound retained; unknown nonblank types and unknown/custom/retired IDs survive. No normalization/truncation/format change. Empty snapshots valid; over-B producer files may reject without universal-recoverability claims.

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

Installed declarations control: `build/File.types.d.ts:49–85` and `build/internal/NativeFileSystem.types.d.ts:199–222` expose explicit read-only mode, synchronous bounded reads/close and nullable handle metadata. Installed Expo `src/winter/TextDecoder.ts:324–345,362–425` supports fatal/stream/ignoreBOM; bounded chunks constrain its number-array copies, and `ignoreBOM: true` preserves rather than discards U+FEFF. Android `FileSystemFile.kt:128–133` uses bufferedReader; `restore-decisions.ts:371–392` passes text straight to parse then checks version. These are source observations, not executed native qualification. Conditional Zod admission remains separate.

Current seams: `restore-flow.ts:173–175,225–250` eager text read/late guard/count; `restore-decisions.ts:218–300,348–435` recursive schema and current predicates; `serializer.ts:97–126` producer; `data/restore-replace.ts` unchanged persistence; `restore-sqlite.test.helpers.ts` real migrated SQLite/DraftRuntime harness. Companion defines transition/proof details.

## Pending approval and deferred scope

- Independent rubric walker plus both configured lenses (technology reality-check; adversarial independently compliant implementations), security/privacy, data integrity and compatibility/resource scrutiny remain pending. No independent review was performed.
- S1 selects current 060-dev Linux/x64, Node 24.18.0/V8 13.6.233.17-node.50 and one fresh child per case. Kernel lifetime high-water `process.resourceUsage().maxRSS` covers synchronous peaks ([exact runtime API](https://nodejs.org/download/release/v24.18.0/docs/api/process.html#processresourceusage)). **Explicit replacement:** prior 384 MiB incremental peak-JS-heap proposal becomes **384 MiB incremental peak total RSS**; the prior 512 MiB incremental RSS outer ceiling and 5,000 ms processing limit remain. Sampled heap/external are diagnostic, never proof of peak heap. S1 binds baseline/measurement/cleanup and failure rules before ATDD. Feasibility and all measurements remain unproved/null; no ceiling is silently relaxed.
- Native synchronous read/close may stall and cannot be forcibly aborted through these APIs. Cooperative checkpoints cannot prove a hard native-call wall bound. Native/provider and runtime memory qualification remain pending; stop short of an absolute device guarantee.
- Independent readiness must bind this spine, companion and fresh sibling plan hashes before ATDD. R1 repair/approval, R3–R5, cache policy, other operating/deployment dimensions, presentations and handoffs remain outside this feature slice.
