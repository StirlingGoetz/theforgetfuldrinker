import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

// ATDD Story 2.4 — X3 lockfile-parity (test-design-story-2-4.md Coverage Plan X3; R-011
// supply-chain ratchet mis-attribution). Design decision: 2.4 plans ZERO NEW runtime deps
// (the shell reuses 2.1/2.2/2.3 contracts + SDK-pinned packages only) ⇒ the frozen
// `pnpm-lock.yaml` must stay BYTE-IDENTICAL to the baseline. This arm pins the baseline
// hash and fails loudly if the lockfile drifts. The frozen install at ATDD kickoff was a
// no-op ("Already up to date") ⇒ byte-identical at baseline = GREEN (the guard only bites
// if a dep sneaks in). The 2026-08-17 jest-expo/SDK-57 exclusion-batch lapse is the standing
// watchpoint: any ratchet red must first prove byte-identical-on-baseline before attribution
// (2.3 R-008 rule carried verbatim) — this arm is that proof oracle. L1 static (fs + crypto
// only; no dep, no git shell-out — the baseline is pinned, so the arm runs without node_modules).

const REPO = join(import.meta.dirname, "../../../..");

// Pinned at ATDD (commit 8f218cb, the step-3 design baseline): sha256 of the frozen lockfile.
// RE-BASELINED by DEV at step 5 (recorded deviation — never silent; checklist register + story
// rulings ledger): Story 2.5's mandated dependency changes are a legitimate drift from the 2.4 pin:
// D-25-1 promotes zod@3.25.76 into packages/validation and the ticket declares
// @forgetfuldrinker/validation in apps/mobile (workspace link). Proof per this arm's own oracle rule:
// the lockfile at story-start commit 98cc35f is byte-identical to the prior pin ab483cc5… AND the
// full baseline→HEAD diff contains ONLY the two intended hunks (mobile importer +validation workspace
// link; validation importer +zod@3.25.76) — no other version or package movement (R-011 watchpoint cleared).
// RE-BASELINED AGAIN by DEV at story 2.6 step 5 slice A (recorded deviation, same house pattern): D-26-4's
// promotion of the test-utils dep declarations is a legitimate drift from the 2.5 pin — apps/mobile declares
// @forgetfuldrinker/test-utils (workspace link) and packages/test-utils devDeps gain the lockfile-resolved
// set {RNTL 13.3.3 · jest-expo 57.0.4 · react 19.2.3 · @types/react 19.2.18}. Proof per this arm's oracle rule:
// `pnpm install --frozen-lockfile` rc=0 "Already up to date" (byte-stable) AND the full base→HEAD diff vs
// origin/main tip 14c41a5 is EXACTLY +15 lines / zero deletions — mobile importer +test-utils workspace link,
// test-utils importer +the four promotion entries; no other version or package movement anywhere (R-011 cleared).
// RE-BASELINED AGAIN by the 2026-09-02 CI security remediation: the baseline lockfile was byte-identical
// to the 53fe4d4e… pin before the change, and its complete diff is restricted to the vulnerable-version
// override, the tracked compatibility-patch hash, and decode-uri-component 0.2.2 → patched 0.5.0. No
// importer or direct dependency changed; frozen install and the clean audit both pass (R-011 cleared).
// Rebaselined for Project 016 Gate 3D: bases 4dae90d/fcb421c have the prior
// 0eeb3454 pin. Review confirms identical importers and 993 package identities;
// only xmldom 0.8.13 -> 0.8.15 and 0.9.10 -> 0.9.12 versions move, plus the
// image-size 1.2.1 patch binding and its propagated snapshot references.
// The existing decode-uri-component patch is unchanged. Restricted acquisition
// completed a frozen install with all 993 release-age checks and scripts disabled.
// See security/dependency-change-gate3d.json for the bound baseline/delta proof.
// RE-BASELINED for Story 7.1 (recorded deviation, same house pattern): the
// story's verified dependency decision promotes `expo-file-system@57.0.2` from
// a locked transitive of expo@57.0.12 to a DIRECT apps/mobile dependency (the
// one production backup platform binding). Proof per this arm's oracle rule:
// `pnpm install` reuses the existing 57.0.2 resolution (no version or package
// movement anywhere), `pnpm install --frozen-lockfile` is green "Already up to
// date", and the complete baseline→HEAD lockfile diff is EXACTLY the one
// mobile-importer hunk (+expo-file-system 57.0.2, 3 lines) — no other importer,
// version, or package movement (R-011 watchpoint cleared).
// RE-BASELINED for Story 7.5 (recorded deviation, the 7.4 house pattern): the
// story's architecture-approved dependency decision adds
// `expo-document-picker@57.0.2` as a DIRECT apps/mobile dependency (the single
// production OS document-picker binding for the restore path, owned by
// services/backup/restore-flow.ts as a DEFERRED dynamic import; SDK-57-aligned
// via expo@57.0.12's bundledNativeModules which names ~57.0.1, exact pin
// 57.0.2 — the tilde resolution target itself, published 2026-09-11, which
// SATISFIES the 7-day release-age policy at resolution) and `zod@3.25.76` (the
// restore envelope validation; importer-only — it resolves to the version
// already in the graph via packages/validation, no new package subtree). Proof
// per this arm's oracle rule: `pnpm install --frozen-lockfile` is green
// "Already up to date" (byte-stable), and the complete baseline→HEAD lockfile
// diff is EXACTLY the sanctioned set — the two mobile-importer hunks
// (+expo-document-picker 57.0.2, +zod 3.25.76, 6 lines), the new
// expo-document-picker@57.0.2 package block (peer-only: expo) and its snapshot
// (whose dependency set reuses the existing expo@57.0.12 snapshot), and the
// expo-router@57.0.12 snapshot-id re-resolution (2f7af10b→f86189f6, id-only —
// the 7.4 receipt's class in the opposite direction) — no other importer,
// version, or package movement (R-011 watchpoint cleared). Receipt:
// security/dependency-change-story7-5.json; the OpenVEX version-6 re-baseline
// landed in the SAME wave, BEFORE tree-keyed certification.
// RE-BASELINED by the 2026-10-02 Wave B dependency-maintenance item (recorded
// deviation, same house pattern): the sanctioned major-version set moves the
// root graph — overrides js-yaml 3.15.2/4.3.2 -> 5.4.2 (both retained keys),
// uuid 11.1.1 -> 14.0.2, root @types/node 24.13.3 -> 26.6.2, and zod 3.25.76 ->
// 4.6.5 in packages/validation + apps/mobile. Post-review remediation: the pnpm
// 12.6.0 packageManager bump is HELD (it required a .devcontainer/ change plus a
// Docker rebuild qualification this environment cannot run), so `packageManager`
// stays pnpm 11.27.1 and the lockfile is regenerated by corepack pnpm 11.27.1 —
// the pnpm-12 `packageManagerDependencies`/`@pnpm/exe` self-install entries are
// gone. pnpm-workspace.yaml takes the allowBuilds decisions (esbuild approved;
// @parcel/watcher + unrs-resolver explicitly denied) and an explicit empty
// minimumReleaseAgeExclude, both accepted by pnpm 11.27.1. Jest 30 /
// @jest/globals 30 land in apps/mobile + packages/ui-native with jest-expo
// 57.0.4 -> 57.0.5 (the SDK-57 line; verified to run under jest 30); test-utils
// declares jest 30.5.2 so no jest@29 runner duplicate remains. The render lane
// retains two jest config moduleNameMapper collapses (jest.config.js) because the
// jest 30 line's @react-native/jest-preset 0.86.3 peer variant splits
// react-native-safe-area-context / RNTL into per-importer instances. RNTL 14.0.1
// is HELD: it swaps to test-renderer's HOST-ONLY tree and removes UNSAFE_* type
// queries, so the frozen suites' composite-internal assertions (FlatList.props,
// VerdictSelector, BipolarSlider) cannot be migrated without rewriting their
// evidence strategy. Proof per this arm's oracle rule: `pnpm install
// --frozen-lockfile` is green and the policy carries no new release-age
// exclusions.
const BASELINE_LOCK_SHA256 = "256aa495f4296aef8165ee588272a27f7c7fc19a7f42eade155da2ff472044eb";
const LOCKFILE = join(REPO, "pnpm-lock.yaml");

const lockBytes = readFileSync(LOCKFILE);
assert.ok(
	lockBytes.length > 0,
	"pnpm-lock.yaml: haystack non-empty guard (a zero-byte lockfile is a broken install, not a parity result)",
);
const currentSha256 = createHash("sha256").update(lockBytes).digest("hex");
console.log(
	`[X3-lockfile] pnpm-lock.yaml bytes ${lockBytes.length}; sha256 ${currentSha256} (baseline ${BASELINE_LOCK_SHA256})`,
);

test("X3-lockfile-parity: the frozen lockfile is BYTE-IDENTICAL to the baseline (zero new runtime deps — 2.4 changes no deps)", () => {
	assert.equal(
		currentSha256,
		BASELINE_LOCK_SHA256,
		`X3: pnpm-lock.yaml DRIFTS from the pinned baseline sha256 ${BASELINE_LOCK_SHA256} (got ${currentSha256}). 2.4 plans ZERO new runtime deps — a drift is a new/changed dep. Before attributing the ratchet red, PROVE it is byte-identical-on-baseline (the 2026-08-17 jest-expo/SDK-57 exclusion-batch lapse is the standing R-011 watchpoint; 2.3 R-008 rule): re-baseline the pinned hash only with that proof, never silently`,
	);
	console.log(
		"[X3-lockfile] lockfile byte-identical to the baseline commit — zero new dependencies (guard held)",
	);
});
