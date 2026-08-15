# Decision Record (RATIFIED 2026-08-15): Actions-minutes governance + E2E economics

- **Status:** RATIFIED — founder-approved as drafted 2026-08-15 (recorded chat ruling, Epic-1 retro action #7 remediation session). Landed as decision input for **Story 2.6** (performance budgets & E2E harness; tripwire retirement) in `docs/ci-cd.md` §"Actions-minutes governance & E2E economics".
- **Drafted:** 2026-08-14 (Epic-1 retro action #7; owners: Alex, with Murat; prepared by Kilo from the Story 1.4 records). **Ratified:** 2026-08-15.
- **Trigger:** GitHub Actions-minutes exhaustion ×2 (2026-08-13 ~18:35Z and ~22:50Z) — the Project Lead's named sharpest pain of Epic 1.

## Zero-step failure signature (documented so future exhaustions are diagnosed in minutes, not days)

Account-level Actions-minutes/billing exhaustion presents as:

1. EVERY new workflow job fails in **3–12 seconds with ZERO steps executed** (empty `steps[]` via the API) and **no log blob** (`BlobNotFound` on the logs endpoint).
2. **Workflow-content-independent** — reproduced on `gh run rerun --failed` of previously healthy runs and across unrelated workflows/repositories.
3. Positive controls in the same window execute fully (already-running/queued jobs that started before the boundary complete normally).
4. The billing API returns **403** to the repo-scoped fine-grained PAT — cause is confirmed founder-side at **Settings → Billing**; resolution = raise spend limit / wait for monthly reset (2,000 min/month on Free private).
5. `githubstatus.com` all-operational does NOT rule it out — the failure is account-bounded, not infra.

Response rule: on this signature, STOP dispatching (each attempt burns the remaining minutes), diagnose via the billing dashboard, escalate to Stirling per loop §2.

## Proposed governance rulings (for Stirling/sign-off at Story 2.6)

1. **Dispatch-budget discipline.** Emulator/native-build CI dispatches are metered: a story gets a named dispatch budget recorded in its kickoff; live-probe replays are batch-planned against remaining minutes (check before firing); no blind `gh run rerun` storms. Quota posture is a first-class "verified environment fact" (loop kickoff section) for every story that touches CI.
2. **Host-emulator-primary evidence path.** The 2026-08-14 founder-accepted deviation becomes the STANDING default: E2E evidence is produced primarily on Stirling's host emulator from the devcontainer (prebuild → `assembleDebug` 6m31s vs ~30 min on the Kotlin-less, KVM-less GH runner; Maestro via the `ADB_SERVER_SOCKET` bridge + 127.0.0.1:5037 forwarder — dadb ignores `ADB_SERVER_SOCKET`). Zero Actions minutes per iteration.
3. **CI emulator at controlled cadence.** `mobile-e2e.yml` stays `workflow_dispatch` + weekly (Mon 04:41 UTC) — never PR-gated, never per-iteration. The PR-gated honesty control remains the static tripwire (`check-maestro-tripwire.sh` in `ci.yml`) until Story 2.6 retires it per the contract.
4. **Known-defects register feeding 2.6** (found by the first honest host render, invisible to infra-green runs): debug variants carry no JS bundle (Maestro flows must run against a release build or live Metro); exact-match asserts break on interpolated copy (`.maestro` asserts use regex forms). The 2.6 harness design must bake both in from day one.

## Sign-off

- Founder ruling: ☑ APPROVE as drafted ☐ APPROVE amended ☐ REJECT (record alternative)
- Signature: Stirling (recorded chat ruling)  Date: 2026-08-15

---

*Landed 2026-08-15 as `docs/ci-cd.md` §"Actions-minutes governance & E2E economics
(ratified 2026-08-15)" — Story 2.6's e2e-economics decision input, per the retro's
done-when.*
