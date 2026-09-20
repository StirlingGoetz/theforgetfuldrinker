# Story 6.2 ATDD checklist — Locked Payload Composition (DEV closeout record)

Story spec: `_bmad-output/implementation-artifacts/6-2-locked-payload-composition.md` (sha256 at dispatch `894869731fe513fd0cd50b07fff542f52709c4eb5d9b430da68660acde1e26f4`) ·
Test brief: `_bmad-output/test-artifacts/test-design/test-design-story-6-2-locked-payload-composition.md` (`07d9080192d8e0d11f0f519c1ff0d6c8d77b0e2f8ac7544896666b7f93d874f2`) ·
Red receipts: `_bmad-output/test-artifacts/atdd-red-evidence-6-2/` (TEA, untouched).

## Corrections log (record-only; never silent)

1. **U02-2 story-example correction (orchestrator ruling, applied by DEV).** The story file's Dev Notes §Payload anatomy find-similar `named` and `unnamed-with-tags` examples paired `{type}`="Scotch(s)" with `{category}`="Islay single malt" — impossible under the binding D4/D6 one-fill rule. Corrected to "(Islay Scotch)" with an inline correction note; no frozen template byte contains "single malt". Story file sha256 changed `89486973…` → recorded at commit.
2. **SC-01 — domain scaffold U02-3 second arm fixture.** The fixture carried `distillery: "Ardbeg"` (a PRESENT fact under OQ-9) while the arm's own message describes "no identity facts at all"; sibling arms U02-4/U03-1 prove single-fact buy calls compose. Corrected the fixture to whitespace-only facts (absence per OQ-9); the TypeError expectation is unchanged.
3. **SC-02 — domain scaffold U03-3 planted-teeth bytes.** The planted poison bytes ("LEAK-MARKER-CELL"/"LEAK-MARKER-TAG") intersect no `MARKERS` class, so the tooth could never fire. Corrected the injected poison to carry marker-class bytes (`http://teeth.example` / `www.teeth.example`); the arm's intent (an options-channel leak must surface and FAIL the gate) is unchanged.
4. **SC-03 — domain scaffold U04-1 friend bytes.** A degenerate verdict-only entry is UNNAMED, so D5's per-verdict date-join intro applies (U01-4 pins that shape). The original expected bytes ("I loved this Other:") omitted the date join. Corrected to the date-join bytes ("I loved this Other, logged 30 Jul 2026." / Disliked analogue); the arm's intent (type fill, no generic word invented) is unchanged.
5. **SC-04 — render scaffold C01-5 parity assertion.** The default target is `friend`, whose frozen intro cells render the verdict word in the cells' own case ("I loved this …"); the verbatim stored word rides the find-similar/buy `{verdict}` fill (pinned byte-exactly by domain U02-1). The original `toContain(stored)` can never hold for a friend payload without re-casing frozen cells. Corrected to case-insensitive parity for the friend shape (comment records the full reasoning).
6. **SC-05 — render scaffold C01-4 drive sequence.** The mock model never focuses the bare-rendered screen at mount, so the simulated leave/return needed the mock-model INITIAL focus first (the D10 first-focus guard's no-op — exactly the C01-3 model). Without it the focus(null) before the screen's first focus run is a phantom blur no focus-event implementation can observe. All behavioral assertions unchanged.
7. **Recorded additive extension (not a correction).** `packages/domain/src/index.test.ts` 3.7-U08's public-entry runtime-export census extended by `composeSharePayload` (the test's own additive-by-design clause); the message line updated.
8. **Recorded mechanical import addition.** `packages/domain/src/share-payload.test.ts` gained `readdirSync` on the existing `node:fs` import for the U05-4 census (DEV addition; no scaffold assertion touched).

## DEV execution receipts (post-composer; environment sha256 `9181185f97a57b3ecb2d77294292172890b7082018c104b480b36abcc61ae0dc`)

| Lane | Command | Result |
|---|---|---|
| Domain | `scripts/dev/test-unit.sh --filter=@forgetfuldrinker/domain` | 67/67 (64 scaffold + 3 DEV U05 additions) |
| Mobile Node | `scripts/dev/test-unit.sh --filter=mobile` | 469/469 (incl. 6.2 CPIN-1/2 green, W01 ×3) |
| Render | `scripts/dev/test-unit.sh --render --filter=mobile` | 511/511, 34 suites (6.2-COMP-001 C01-1…6 green; 6.1 pins byte-green except the sanctioned C01-3 re-pin) |
| Full unit | `scripts/dev/test-unit.sh --force` | 589/589 |
| Gates | `check-purity.sh` / `check-externalized-strings.sh` / `check-zero-nag-prompts.sh` | PASS / PASS / PASS |
| Integration | `scripts/dev/test-integration.sh` | PASS (worktree BMAD generated-state materialization recorded in the run digest) |
| Lint/typecheck | `pnpm exec turbo run lint typecheck` | 13/13 tasks |

Device/browser lane: not-applicable (no E2E arm in this story's test design; no device/browser surface).
