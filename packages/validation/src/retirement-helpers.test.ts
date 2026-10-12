import assert from "node:assert/strict";
import { describe, test } from "node:test";

// ATDD Story 2.5 — AC2 Then (R family, retirement-contract helpers; Coverage Plan R1–R3).
// The AD-6 mechanism ships HERE in packages/validation (derivation itself lands with E5 —
// the forward pin: E5 asserts retired ids are ignored ENTIRELY over exactly this fixture class).
// NAMED RED at baseline: the helper exports are ABSENT from the public entry until step 5
// (zod undeclared until D-25-1; modules land in DEV's first wave) — every arm fails loudly
// naming the absent export, never skip-green. Names DEV-final within §C semantics; a rename
// = recorded deviation + same-pass re-anchor here.

interface RetirementSurface {
	activeTags(lexicon: unknown): Array<{ id?: string }>;
	resolveTagLabel(lexicon: unknown, tagId: string): string | null;
	taxonomyVersionMap(parsedArtifacts: unknown): Record<string, number>;
}

const load = () => import("./index.ts");

async function namedEntry(): Promise<RetirementSurface> {
	try {
		return (await load()) as unknown as RetirementSurface;
	} catch (e) {
		const err = e as NodeJS.ErrnoException & { code?: string };
		throw new Error(
			`NAMED RED: validation public entry failed to resolve — ${err.code ?? ""} ${(err.message ?? String(e)).slice(0, 160)} (zod undeclared until D-25-1 lands step 5)`,
		);
	}
}

/** Planted-retired fixture (FIXT-class fictional; the EXACT class E5 consumes per §R-E5). */
const RETIRED_FIXTURE = {
	version: 1,
	tags: [
		{ id: "FIXT-smoke", label: "Smoke", family: "Smoke & Earth" },
		{ id: "FIXT-retired-peat", label: "Peat", family: "Smoke & Earth", retired: true },
		{ id: "FIXT-honey", label: "Honey", family: "Sweet" },
	],
};

// ── R1–R3 (P0/P1; NAMED reds at baseline) ──

// F093 (M4): the file's arms grouped under one module subject
// (suite-level failure label; interleaved harness defs ride inside the
// describe scope; assertions byte-preserved, nothing moved).
describe("retirement-helpers resolution surface (R1-R3)", () => {
	test("R1-resolution-covers-retired: resolveTagLabel returns the VERBATIM label for a retired id (exact match — AD-6 verbatim-as-text)", async () => {
		const mod = await namedEntry();
		assert.ok(
			mod.resolveTagLabel !== undefined,
			"R1 NAMED RED: export 'resolveTagLabel' absent from the validation public entry — retirement helpers land step 5",
		);
		const label = mod.resolveTagLabel(RETIRED_FIXTURE, "FIXT-retired-peat");
		assert.equal(
			label,
			"Peat",
			"R1: a retired id must resolve to its VERBATIM stored label (never null, never a throw)",
		);
		console.log("[R1] retired id resolved verbatim = 1/1 ('Peat')");
	});

	test("R2-active-excludes-retired: activeTags EXCLUDES the retired id AND includes all others (counters printed, excluded id named)", async () => {
		const mod = await namedEntry();
		assert.ok(
			mod.activeTags !== undefined,
			"R2 NAMED RED: export 'activeTags' absent from the validation public entry — retirement helpers land step 5",
		);
		const active = mod.activeTags(RETIRED_FIXTURE);
		const ids = new Set(active.map((t) => t.id));
		assert.equal(
			ids.has("FIXT-retired-peat"),
			false,
			"R2: the ACTIVE set must EXCLUDE the retired id (AD-6 derivation-ignore mechanism)",
		);
		assert.ok(
			ids.has("FIXT-smoke") && ids.has("FIXT-honey"),
			"R2: all non-retired tags must remain in the active projection",
		);
		const excluded = ["FIXT-retired-peat"].filter((id) => !ids.has(id));
		console.log(
			`[R2] active seen = ${active.length}/3; excluded retired ids named = [${excluded.join(", ")}]`,
		);
	});

	test("R3-absent-id (P1): resolveTagLabel on a never-seen FIXT-class id ⇒ null (unknown ≠ retired; no throw)", async () => {
		const mod = await namedEntry();
		assert.ok(
			mod.resolveTagLabel !== undefined,
			"R3 NAMED RED: export 'resolveTagLabel' absent from the validation public entry — retirement helpers land step 5",
		);
		let result: string | null = "UNSET";
		let threw = false;
		try {
			result = mod.resolveTagLabel(RETIRED_FIXTURE, "FIXT-never-seen");
		} catch {
			threw = true;
		}
		assert.equal(
			threw,
			false,
			"R3: resolveTagLabel THREW on an unknown id — the contract is null, never a throw",
		);
		assert.equal(
			result,
			null,
			"R3: an unknown (never-seen) id must resolve to null — unknown ≠ retired",
		);
		console.log("[R3] unknown id → null without throwing = 1/1");
	});
});
