import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";
import { taxonomyVersionMap } from "@forgetfuldrinker/validation";
import { loadTaxonomy } from "../data/taxonomy-loader.ts";
import { LIVE_SHAPE, SHAPES } from "./live-shape-pin.ts";

// Step-6a expansion (loop step 6a; automation-expansion-story-2-5.md): B6 adds the REAL-LOADER
// boot journey — a defect planted THROUGH THE REAL LOADER over REAL artifact bytes (real JSON →
// real Zod parse failure, no injected doubles) still asserting per-FAILED-STAGE retry semantics
// (taxonomy retry leaves store-init call count at 1). This closes R-010's mocked-substitution
// gap for the retry contract itself: B2 proved the factory keys retries per stage with a MOCKED
// loader double; B6 proves the same keying over the production wiring shape (closure over real
// artifacts + loadTaxonomy — exactly how app/_layout.tsx mounts it). B5 gains its missing
// mutation probes: the parity assert is factored so synthetic omission / rename / extension of
// the locked set must each fail it loudly, mirroring 2.2's founder-gate probe style extended
// from eight and branched on LIVE_SHAPE (both shapes stay honest through a flip).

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

// F072 (M4): the file's arms grouped under one module subject
// (suite-level failure label; interleaved harness defs ride inside the
// describe scope; assertions byte-preserved, nothing moved).
describe("boot taxonomy-extension meta/registry arms (M1-M4/B1-B6)", () => {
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
		assert.equal(
			countOf(rig.events, "init:ok"),
			1,
			"B1: initStore invoked exactly once at start()",
		);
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

	const LOCKED_SEVEN = [
		"ERR_ENTRY_WRITE_FAILED",
		"ERR_ENTRY_NOT_FOUND",
		"ERR_PALATE_DERIVE_FAILED",
		"ERR_SHARE_COMPOSE_FAILED",
		"ERR_BACKUP_FAILED",
		"ERR_RESTORE_INVALID",
		"ERR_STORE_READ_FAILED",
	];

	/** The B5 parity assertion itself, factored so the step-6a mutation probes can prove it bites
	 * (2.2's assertLockedSet pattern carried over). Message is probe-readable: seen/expected lists +
	 * explicit missing=[…] / extra=[…] segments; an EXTRA code names the founder-level decision
	 * (NFR-9) exactly as 2.2's FOUNDER_GATE wording does — extending the locked set is founder-level,
	 * omitting/mis-spelling a ratified one is a parity break either shape must catch. */
	function assertDomainParity(codes: string[], arm = "B5"): void {
		const expected = (
			LIVE_SHAPE === "A" ? [...LOCKED_SEVEN, SHAPES.A.code] : [...LOCKED_SEVEN]
		).sort();
		const seen = [...codes].sort();
		assert.ok(
			seen.length > 0,
			`${arm}: the domain package exposed ZERO ERR_* codes — vacuous parity target (no-false-green #2)`,
		);
		const missing = expected.filter((c) => !seen.includes(c));
		const extra = seen.filter((c) => !expected.includes(c));
		assert.deepEqual(
			seen,
			expected,
			`${arm} NAMED RED: domain locked set under LIVE_SHAPE='${LIVE_SHAPE}' — seen [${seen.join(", ")}] vs expected [${expected.join(", ")}]; missing=[${missing.join(", ") || "none"}] extra=[${extra.join(", ") || "none"}]` +
				(extra.length > 0
					? ` — extending the locked set is a founder-level decision (NFR-9)`
					: " — a parity break (NFR-9; string-cell parity is X2's arm)"),
		);
	}

	test("B5-domain-codes-parity: domain error-code exports == the locked set per LIVE_SHAPE (A: eight exact incl. the new code · B: seven verbatim)", async () => {
		const mod = await import("@forgetfuldrinker/domain");
		const entries = Object.entries(mod as Record<string, unknown>);
		const actualCodes = entries
			.filter(([name, v]) => name.startsWith("ERR_") && typeof v === "string")
			.map(([, v]) => v as string)
			.sort();
		assertDomainParity(actualCodes);
		console.log(
			`[B5] LIVE_SHAPE='${LIVE_SHAPE}': domain codes seen = ${actualCodes.length}, expected = ${LIVE_SHAPE === "A" ? 8 : 7} — set equality held`,
		);
	});

	// ── B5 mutation probes (step-6a): the parity arm must BITES on wrong shapes of the locked set —
	// synthetic sets fed to the SAME factored assert; each probe asserts a throw with the specific
	// break named in its message. Branched on LIVE_SHAPE so both D-25-3 shapes stay honest through a flip. ──

	test("B5-P1-new-code-shape-drift: under A, OMITTING the new eighth code must fail parity naming it missing; under B, LEAVING the eighth in (incomplete flip-revert) must fail parity naming it extra", () => {
		if (LIVE_SHAPE === "A") {
			const omitted = [...LOCKED_SEVEN].sort(); // the eighth code dropped from the surface
			assert.throws(
				() => assertDomainParity(omitted, "B5-P1"),
				(e) =>
					e instanceof assert.AssertionError &&
					String((e as Error).message).includes(`missing=[${SHAPES.A.code}]`) &&
					String((e as Error).message).includes("extra=[none]"),
				"B5-P1 NAMED RED: omitting the new eighth code did NOT fail parity (or the failure does not name it missing) — the arm cannot catch a dropped/reverted extension",
			);
			console.log(
				`[B5-P1] LIVE_SHAPE='A': omission of ${SHAPES.A.code} fails parity loudly, named in the message`,
			);
		} else {
			const leftIn = [...LOCKED_SEVEN, SHAPES.A.code].sort(); // the eighth still present where B forbids it
			assert.throws(
				() => assertDomainParity(leftIn, "B5-P1"),
				(e) =>
					e instanceof assert.AssertionError &&
					String((e as Error).message).includes(`extra=[${SHAPES.A.code}]`) &&
					String((e as Error).message).includes("missing=[none]") &&
					String((e as Error).message).includes("founder-level decision (NFR-9)"),
				"B5-P1 NAMED RED: leaving the eighth code under LIVE_SHAPE='B' did NOT fail parity (or without naming it extra + the founder gate) — an incomplete flip-revert would pass silently",
			);
			console.log(
				`[B5-P1] LIVE_SHAPE='B': a residual ${SHAPES.A.code} fails parity loudly, named extra + founder gate`,
			);
		}
	});

	test("B5-P2-new-code-rename: mutating the new eighth code's spelling (A) — or a locked seven under B — must fail parity naming BOTH the mutant and the ratified spelling", () => {
		if (LIVE_SHAPE === "A") {
			const RENAMED = "ERR_TAXONOMY_RELOAD_FAILED"; // one-letter-class mutation of the new code
			const mutated = [...LOCKED_SEVEN, RENAMED].sort();
			assert.throws(
				() => assertDomainParity(mutated, "B5-P2"),
				(e) => {
					const m = String((e as Error).message);
					return (
						e instanceof assert.AssertionError &&
						m.includes(`missing=[${SHAPES.A.code}]`) &&
						m.includes(`extra=[${RENAMED}]`)
					);
				},
				"B5-P2 NAMED RED: a renamed new-eighth code did NOT fail parity (or the message names neither the mutant nor the ratified spelling) — silent renames of a founder-level extension would pass",
			);
			console.log(
				`[B5-P2] LIVE_SHAPE='A': renaming ${SHAPES.A.code} → ERR_TAXONOMY_RELOAD_FAILED fails parity loudly, both spellings named`,
			);
		} else {
			const RENAMED = "ERR_STORE_READ_FAIL"; // a locked-seven rename (the code shape B's journey reuses verbatim)
			const mutated = LOCKED_SEVEN.map((c) => (c === "ERR_STORE_READ_FAILED" ? RENAMED : c)).sort();
			assert.throws(
				() => assertDomainParity(mutated, "B5-P2"),
				(e) => {
					const m = String((e as Error).message);
					return (
						e instanceof assert.AssertionError &&
						m.includes("missing=[ERR_STORE_READ_FAILED]") &&
						m.includes(`extra=[${RENAMED}]`)
					);
				},
				"B5-P2 NAMED RED: a renamed locked code under LIVE_SHAPE='B' did NOT fail parity naming both spellings",
			);
			console.log(
				"[B5-P2] LIVE_SHAPE='B': renaming ERR_STORE_READ_FAILED fails parity loudly, both spellings named",
			);
		}
	});

	test("B5-P3-extension-fails-loudly (founder-gate probe, 2.2's style extended from eight): adding a NINTH code beyond the live locked set must fail parity naming the founder-level decision", () => {
		const INVENTED = "ERR_TASTEBUD_MELTDOWN"; // FIXT-class invented ninth — never a real code (NFR-9)
		const base = LIVE_SHAPE === "A" ? [...LOCKED_SEVEN, SHAPES.A.code] : [...LOCKED_SEVEN];
		const extended = [...base, INVENTED].sort();
		assert.throws(
			() => assertDomainParity(extended, "B5-P3"),
			(e) => {
				const m = String((e as Error).message);
				return (
					e instanceof assert.AssertionError &&
					m.includes(`extra=[${INVENTED}]`) &&
					m.includes("founder-level decision (NFR-9)")
				);
			},
			`B5-P3 NAMED RED: a further extension (${extended.length} codes under LIVE_SHAPE='${LIVE_SHAPE}') did NOT fail parity with the founder-level gate named — extending the locked set is a founder-level decision and the arm must refuse it loudly`,
		);
		console.log(
			`[B5-P3] LIVE_SHAPE='${LIVE_SHAPE}': beyond-${base.length}-set extension fails loudly, founder gate named (2.2 probe style carried to the live shape)`,
		);
	});

	// ── B6 (step-6a): REAL-loader boot journey — defect planted through loadTaxonomy over REAL artifact bytes; per-stage retry semantics hold with no mocked loader ──

	const ARTIFACT_FILES = [
		["distilleries", "distilleries.json"],
		["flavorLexicon", "flavor-lexicon.json"], // shipped repo uses hyphenated names (the gate's dual-spelling note)
		["originOptions", "origin-options.json"] as const,
	] as const;

	/** The loader's trio input shape (all three artifacts `unknown` until validated — §D). */
	type TrioUnknown = { distilleries: unknown; flavorLexicon: unknown; originOptions: unknown };

	/** Read the REAL shipped artifacts by path — positive observable over a non-empty target: every
	 * file must exist, parse to an object, and carry an integer version ≥ 1 (absent/empty = NAMED red). */
	function readRealArtifacts(arm: string): Record<string, unknown> {
		const dataDir = join(import.meta.dirname, "../assets/data");
		const trio: Record<string, unknown> = {};
		let filesSeen = 0;
		for (const [key, file] of ARTIFACT_FILES) {
			const p = join(dataDir, file);
			if (!existsSync(p)) {
				throw new Error(
					`${arm} NAMED RED: real artifact ${file} ABSENT under src/assets/data — the journey has no corpus to plant a defect in (no-false-green #2)`,
				);
			}
			const text = readFileSync(p, "utf8");
			if (text.length === 0) {
				throw new Error(`${arm} NAMED RED: real artifact ${file} is EMPTY — vacuous corpus`);
			}
			let doc: unknown;
			try {
				doc = JSON.parse(text);
			} catch (e) {
				throw new Error(
					`${arm} NAMED RED: real artifact ${file} does not parse as JSON (${String(e).slice(0, 120)})`,
				);
			}
			const v = doc && typeof doc === "object" ? (doc as { version?: unknown }).version : undefined;
			if (typeof v !== "number" || !Number.isInteger(v) || v < 1) {
				throw new Error(
					`${arm} NAMED RED: real artifact ${file} carries no declared integer version ≥ 1 (got ${JSON.stringify(v)}) — the D-25-4 recording contract cannot anchor`,
				);
			}
			trio[key] = doc;
			filesSeen += 1;
		}
		assert.equal(
			filesSeen,
			ARTIFACT_FILES.length,
			`${arm} (vacuity): all three real artifacts must be present and parsed`,
		);
		console.log(
			`[${arm}] real artifact bytes loaded: ${filesSeen}/3 files, each versioned — corpus non-empty`,
		);
		return trio;
	}

	test("B6-real-loader-boot-journey: a defect planted THROUGH THE REAL LOADER over REAL artifact bytes (real JSON → real Zod parse failure) ⇒ failed outcome with the LIVE_SHAPE code, NO replace, NO meta writes; after repair retry() re-validates via loadTaxonomy WITHOUT store re-init (init count stays 1), records the real version map exactly once, and replaces — per-FAILED-STAGE semantics over production wiring, not doubles", async () => {
		const trio = readRealArtifacts("B6");

		// Plant a defect THROUGH THE REAL LOADER: the real lexicon bytes minus its declared version ⇒
		// a genuine Zod rejection (the L3 class) produced by the real schema over real content.
		const defectiveLexicon = JSON.parse(JSON.stringify(trio.flavorLexicon)) as Record<
			string,
			unknown
		>;
		delete defectiveLexicon.version;
		assert.equal(
			"version" in defectiveLexicon,
			false,
			"B6 (vacuity): the planted version deletion did not land — the defect would be vacuous",
		);
		const defectiveTrio: TrioUnknown = {
			distilleries: trio.distilleries,
			flavorLexicon: defectiveLexicon,
			originOptions: trio.originOptions,
		};

		// Level 1 proof — real bytes → real Zod parse failure, typed + named (before any boot wiring):
		await assertLoaderDefect("B6", defectiveTrio, "flavorLexicon");
		// Control — the repaired trio (untouched real bytes) resolves ok with the REAL version map:
		const repaired: TrioUnknown = {
			distilleries: trio.distilleries,
			flavorLexicon: trio.flavorLexicon,
			originOptions: trio.originOptions,
		};
		await assertLoaderOk("B6", repaired);

		// The production wiring shape (exactly how app/_layout.tsx mounts it): a closure over the
		// artifact values + loadTaxonomy — with a mutable holder so the journey can be repaired
		// between start() and retry(), and an invocation counter on the REAL loader call.
		const holder: { current: TrioUnknown } = { current: defectiveTrio };
		let validateCalls = 0;
		const rig = makeRig({ marker: "1" }); // standing recording doubles for init/meta/router/draft (house pattern)
		rig.deps.validateTaxonomy = async () => {
			validateCalls += 1;
			return loadTaxonomy(holder.current); // REAL loader — no injected result double anywhere in this arm
		};
		const boot = await callCreateBoot(rig.deps);

		// Phase 1 — the real defect fails the journey: failed outcome, live-shape code exact-match,
		// NO replace, NO version/marker writes (§E), store-init ran exactly once.
		const failed = (await boot.start()) as { kind: string; code?: string };
		assert.equal(
			validateCalls,
			1,
			"B6 NAMED RED check: the real-loader seam was never invoked — refusing a vacuous green (seam unconsumed)",
		);
		assert.equal(
			failed.kind,
			"failed",
			`B6 NAMED RED: a REAL loader rejection over real artifact bytes must fail the boot journey (got '${failed.kind}')`,
		);
		assert.equal(
			failed.code,
			SHAPES[LIVE_SHAPE].code,
			`B6 NAMED RED: the real-loader failure must surface EXACTLY ${SHAPES[LIVE_SHAPE].code} under LIVE_SHAPE='${LIVE_SHAPE}' (the loader's live pin end-to-end through the factory)`,
		);
		assert.equal(
			countOf(rig.events, "replace:"),
			0,
			"B6: a failed boot performs NO router.replace",
		);
		const taxSetsAfterFailure = countOf(rig.events, `meta.set:${TAX_KEY}`);
		assert.equal(
			taxSetsAfterFailure,
			0,
			`B6 NAMED RED check: ${taxSetsAfterFailure} meta writes on the taxonomy key DURING a validation failure — §E pins NO version/marker writes on failure`,
		);
		const initAtRetry = rig.initCalls();
		assert.equal(initAtRetry, 1, "B6: store-init ran exactly once at start()");

		// Phase 2 — repair (holder swapped to the untouched real bytes) + retry() ON THE SAME FACTORY:
		// per-FAILED-STAGE semantics over production wiring — taxonomy retry re-validates WITHOUT store
		// re-init, records the REAL version map exactly once, then replaces.
		holder.current = repaired;
		const retried = (await boot.retry()) as { kind: string };
		assert.equal(
			rig.initCalls(),
			initAtRetry,
			`B6 NAMED RED check: store-init call count CHANGED ${initAtRetry} → ${rig.initCalls()} on a taxonomy retry — retries are keyed per FAILED STAGE (§E); with the REAL loader in the loop this closes R-010's mocked-substitution gap for the retry contract`,
		);
		assert.equal(
			validateCalls,
			2,
			"B6: the retry must re-invoke the REAL loader exactly once more",
		);
		const taxSetsTotal = countOf(rig.events, `meta.set:${TAX_KEY}`);
		assert.equal(
			taxSetsTotal,
			1,
			`B6 NAMED RED check: expected EXACTLY ONE taxonomy-version write across the journey (post-repair), saw ${taxSetsTotal} — upsert-on-change (§G)`,
		);
		const allMetaSets = countOf(rig.events, "meta.set:");
		assert.equal(
			allMetaSets,
			1,
			`B6: exactly one meta write total across the whole journey (the taxonomy key) — no marker or other writes snuck in`,
		);
		const setEvent = rig.events.find((e) => e.startsWith(`meta.set:${TAX_KEY}`));
		const recordedValue = JSON.parse(setEvent!.slice(`meta.set:${TAX_KEY}=`.length)) as Record<
			string,
			number
		>;
		assert.deepEqual(
			recordedValue,
			taxonomyVersionMap(repaired),
			"B6: the recorded value must be EXACTLY the real artifacts' version map (D-25-4 over shipped v1 content)",
		);
		assert.equal(
			retried.kind,
			"replaced",
			`B6: after repaired re-validation the journey proceeds to its launch decision + replace (got '${retried.kind}')`,
		);
		assert.equal(
			countOf(rig.events, "replace:"),
			1,
			"B6: EXACTLY ONE router.replace across the whole failed→repaired journey",
		);

		console.log(
			`[B6] real-loader journey held: init calls = ${rig.initCalls()} (unchanged through retry) · real loader invocations = ${validateCalls} · taxonomy meta writes = ${taxSetsTotal} (value == real v1 map) · replaces = ${countOf(rig.events, "replace:")}`,
		);
	});

	// B6 helpers — the two direct-loader proofs (real bytes in, typed result out; never a double).
	async function assertLoaderDefect(
		arm: string,
		artifacts: TrioUnknown,
		expectedArtifact: string,
	): Promise<void> {
		const r = await loadTaxonomy(artifacts);
		assert.equal(
			r.ok,
			false,
			`${arm} NAMED RED (level-1 proof): the planted real-bytes defect resolved ok — the real Zod parse did NOT reject it`,
		);
		if (!r.ok) {
			assert.equal(
				r.artifact,
				expectedArtifact,
				`${arm}: the direct loader call must NAME the failing artifact '${expectedArtifact}' (got '${r.artifact}')`,
			);
			assert.equal(
				r.code,
				SHAPES[LIVE_SHAPE].code,
				`${arm}: the direct loader failure must carry EXACTLY ${SHAPES[LIVE_SHAPE].code} under LIVE_SHAPE='${LIVE_SHAPE}'`,
			);
			console.log(
				`[${arm}] level-1 proof: real artifact bytes → real Zod parse failure (typed fail naming '${r.artifact}', code ${r.code}); no throw escaped`,
			);
		}
	}

	async function assertLoaderOk(arm: string, artifacts: TrioUnknown): Promise<void> {
		const r = await loadTaxonomy(artifacts);
		assert.equal(
			r.ok,
			true,
			`${arm} NAMED RED (control): the REPAIRED real trio must resolve ok through the real loader (got ${JSON.stringify(r).slice(0, 160)})`,
		);
		console.log(
			`[${arm}] control: repaired real trio resolves ok:true through loadTaxonomy (versions = ${JSON.stringify((r as { versions?: Record<string, number> }).versions ?? {})})`,
		);
	}
});
