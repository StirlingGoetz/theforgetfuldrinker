import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { LIVE_SHAPE, SHAPES } from "./live-shape-pin.ts";

// ATDD Story 2.5 — AC2 Then + D-25-2 (M family meta-recording · B1/B2 boot extension ·
// B5 domain-codes parity; Coverage Plan rows). The 2.4 pinned TD-3 factory is EXTENDED
// additively (§E): the dep bag gains the taxonomy-validation seam and a version-recording
// step over the 2.3 meta seam; pipeline order initStore → validate (only after {ok}) →
// record versions ON CHANGE (§G) → launch decision (TD-2 table unchanged) → single replace.
// Retry semantics are keyed per FAILED STAGE, not per surfaced code: a taxonomy retry
// re-invokes validate+record+decision over the SAME deps with store-init call count
// UNCHANGED (= 1) — even under LIVE_SHAPE=B where both failures surface the same code.
// NAMED REDS at baseline (shape reds): `createBoot` resolves fine but does NOT consume
// the new seams (they are absent from BootDeps until step 5) — every extension arm fails
// loudly naming the unconsumed seam, and M2/M3 refuse a VACUOUS green by requiring proof
// the extension is live before asserting its discipline. The standing 2.4 suites
// (boot.test.ts + app/*.render.test.tsx) are regression guards: untouched here, must stay
// GREEN through DEV's additive change — any red there is a finding, not an accepted drift.

/** Proposed device-local key name (DEV-final within the §G class; re-anchor clause). */
const TAX_KEY = "taxonomy_versions";

const VMAP_V1 = { distilleries: 1, flavorLexicon: 1, originOptions: 1 };
const VMAP_BUMP = { distilleries: 2, flavorLexicon: 1, originOptions: 1 };

/** The loader result union (§D) as the boot seam surfaces it. */
type ValidateResult =
	| { ok: true; taxonomy: unknown; versions: Record<string, number> }
	| { ok: false; code: string; artifact?: string };

// Node 24 type-stripping (CJS mode in this "type"-less package) rejects some
// arrow-type property members inside interfaces — METHOD SHORTHAND is the stable
// form (house precedent: boot.test.ts's Deps); recorded as an environment constraint.
interface ExtendedDeps {
	initStore(): Promise<{ ok: true; runtime: unknown } | { ok: false; code: string }>;
	meta: {
		get(key: string): Promise<string | null>;
		set(key: string, value: string): Promise<void>;
	};
	readDraftRow(): Promise<unknown>;
	router: { replace(destination: string): void };
	validateTaxonomy?(artifacts: unknown): Promise<ValidateResult>;
}

const load = () => import("./boot.ts");

interface Rig {
	events: string[];
	deps: ExtendedDeps;
	initCalls(): number;
	validateCalls(): number;
	setValidateOutcome(o: ValidateResult): void;
}

function makeRig(o: { marker: string | null; preseededTaxKey?: string }): Rig {
	const events: string[] = [];
	let initCount = 0;
	let validateCount = 0;
	let validateOutcome: ValidateResult = { ok: true, taxonomy: {}, versions: VMAP_V1 };
	const deps: ExtendedDeps = {
		initStore: async () => {
			initCount += 1;
			events.push("init:ok");
			return { ok: true, runtime: {} } as const;
		},
		meta: {
			async get(key: string): Promise<string | null> {
				events.push(`meta.get:${key}`);
				if (key === "first_open_done") return o.marker;
				if (key === TAX_KEY) return o.preseededTaxKey ?? null;
				return null;
			},
			async set(key: string, value: string): Promise<void> {
				events.push(`meta.set:${key}=${value}`);
			},
		},
		readDraftRow: async () => {
			events.push("draft.read:none");
			return null;
		},
		router: {
			replace(destination: string) {
				events.push(`replace:${destination}`);
			},
		},
		validateTaxonomy: async (artifacts: unknown) => {
			validateCount += 1;
			void artifacts;
			events.push(`validate:${validateCount}`);
			return validateOutcome;
		},
	};
	return {
		events,
		deps,
		initCalls: () => initCount,
		validateCalls: () => validateCount,
		setValidateOutcome(o: ValidateResult) {
			validateOutcome = o;
		},
	};
}

const firstIdx = (events: string[], prefix: string) =>
	events.findIndex((e) => e.startsWith(prefix));
const countOf = (events: string[], prefix: string) =>
	events.filter((e) => e.startsWith(prefix)).length;

/** Baseline shape-red guard: the extension seam must be CONSUMED before any discipline assert. */
function requireSeamConsumed(rig: Rig, arm: string): void {
	assert.ok(
		rig.validateCalls() > 0,
		`${arm} NAMED RED: BootDeps lacks the taxonomy-validation seam — createBoot never consumed it (the 2.5 extension lands step 5); the discipline this arm asserts is UNPROVEN — refusing a vacuous green`,
	);
}

async function callCreateBoot(
	deps: ExtendedDeps,
): Promise<{ start(): Promise<unknown>; retry(): Promise<unknown> }> {
	const mod = await load();
	const createBoot = (
		mod as { createBoot(d: unknown): { start(): Promise<unknown>; retry(): Promise<unknown> } }
	).createBoot;
	return createBoot(deps); // typed variable ⇒ no excess-property check; the two new seams are additive (§E)
}

// ── M1–M4 + B1/B2 + B5 (P0/P1 per Coverage Plan; NAMED shape reds at baseline) ──

test("M1-first-boot-record: key ABSENT ⇒ exactly ONE set on the device-local key with value == version map, ordered AFTER validation success and BEFORE launch replace", async () => {
	const rig = makeRig({ marker: "1" });
	const boot = await callCreateBoot(rig.deps);
	await boot.start();
	requireSeamConsumed(rig, "M1");
	const sets = rig.events.filter((e) => e.startsWith(`meta.set:${TAX_KEY}=`));
	assert.equal(
		sets.length,
		1,
		`M1: exactly ONE write on '${TAX_KEY}' at first successful validation (upsert-on-change; got ${sets.length})`,
	);
	const recorded = JSON.parse(sets[0]!.slice(`meta.set:${TAX_KEY}=`.length)) as Record<
		string,
		number
	>;
	assert.deepEqual(
		recorded,
		VMAP_V1,
		"M1: the written value must equal the validation result's version map",
	);
	const iInit = firstIdx(rig.events, "init:ok");
	const iVal = firstIdx(rig.events, "validate:");
	const iSet = firstIdx(rig.events, `meta.set:${TAX_KEY}=`);
	const iRepl = firstIdx(rig.events, "replace:");
	assert.ok(
		iInit < iVal && iVal < iSet && iSet < iRepl,
		`M1: pipeline order must be init → validate → record → replace (got ${JSON.stringify({ iInit, iVal, iSet, iRepl })})`,
	);
	console.log(
		`[M1] taxonomy writes = ${sets.length} (exactly one); order init<validate<record<replace held; value == version map`,
	);
});

test("M2-second-boot-noop: meta pre-seeded with the same map ⇒ ZERO writes across a full boot (upsert-on-change discipline)", async () => {
	const rig = makeRig({ marker: "1", preseededTaxKey: JSON.stringify(VMAP_V1) });
	// validate resolves the SAME versions as the stored map ⇒ no change ⇒ no write.
	const boot = await callCreateBoot(rig.deps);
	await boot.start();
	requireSeamConsumed(rig, "M2");
	const sets = rig.events.filter((e) => e.startsWith(`meta.set:${TAX_KEY}=`));
	assert.equal(
		sets.length,
		0,
		`M2: an UNCHANGED recorded map must produce ZERO writes (got ${sets.length}: ${JSON.stringify(sets)}) — write amplification on every launch`,
	);
	// A "second boot" is a FRESH factory over the same steady-state device state (a new
	// process launch), not a second start() call on one instance:
	const rig2 = makeRig({ marker: "1", preseededTaxKey: JSON.stringify(VMAP_V1) });
	const boot2 = await callCreateBoot(rig2.deps);
	await boot2.start();
	requireSeamConsumed(rig2, "M2");
	console.log(
		`[M2] taxonomy writes across an unchanged re-boot = ${countOf(rig2.events, `meta.set:${TAX_KEY}=`)} (zero — upsert-on-change held)`,
	);
});

test("M3-bump-rewrite: artifacts at v2 vs meta holding v1 ⇒ exactly ONE rewrite with the NEW map value", async () => {
	const rig = makeRig({ marker: "1", preseededTaxKey: JSON.stringify(VMAP_V1) });
	rig.setValidateOutcome({ ok: true, taxonomy: {}, versions: VMAP_BUMP }); // injected artifacts bumped to v2
	const boot = await callCreateBoot(rig.deps);
	await boot.start();
	requireSeamConsumed(rig, "M3");
	const sets = rig.events.filter((e) => e.startsWith(`meta.set:${TAX_KEY}=`));
	assert.equal(
		sets.length,
		1,
		`M3: a version BUMP must fire exactly ONE rewrite (got ${sets.length})`,
	);
	const recorded = JSON.parse(sets[0]!.slice(`meta.set:${TAX_KEY}=`.length)) as Record<
		string,
		number
	>;
	assert.deepEqual(recorded, VMAP_BUMP, "M3: the rewritten value must be the NEW version map");
	console.log(
		"[M3] bump rewrite = 1 with new map (distilleries 2) — upsert-on-change fires exactly once",
	);
});

test("B1-boot-chain-order: initStore → validate (ONLY after {ok}) → record versions → launch decision → EXACTLY ONE replace", async () => {
	const rig = makeRig({ marker: "1" });
	const boot = await callCreateBoot(rig.deps);
	await boot.start();
	requireSeamConsumed(rig, "B1");
	assert.equal(countOf(rig.events, "init:ok"), 1, "B1: initStore invoked exactly once at start()");
	assert.ok(
		firstIdx(rig.events, "validate:") > firstIdx(rig.events, "init:ok"),
		"B1: validation must run ONLY AFTER the store-init {ok} outcome",
	);
	assert.equal(
		countOf(rig.events, "replace:"),
		1,
		`B1: EXACTLY ONE router.replace across a successful boot (got ${countOf(rig.events, "replace:")})`,
	);
	console.log(
		`[B1] chain order held; replaces = ${countOf(rig.events, "replace:")} (exactly one); validate calls = ${rig.validateCalls()}`,
	);
});

test("B2-retry-validation-only (P1): taxonomy failure ⇒ failed outcome with the LIVE_SHAPE code + NO replace; retry re-validates WITHOUT store re-init (init count stays 1), then proceeds", async () => {
	const rig = makeRig({ marker: "1" });
	rig.setValidateOutcome({ ok: false, code: SHAPES[LIVE_SHAPE].code, artifact: "flavorLexicon" });
	const boot = await callCreateBoot(rig.deps);
	const outcome = (await boot.start()) as { kind: string; code?: string };
	requireSeamConsumed(rig, "B2");
	assert.equal(
		outcome.kind,
		"failed",
		`B2: a taxonomy-stage failure must surface a FAILED boot outcome (got '${outcome.kind}') — under LIVE_SHAPE='${LIVE_SHAPE}'`,
	);
	assert.equal(
		outcome.code,
		SHAPES[LIVE_SHAPE].code,
		`B2: the surfaced code must be EXACTLY ${SHAPES[LIVE_SHAPE].code} (the live shape's pin; NFR-9 locked set)`,
	);
	assert.equal(
		countOf(rig.events, "replace:"),
		0,
		"B2: a failed boot must perform NO router.replace",
	);
	const initBefore = rig.initCalls();
	rig.setValidateOutcome({ ok: true, taxonomy: {}, versions: VMAP_V1 }); // the retry's validation succeeds
	const retried = (await boot.retry()) as { kind: string };
	assert.equal(
		rig.initCalls(),
		initBefore,
		`B2 NAMED RED check: store-init call count CHANGED ${initBefore} → ${rig.initCalls()} on a taxonomy retry — retries are keyed per FAILED STAGE (§E), not re-run from the top`,
	);
	assert.ok(rig.validateCalls() >= 2, "B2: the retry must re-invoke the validation seam");
	assert.equal(
		retried.kind,
		"replaced",
		"B2: after a successful re-validation the boot proceeds to its launch decision + replace",
	);
	console.log(
		`[B2] failed-code exact-match (${SHAPES[LIVE_SHAPE].code}); store-init calls = ${rig.initCalls()} (unchanged through retry); validate calls = ${rig.validateCalls()}`,
	);
});

test("M4-registry-classification (P1): the registry block classifies the key DEVICE-LOCAL (record-owned split text intact) AND META_SEED_ROWS: [] byte-preserved", () => {
	const REPO = join(import.meta.dirname, "../../../.."); // worktree root (this file: apps/mobile/src/navigation/)
	const schemaText = readFileSync(join(REPO, "apps/mobile/src/data/schema.ts"), "utf8");
	assert.ok(
		schemaText.length > 0,
		"M4: schema.ts haystack non-empty guard (haystack-present, three-guard #a)",
	);
	const lines = schemaText.split("\n");
	const deviceLocalLine = lines.find(
		(l) => l.includes("Device-local") || l.includes("device-local"),
	);
	assert.ok(
		deviceLocalLine !== undefined,
		"M4 NAMED RED: the registry block's DEVICE-LOCAL class line is absent — the taxonomy-versions key classification lands step 5 (§G)",
	);
	const recordOwnedIntact = lines.some((l) => l.includes("Record-owned") && l.includes("FR-34"));
	assert.ok(
		recordOwnedIntact,
		"M4: the record-owned split text (FR-34 milestone row) must stay INTACT — the ownership split is 2.3's ratified contract",
	);
	assert.ok(
		deviceLocalLine!.includes(TAX_KEY),
		`M4 NAMED RED: the DEVICE-LOCAL line must name the final taxonomy-version key '${TAX_KEY}' (proposed; DEV-final within the device-local class — re-anchor here with a recorded deviation if it differs)`,
	);
	const metaText = readFileSync(join(REPO, "apps/mobile/src/data/meta.ts"), "utf8");
	assert.ok(metaText.length > 0, "M4: meta.ts haystack non-empty guard");
	const seedOccurrences =
		metaText.split("export const META_SEED_ROWS: readonly MetaSeedRow[] = [];").length - 1;
	assert.equal(
		seedOccurrences,
		1,
		`M4: META_SEED_ROWS: [] must stay BYTE-PRESERVED exactly once (got ${seedOccurrences} — consumer keys are created at runtime, never seeded)`,
	);
	console.log(
		`[M4] registry device-local line present; record-owned split intact = yes; META_SEED_ROWS byte-preserved occurrences = 1`,
	);
});

test("B5-domain-codes-parity: domain error-code exports == the locked set per LIVE_SHAPE (A: eight exact incl. the new code · B: seven verbatim)", async () => {
	const mod = await import("@forgetfuldrinker/domain");
	const entries = Object.entries(mod as Record<string, unknown>);
	const actualCodes = entries
		.filter(([name, v]) => name.startsWith("ERR_") && typeof v === "string")
		.map(([, v]) => v as string)
		.sort();
	assert.ok(
		actualCodes.length > 0,
		"B5: the domain package exposed ZERO ERR_* codes — vacuous parity target (no-false-green #2)",
	);
	const lockedSeven = [
		"ERR_ENTRY_WRITE_FAILED",
		"ERR_ENTRY_NOT_FOUND",
		"ERR_PALATE_DERIVE_FAILED",
		"ERR_SHARE_COMPOSE_FAILED",
		"ERR_BACKUP_FAILED",
		"ERR_RESTORE_INVALID",
		"ERR_STORE_READ_FAILED",
	];
	const expected =
		LIVE_SHAPE === "A" ? [...lockedSeven, SHAPES.A.code].sort() : [...lockedSeven].sort();
	assert.deepEqual(
		actualCodes,
		expected,
		`B5 NAMED RED: the domain locked set under LIVE_SHAPE='${LIVE_SHAPE}' — seen [${actualCodes.join(", ")}] vs expected [${expected.join(", ")}]; missing/extra codes are a parity break (NFR-9; string-cell parity is X2's arm)`,
	);
	console.log(
		`[B5] LIVE_SHAPE='${LIVE_SHAPE}': domain codes seen = ${actualCodes.length}, expected = ${expected.length} — set equality held`,
	);
});
