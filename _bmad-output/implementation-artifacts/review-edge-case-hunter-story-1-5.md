# Review — Edge Case Hunter — Story 1.5 (loop §3 step 7; fresh-context subagent 2026-08-14)

**Scope:** every branching path/boundary of the four new test scripts, the report shape, the
pnpm-workspace edit, and the sprint-status note. Findings below; all dispositioned zero-tolerance.

| ID | Unhandled edge (trigger) | Disposition |
|---|---|---|
| EC-1 | section regex `^## (Section )?N[. ]` masked by `## Section 16.5 Extra` (subsection promoted); presence-only check, count never cross-verified | **Fixed:** exact grammar `^## (Section )?N\.[[:space:]]` + exact-count assertion (== 16) |
| EC-2 | empty evidence (`evidence: \|`) passed; any verdict cell outside `^\| §` rows escaped the check | **Fixed:** verdict-cell form `\| COMPLIANT` gated everywhere with non-empty evidence assertion + explicit empty-evidence red |
| EC-3 | findings-register Closed check was substring-based (title-case `Open` slipped; `Unclosed…Closed` passed) | **Fixed:** word-boundary Closed + explicit bare-`Open` red; verbatim-form uppercase `OPEN` remains a loud red by design (strictness deliberate for status history) |
| EC-4 | front-matter greps could match body duplicates (`open_findings: 0` quoted in prose) | **Fixed:** checks scoped to the first `---…---` YAML block (both tests that assert front-matter) |
| EC-5 | plan-tier token assertions used blob aggregation across matching lines (CodeQL row borrowed `deferred-with-trigger` from §8.1.4 evidence) | **Fixed:** audit rows anchored inside the `## Plan-tier audit` section, first `^| ` row only, tokens on the same row |
| EC-6 | `grep -qiF 'active'` matches `INACTIVE`/`SUSPENDED` | **Fixed:** word-boundary ACTIVE + explicit INACTIVE/SUSPENDED forbid on the row |
| EC-7 | `Plan-tier audit` presence check satisfied by matrix references even with the section deleted | **Fixed:** `^## Plan-tier audit` heading assertion |
| EC-8 | gate-conflict probe missed spacing/variant outcomes (`gate:  FAILED`, `gate:FAILED`, blocked/red) | **Fixed:** regex `gate:[[:space:]]*(failed|fail|blocked|pending|red)` case-insensitive |
| EC-9 | "tests never run in CI" was emergent, not enforced; a one-line future CI step imports all four arms (incl. self-staling ratchet) into CI; stale docs line claimed 1.4 wired test-history-hygiene.sh into ci.yml | **Fixed:** all four scripts carry an explicit `CI=true` SKIP guard; docs/repo-setup.md statement corrected (check-no-secrets CI-mode + weekly arm) |
| EC-10 | python scanner rc swallowed (invalid timestamp → silent green) | **Fixed:** engine rc fatal; parity report required; empty-scan green rejected |
| EC-11 | exclusion entries without inline dates permanently invisible to the stale check | **Fixed:** all 65 entries carry inline `remove after`; parity assertion items==dated |
| EC-12 | restored batch deadline 23:59Z tonight → red between ATDD green and merge-by-next-day | **Mitigated-honest:** prune instruction + exact per-package complete-times recorded (docs §5 scheduled-hygiene note); expiry-by-red accepted as the repo's dated-allowlist mechanism (BH-7 disposition) |
| EC-13 | image-size halves checked asymmetrically; bump `ignoreUntil` while reason-string still said 2026-09-12 went green | **Fixed:** exact `ignoreUntil = 2026-09-12` line asserted; calendar-day granularity aligned to the test's day boundary; 24h skew recorded (report info-note 4) |
| EC-14 | report LICENSE row bound claim "recorded in docs/repo-setup.md §5" that didn't exist | **Fixed:** license note added to docs/repo-setup.md §5 |
| EC-15 | sprint-planning regeneration will silently drop the GATE NOTE comment block → later red/drift | **Mitigated-honest:** canonical-record moved to docs/repo-setup.md §5 with explicit regeneration-hazard clause; gate-note wording corrected; report info-note 5 records the hazard |
