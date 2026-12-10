# Test design: dependency-high-dec09

Status: planned; no ATDD scaffold, target-runtime execution or validation success is claimed.

Requirements: [maintenance spec](../../implementation-artifacts/dependency-high-dec09.md), AC1–AC9. Source baseline: `7d189d7c0d1328e8cb7b8c4335af84032b701e60`. Apply the installed test-design skill's analytical context, risk, coverage and evidence steps through the assigned unattended story-delta adapter. Preserve this exact freeform identity and assigned output paths. All artifact authentication is complete and reused; installed behavior remains pending.

## Risk and testability

Scores below are planning judgments: probability 1 unlikely / 2 possible / 3 likely; impact 1 minor / 2 degraded / 3 critical. Score = probability × impact; **6+ requires mitigation**. Every row is grounded in accepted readiness or the pinned root/security contracts, not a new finding. All mitigations remain planned.

| Risk ID / category | Evidence-backed concern | P × I | Mitigation owner and deadline |
| --- | --- | --- | --- |
| R-001 SEC | Target resolution alone does not prove every actual requester/peer changed; readiness identifies the ws-tunnel peer and retained vulnerable Zod 3/minimatch 10. | 2 × 3 = **6** | HOST + implementation: exact graph and installed path/version census before candidate freeze; preserve residual triage. |
| R-002 TECH | node-forge changes ASN.1/PEM/RSA/X.509 internals used by Expo; ordinary requester execution is unproved. | 2 × 3 = **6** | ATDD/dev: real-requester valid crypto roundtrips before broader tests. |
| R-003 TECH | ws callers use different major APIs; glob consumes Minimatch internals and PostCSS consumes synchronous maps. | 2 × 2 = 4 | ATDD/dev: actual caller boundary checks before freeze. |
| R-004 DATA | Both direct Zod pins validate app data; current R2 restore avoids aggregate Zod parsing and retains its own resource/issue obligations. | 2 × 3 = **6** | Dev + test-quality reviewer: valid schema/taxonomy/backup roundtrips and unchanged restore-contract proof before acceptance. |
| R-005 TECH | compression changes middleware code and adds an existing destroy 1.2.0 edge; package admission does not prove HTTP behavior. | 2 × 2 = 4 | ATDD/dev: decoded responses and negotiation through Expo's resolved module before freeze. |
| R-006 SEC | Current source-security assertions bind the image-size receipt as current lock authority; blindly editing history would erase provenance. | 2 × 3 = **6** | Implementation + security reviewer: additive current bridge, immutable historical census and exact unchanged-source dependency proof before acceptance. |
| R-007 OPS | Both live tests pin full lock bytes; notices and root/security current contracts must follow HOST's actual graph. | 2 × 2 = 4 | Implementation + HOST: actual digest receipt, both fences, notice freshness and DOX before freeze. |
| R-008 SEC/OPS | Crypto/loopback/file fixtures create resources; project requires every-exit cleanup and no secrets in logs/artifacts. | 2 × 3 = **6** | ATDD/dev + test-quality reviewer: own resources before creation, reap/close/delete on all exits; named cleanup failure before acceptance. |

No new product persistence/concurrency behavior, schema or lifecycle is introduced: a new product state-transition table is **N/A**, supported by the dependency-only scope and unchanged application algorithms. Existing tables still govern. A newly necessary product change requires parent assessment before scaffolding/coding. Test cleanup includes sockets and timers without redesigning product concurrency.

## Layer 1: acceptance tests frozen before implementation

Priority means impact and workaround availability, not execution timing. P0 covers security/data/evidence integrity without a safe workaround; P1 covers material caller compatibility. Target 100% of planned ACs and required P0/P1 scenarios; no percentage waiver. Integration tests are the lowest useful level for requester/module boundaries; static assertions inspect real graph/evidence bytes. The scenario groups below are planned, not executed counts.

| ID / AC | Priority / risk link | Level and planned acceptance oracle |
| --- | --- | --- |
| A01 / AC1 | P0 / R-001 | Static + installed integration: exact eight-version matrix, both direct Zod pins, every requester resolution, ws-tunnel peer 8.23.0 and deterministic propagated snapshot labels; no superseded target orphan or unexplained graph delta. |
| A02 / AC2 | P0 / R-001,R-006 | Static: exact 10080 hold, explicit empty exclusions, esbuild-only builds, preserved unrelated policy/versions and both patch hashes; retain minimatch 3/10, brace 5 and Zod 3 requester edges. |
| A03 / AC3 | P0 / R-002,R-008 | Caller integration: BOTH Expo requesters resolve forge 1.4.4; generate fictional keys, PEM roundtrip, self-signed digitalSignature/codeSigning certificate validation, SHA256 UTF-8 manifest sign/verify, CSR PEM/verify, development certificate/project OID and CN/O/OU parsing. Preserve offline/no-certificate behavior with injected isolated paths. |
| A04 / AC4 | P1 / R-003,R-008 | Caller integration: Metro 7.x Server and Expo 8.x WebSocketServer ordinary loopback exchange, text/binary send, upgrade and normal ping/pong; jsdom ordinary client exchange. No flood, shared server or shared lifecycle. |
| A05 / AC4 | P1 / R-003 | Unit + caller integration: ordinary alternatives/numeric/escaped brace expansion through minimatch 3 with nobrace; glob 14 named Minimatch/set/globParts and normal dot/ignore/nocase/nobrace traversal in a fictional owned tree; unchanged minimatch 3/10 versions/callers. Avoid duplicating the same pure matching oracle at multiple levels. |
| A06 / AC4 | P1 / R-003 | Caller integration: synchronous SourceMapGenerator/Consumer addMapping/source content and PostCSS ordinary CSS map composition/output; prove both PostCSS and Tailwind requester resolution to 1.2.2. |
| A07 / AC5 | P0 / R-004 | Validation/mobile integration + type checks: valid taxonomy/schema parsing and inferred types with direct 4.6.6 resolution in both importers; ordinary serializer→restore accepted snapshot preserves null/zero, custom/retired IDs and stored facts. Preserve current bounded restore algorithm/issue-allocation obligations by exact source/input reuse proof; no new malformed/stress fixtures. |
| A08 / AC6 | P1 / R-005,R-008 | HTTP middleware integration: normal gzip negotiation and decoding, matching fictional body/status/content-type, Vary/encoding/length semantics, identity/no-Accept-Encoding and ordinary small/noncompressible body behavior. Confirm compression 1.8.2→destroy 1.2.0 plus the unchanged prior destroy edge; clean every HTTP/transform resource. |
| A09 / AC7 | P0 / R-006 | Static evidence integration: actual current lock/policy/patch hashes through the new receipt/bridge; previous receipt census still present/hash-equal; unchanged OpenVEX statements/timestamps/historicalProvenance/qualification and metadata-only advance from v18. Keep official image-specific advisory assertions at immutable source. |
| A10 / AC8 | P0 / R-006,R-007 | Mobile Node + render fences: both existing full-byte lock assertions use HOST-generated digest bound by new receipt; navigation nonempty guard and all original assertions remain. Never calculate a planned digest or relax equality to selected YAML fields. |
| A11 / AC9 | P0 / R-007 | Generated/static integration: graph notice freshness, upstream supplied license/attribution and node-forge selection, native section preservation; root/security DOX/current bridge and all historical contracts coherent. Independent reviews cover final frozen source. |
| A12 / AC3,4,6,9 | P0 / R-008 | Harness ownership evidence: invocation-owned ephemeral keys, scratch files, servers, clients, sockets, streams, timers and children cleaned after green/red/INT/TERM/HUP; cleanup failure is named red. Any allowed termination probe wraps only ordinary fixtures. No material key or account/cache output. |

The next fresh ATDD leaf owns scaffold implementation and an actual capped execution. Record expected RED names/counts and baseline source/input hashes before DEV; unexecuted committed scaffolds never count as frozen proof. Static graph assertions may fail on baseline as expected; ordinary runtime behavior may already pass and must not be forced red.

## Layer 2: developer exploration and integration

Use a separate diagnostic suite for narrow caller variations uncovered during implementation, retaining A01–A12 names/oracles and documenting any approved amendment. Explore normal PEM/certificate formats actually used by Expo, ordinary ws message/close sequences, map roundtrips, glob option combinations, valid Zod inferred-type consumers and compression identity/gzip responses. Resolve installed declarations first. Add no exploit, malformed historical body, hostile depth/size/complexity or target-runtime execution to the design phase. New authentication or broad source/security review is unnecessary.

Every test resource has one invocation owner registered before creation. Close/reap children and servers, clear timers, destroy owned streams/sockets, restore mutated environment/module state and remove only exact owned scratch. Keep keys in memory where possible; any key files are private ephemeral files deleted on every exit. Cleanup failures fail the run; do not skip-green or mask the original failure.

## Execution, NFR evidence and candidate freeze

Run cheap structure/size/scope checks first, then A01/A02 policy/graph checks, node-forge FIRST ordinary checks, remaining focused caller checks and source-security/current-bridge tests. HOST generates and authenticates the actual final lock installation; admission signatures/age are already proven and are not rerun. Record executed source/runtime, command, input/tool/patch hashes, full retained log, authoritative positive test/task counts and cleanup outcome. Unknown observations stay null. These are candidate prerequisites, not results of this design.

Planned capped commands, from the owned checkout; the maintenance wrapper is a **future scaffold**, not an existing executed file:

```bash
source scripts/dev/lib-filter.sh
run_capped maintenance-ordinary -- bash scripts/tests/test-dependency-high-dec09.sh
run_capped source-security -- bash scripts/tests/test-source-security.sh
run_capped supply-chain-ratchet -- bash scripts/tests/test-supply-chain-ratchet.sh
scripts/dev/test-unit.sh --filter=@forgetfuldrinker/validation
scripts/dev/test-unit.sh --filter=mobile
scripts/dev/test-unit.sh --render --filter=mobile
run_capped notice-freshness -- node scripts/dev/generate-mobile-third-party-notices.mjs --check
```

After focused checks, freeze the complete source/lock/patch/tool candidate. HOST schedules canonical quality/unit/integration through established capped wrappers and final-lock supply-chain verification; the ordinary-only lane never substitutes for full integration. Preserve default source-security's ordinary/frozen-source/structural/history checks and its unchanged 24 Metro cases; never enable `--historical-malformed`. Reuse Metro/image execution only after independent actual path/hash dependency proof; changed ws peer labels alone are not changed Metro/image source. If any other suite dependency changed, revalidate that affected proof. Prior green counts never become current-candidate counts. On red retain failing names, expected/received, last 35 trace lines and counters; insufficient diagnosis uses VERBOSE on the same wrapper.

| Area | Applicability and planned evidence |
| --- | --- |
| Security / maintainability | Exact approved graph/policy, immutable receipts, current bridge/fences, notice freshness, self-cleaning and zero secret exposure; R-001,R-002,R-006,R-007,R-008. Artifact admission is reused; final installed supply-chain verification remains HOST-owned. |
| Reliability / data preservation | Real requester ordinary results and valid Zod/backup roundtrip; R-003,R-004,R-005. Existing restore resource thresholds/issue-allocation obligations stay unchanged; run only authorized positive scenarios or prove exact dependency-based receipt reuse. Missing proof remains pending, not waived. |
| Browser/device expensive matrix | Decide once on frozen candidate. No UI/copy/native source or framework/SDK changes; new browser, AT, physical-device or APK matrix is not required by this maintenance delta. Retained native/ARM/signed-artifact claims keep original source identity. A later candidate-build/release reconciliation is separate; no device work is authorized here. |
| Performance/release | No new benchmark or stress target; absent target-runtime timings remain UNKNOWN. Keep RQ-4.1 and interactive ARM `<2000 ms` release requirements and prior evidence unchanged; ordinary host checks make no performance/release claim. |
| CI / timing | Actions remain disabled; perform local PR-candidate checks. No nightly/weekly schedule is added. Expensive checks run after freeze with targeted revalidation on dependency changes. Planning duration is unknown until scaffold/install evidence; no fabricated time or success estimate. |

## Required independent review and exit

No review roster is open or frozen by this design. At the exact final candidate, freeze the complete canonical **five independent slots**, each with a fresh actual worker binding and qualified route:

| Slot | Qualified route | Required obligations |
| --- | --- | --- |
| code/acceptance | primary-high Sol/high | Code correctness, AC fulfillment, architecture/scope boundaries, implementation DOX and unchanged product behavior. |
| requester/sharedAPI | primary-high Sol/high | Actual requester/peer resolution, shared API compatibility, mobile/toolchain behavior and unchanged Metro/image actual-path/source-hash dependency proof. |
| security/privacy | primary-high Sol/high | Supply-chain/policy/patch integrity, secrets/privacy, immutable history/current receipt/OpenVEX bridge, license selections and supplied notice/attribution preservation. |
| testquality | Terra/high | Appropriate test levels, ordinary fixtures, meaningful oracles, every-exit self-cleaning, resource ownership and truthful positive execution counts. |
| traceability | Luna/medium | Complete AC/risk/evidence mapping, notice freshness/native-section preservation, scope/toolchain proof coverage, immutable source/qualification provenance, current fences/bridge and verification gaps. |

These five slots retain every substantive scope, toolchain, notices and provenance obligation; they do not require extra specialist agents. The parent supplies each exact candidate/worker-bound generated schema and validates packets before persistence/submission, preserving source, route and evidence provenance. This design performs no review or delegation. Release ruling remains a separate parent-owned phase.

Accept only when every AC has its planned proof, required positive counts are present, high-risk mitigations are complete, all story-introduced HIGH/MEDIUM and consequence-blocking LOW findings are resolved, all required reviews/ruling are complete, and HOST's final verification and post-merge obligations are satisfied. Missing prerequisites, skipped/zero-work/partial runs and cleanup failures stay named red/pending. No broad advisory-closure, exploit-validation, scanner, native, signing or release claim follows. This design leaves root/security DOX unchanged intentionally: it adds planning artifacts only; their actual graph/current-authority updates are AC9 implementation work.
