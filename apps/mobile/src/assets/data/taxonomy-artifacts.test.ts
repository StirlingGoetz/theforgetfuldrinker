import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";

// ATDD Story 2.5 — AC1 Then (T family, taxonomy-structure; Coverage Plan T1–T6) +
// R4 (v1 zero-retired non-vacuous-zero) + N2 (JSON content discipline). Colocated in
// apps/mobile/src/assets/data/ per the design's L1 home: reads SIBLING artifact files
// by path + imports the validation public entry for schema conformance.
// NAMED REDS at baseline (both named, both land step 5):
//   (a) the three bundled artifacts are ABSENT — src/assets/ is unmaterialized at base
//       (Structural Seed :216; THIS story's job); every arm fails loudly naming its file.
//   (b) `@forgetfuldrinker/validation` is UNDECLARED in apps/mobile (pnpm strict ⇒
//       ERR_MODULE_NOT_FOUND) — the dep declaration lands with D-25-1 in DEV's first wave.
// The assertions deliberately depend ONLY on locked sets (§B), so they stay valid for ANY
// compliant OQ-5 compile; wire-shape accessors are centralized below (DEV-final within §B
// semantics — re-anchor in this one place with the deviation recorded, never silent).

const DATA_DIR = import.meta.dirname; // apps/mobile/src/assets/data/ (this file's home)

/** NAMED RED #1: an artifact file is absent at baseline — fail loudly, never skip-green. */
function requireArtifact(arm: string, name: string): string {
	const path = join(DATA_DIR, name);
	assert.ok(
		existsSync(path),
		`${arm} NAMED RED: ${name} ABSENT — the bundled data artifacts compile at step 5 (OQ-5 content DEV-curated from open sources; locked-set structure binds here)`,
	);
	return readFileSync(path, "utf8");
}

/** NAMED RED #2: the validation dependency is undeclared in apps/mobile until D-25-1 lands.
 * The specifier is a STRING-TYPED expression deliberately: tsc would statically resolve a
 * literal and red typecheck at baseline over the (expected) missing dep; with an expression
 * it types `Promise<any>` while Node still resolves at runtime — the ERR_MODULE_NOT_FOUND
 * then surfaces as this arm's named red, exactly as designed. */
const VALIDATION_SPEC: string = "@forgetfuldrinker/validation";

async function loadValidation(arm: string): Promise<Record<string, unknown>> {
	try {
		return (await import(VALIDATION_SPEC)) as Record<string, unknown>;
	} catch (e) {
		const err = e as NodeJS.ErrnoException & { code?: string };
		throw new Error(
			`${arm} NAMED RED: @forgetfuldrinker/validation undeclared in apps/mobile — ${err.code ?? ""} ${(err.message ?? String(e)).slice(0, 140)} (the workspace dep declaration lands step 5 with D-25-1)`,
		);
	}
}

// ── §B locked sets (verbatim pins; identical to the S-family fixture source of truth) ──
const STARTER_10 = [
	"Smoke",
	"Vanilla",
	"Caramel",
	"Honey",
	"Citrus",
	"Apple & Pear",
	"Tropical Fruit",
	"Dried Fruit",
	"Spice",
	"Oak",
];
const FAMILIES_7 = [
	"Sweet",
	"Fruit",
	"Spice & Herbal",
	"Floral & Green",
	"Smoke & Earth",
	"Aged & Woody",
	"Grain",
];
const TYPE_KEYS_TEN = [
	"scotch",
	"bourbon",
	"rye",
	"rum",
	"irish",
	"other",
	"american_single_malt",
	"japanese",
	"canadian",
	"world_whisky",
];
const SCOTCH_REGIONS = ["Islay", "Speyside", "Highlands", "Lowlands", "Campbeltown", "Islands"];
const STYLE_TRIO = ["bourbon", "rye", "Tennessee"];
const PRESELECT: Record<string, string> = {
	irish: "Ireland",
	japanese: "Japan",
	canadian: "Canada",
};

// ── wire-shape accessors (DEV-final within §B; the re-anchor point) ──
interface Tag {
	id?: string;
	label?: string;
	family?: unknown;
	retired?: boolean;
}
type Lexicon = { version?: unknown; meta?: unknown; tags?: Tag[] };
type OriginType = {
	kind?: string;
	freeText?: boolean;
	options?: Array<{ name?: string; kind?: string }> | string[];
};
type Origins = { version?: unknown; meta?: unknown; types?: Record<string, OriginType> };
type Distilleries = {
	version?: unknown;
	meta?: unknown;
	distilleries?: Array<{ name?: string; types?: unknown }>;
};

const parseJson = <T>(arm: string, text: string): T => {
	try {
		return JSON.parse(text) as T;
	} catch (e) {
		throw new Error(
			`${arm}: artifact is not valid JSON — ${String(e).slice(0, 120)} (value-level malformation must be caught by the loader's Zod path, never a silent pass)`,
		);
	}
};

const optionNames = (t: OriginType): string[] =>
	Array.isArray(t.options)
		? t.options
				.map((o) => (typeof o === "string" ? o : o.name))
				.filter((n): n is string => typeof n === "string")
		: [];

function setEq(actual: readonly string[], pinned: readonly string[], label: string): void {
	const missing = pinned.filter((p) => !actual.includes(p));
	const extra = actual.filter((a) => !pinned.includes(a));
	assert.deepEqual(
		missing,
		[],
		`${label}: locked members missing from the shipped artifact: ${JSON.stringify(missing)}`,
	);
	assert.deepEqual(
		extra,
		[],
		`${label}: invented/unlocked members in the shipped artifact (closedness broken): ${JSON.stringify(extra)}`,
	);
}

const ARTIFACTS = ["distilleries.json", "flavor-lexicon.json", "origin-options.json"] as const;

// ── T1–T6 + R4 + N2 (P0/P1 per Coverage Plan; red-state column: files absent at baseline) ──
/* M4/F049: the shipped-shape contracts grouped under one suite subject
 * (lineages unchanged; assertions byte-preserved). */
describe("taxonomy artifacts: shipped-shape contracts (T1-T6)", () => {
	test("T1-census-version-provenance: three artifacts exist at the exact pinned paths; integer versions per the pinned map (distilleries 1 · flavorLexicon 3 · originOptions 1) + non-empty meta.sources each", () => {
		// Cask-flavor-visual-picker (2026-10-31): the flavor lexicon bumped 1→2
		// (eight owner-specified cask-influence tags) with its taxonomy-baseline
		// v2 sha256 row; the v1 row is preserved as legal history. Origins and
		// distilleries stay at their v1 pins — T1's per-artifact version map is
		// the re-anchor point (deviation recorded in the owning spec).
		// Exhaustive flavor coverage (2026-11-06): the lexicon bumps 2→3 (the
		// researched 46-tag expansion — spec-exhaustive-flavor-coverage.md) with
		// its v3 baseline row; v1/v2 rows stay legal history.
		const PINNED_VERSIONS: Record<string, number> = {
			"distilleries.json": 1,
			"flavor-lexicon.json": 3,
			"origin-options.json": 1,
		};
		let fieldsChecked = 0;
		for (const name of ARTIFACTS) {
			const text = requireArtifact("T1", name); // NAMED RED if absent
			const doc = parseJson<Lexicon>(`T1:${name}`, text);
			assert.ok(
				typeof doc === "object" && doc !== null,
				`T1 ${name}: the artifact must parse as a JSON object (got ${typeof doc})`,
			);
			fieldsChecked += 1;
			assert.ok(
				typeof doc.version === "number" && Number.isInteger(doc.version),
				`T1 ${name}: version must be an INTEGER (got ${JSON.stringify(doc.version)})`,
			);
			fieldsChecked += 1;
			assert.equal(
				doc.version as number,
				PINNED_VERSIONS[name],
				`T1 ${name}: the pinned version map pins version === ${PINNED_VERSIONS[name]} (got ${String(doc.version)})`,
			);
			fieldsChecked += 1;
			const sources = (doc.meta ?? {}) as { sources?: unknown };
			assert.ok(
				Array.isArray(sources.sources) && sources.sources.length > 0,
				`T1 ${name}: meta.sources must be a non-empty provenance array — empty/absent is vacuous (AD-7)`,
			);
			fieldsChecked += 1;
		}
		console.log(`[T1] files seen = ${ARTIFACTS.length}/3; fields checked = ${fieldsChecked}/12`);
	});

	test("T2-flavor-conformance: REAL lexicon starter set == §B ten exactly (no more, no less) + parses green through the schema", async () => {
		const text = requireArtifact("T2", "flavor-lexicon.json");
		const lex = parseJson<Lexicon>("T2", text);
		const tags = lex.tags ?? [];
		assert.ok(
			tags.length > 0,
			"T2: shipped lexicon carries ZERO tags — vacuous corpus (R-003 emptiness class)",
		);
		const starters = new Set<string>();
		for (const t of tags) {
			if (t.label !== undefined && STARTER_10.includes(t.label)) starters.add(t.label);
		}
		setEq([...starters].sort(), [...STARTER_10].sort(), "T2 real-lexicon starter labels");
		const mod = await loadValidation("T2"); // NAMED RED if the dep is undeclared
		const schema = mod.FlavorLexiconSchema as { safeParse(v: unknown): { success: boolean } };
		assert.ok(
			schema !== undefined,
			"T2: FlavorLexiconSchema absent from the validation public entry (lands step 5) — schema conformance unproven",
		);
		assert.equal(
			schema.safeParse(lex).success,
			true,
			"T2: REAL shipped lexicon must parse green through its own Zod schema",
		);
		console.log(
			`[T2] tags in real lexicon = ${tags.length}; starter labels matched = ${starters.size}/10`,
		);
	});

	test("T3-family-integrity-floor: closedness FIRST (all seven pinned families present, walked from the PINNED enum) THEN per-family ≥2 members + total > 0", async () => {
		const text = requireArtifact("T3", "flavor-lexicon.json");
		const lex = parseJson<Lexicon>("T3", text);
		const tags = lex.tags ?? [];
		assert.ok(
			tags.length > 0,
			"T3: shipped lexicon carries ZERO tags — vacuous corpus; refusing to pass on an empty target (no-false-green #2)",
		);
		// R-003 ordering pin: walk the PINNED enum, not the artifact's keys.
		const groups = new Map<string, number>();
		for (const f of FAMILIES_7) groups.set(f, 0);
		let multiFamily = 0;
		let offEnum = 0;
		for (const t of tags) {
			if (typeof t.family === "string") {
				if (!groups.has(t.family)) {
					offEnum += 1;
					continue;
				}
				groups.set(t.family, (groups.get(t.family) ?? 0) + 1);
			} else if (Array.isArray(t.family)) {
				multiFamily += 1; // exactly-ONE-family contract
			}
		}
		assert.equal(
			multiFamily,
			0,
			`T3: ${multiFamily} tag(s) carry MULTIPLE families — the exactly-one-family contract is broken`,
		);
		assert.equal(offEnum, 0, `T3: ${offEnum} tag(s) carry an OFF-ENUM family (closedness broken)`);
		const missingGroups = [...FAMILIES_7].filter((f) => (groups.get(f) ?? 0) === 0);
		assert.deepEqual(
			missingGroups,
			[],
			`T3: pinned families ABSENT from the shipped artifact as groups: ${JSON.stringify(missingGroups)} — closedness-first check failed`,
		);
		const underFloor = [...FAMILIES_7].filter((f) => (groups.get(f) ?? 0) < 2);
		assert.deepEqual(
			underFloor,
			[],
			`T3: families UNDER the ≥2 v1 floor: ${JSON.stringify(underFloor.map((f) => `${f}=${groups.get(f)}`))}`,
		);
		for (const f of FAMILIES_7)
			console.log(`[T3] family '${f}' members = ${groups.get(f)} (floor ≥2 held)`);
		console.log(`[T3] total tags = ${tags.length}; seven pinned families all present as groups`);
	});

	test("T4-origin-keying-shapes: real origin-options keys == ten exactly; per-type sets per §B incl. the Agricole chip + free-text markers with empty options", () => {
		const text = requireArtifact("T4", "origin-options.json");
		const doc = parseJson<Origins>("T4", text);
		const types = doc.types ?? {};
		setEq(Object.keys(types).sort(), [...TYPE_KEYS_TEN].sort(), "T4 origin-options type keys");
		assert.deepEqual(
			optionNames(types.scotch as OriginType).sort(),
			[...SCOTCH_REGIONS].sort(),
			"T4 scotch options == six pinned regions exactly",
		);
		for (const key of ["bourbon", "rye", "american_single_malt"] as const) {
			const t = types[key] as OriginType;
			assert.equal(t.kind, "style", `T4 ${key}: kind must be 'style' (verbatim founder ruling)`);
			setEq(optionNames(t).sort(), [...STYLE_TRIO].sort(), `T4 ${key} options`);
		}
		const rum = types.rum as OriginType;
		assert.ok(
			rum.options?.some(
				(o) => typeof o === "object" && o.name === "Agricole" && o.kind === "style",
			),
			"T4: the 'Agricole' style-kind chip is absent from the shipped rum set",
		);
		for (const key of ["world_whisky", "other"] as const) {
			const t = types[key] as OriginType;
			assert.ok(
				t.freeText === true || t.kind === "free",
				`T4 ${key}: must carry the free-text marker (§B glossary rule)`,
			);
			assert.equal(
				optionNames(t).length,
				0,
				`T4 ${key}: options array must be EMPTY (the closed taxonomy closes the type enum; these values stay open by glossary rule)`,
			);
		}
		console.log(
			`[T4] type keys = ${Object.keys(types).length}/10 exact; scotch regions + trio + rum chip + free-text markers all held`,
		);
	});

	test("T5-preselect-changeability: irish/japanese/canadian preselected BY NAME (Ireland/Japan/Canada), each options ⊇ {pre-selection, ≥1 alternative, Other}", () => {
		const text = requireArtifact("T5", "origin-options.json");
		const doc = parseJson<Origins>("T5", text);
		const types = doc.types ?? {};
		for (const [typeKey, country] of Object.entries(PRESELECT)) {
			const t = types[typeKey as keyof typeof types] as OriginType;
			assert.ok(t !== undefined, `T5: type ${typeKey} absent from the shipped origin-options`);
			const names = optionNames(t);
			assert.equal(
				names.length >= 3,
				true,
				`T5 ${typeKey}: options must carry ≥3 entries (pre-selection + ≥1 alternative + Other) — got ${names.length}`,
			);
			assert.ok(
				names.includes(country),
				`T5 ${typeKey}: pre-selected country '${country}' is NOT in the shipped options`,
			);
			assert.ok(
				names.includes("Other"),
				`T5 ${typeKey}: 'Other' must be among the changeable options (the preselection stays user-changeable)`,
			);
			console.log(`[T5] ${typeKey} → '${country}' present; options = [${names.join(", ")}]`);
		}
	});

	test("T6-distilleries-tagging: corpus non-empty; every record name non-empty trimmed; types non-empty ⊆ the ten-key enum + parses green through the schema", async () => {
		const text = requireArtifact("T6", "distilleries.json");
		const doc = parseJson<Distilleries>("T6", text);
		const rows = doc.distilleries ?? [];
		assert.ok(
			rows.length > 0,
			`T6: distillery corpus is EMPTY (count ${rows.length}) — non-empty by design; refusing a vacuous pass (no-false-green #2)`,
		);
		for (const r of rows) {
			assert.equal(
				typeof r.name === "string" && r.name.trim().length > 0,
				true,
				`T6: record with empty/blank name (${JSON.stringify(r.name)}) — names are non-empty trimmed strings`,
			);
			const types = Array.isArray(r.types) ? (r.types as string[]) : [];
			assert.ok(
				types.length > 0,
				"T6: record carries an EMPTY types array — every record tags ≥1 spirit type",
			);
			for (const k of types) {
				if (!TYPE_KEYS_TEN.includes(k))
					throw new Error(
						`T6: invented type key '${k}' on a distillery record — the ten-key enum is not closed`,
					);
			}
		}
		const mod = await loadValidation("T6"); // NAMED RED if the dep is undeclared
		const schema = mod.DistilleriesSchema as { safeParse(v: unknown): { success: boolean } };
		assert.ok(
			schema !== undefined,
			"T6: DistilleriesSchema absent from the validation public entry (lands step 5) — schema conformance unproven",
		);
		assert.equal(
			schema.safeParse(doc).success,
			true,
			"T6: REAL shipped distilleries must parse green through their own Zod schema",
		);
		console.log(
			`[T6] distillery records = ${rows.length}; every record name non-empty + types ⊆ ten-key enum`,
		);
	});
});

/* M4/F049: the integrity, uniqueness, and generation-consumption proofs
 * under their own suite subject. */
describe("taxonomy artifacts: integrity and consumption proofs (R4, N2, T7, G3)", () => {
	test("R4-v1-zero-retired: the REAL lexicon carries ZERO retired-marked values (explicit, with total-tag counter > 0 — the contract is the mechanism; v1 population empty per D-25-5)", async () => {
		const text = requireArtifact("R4", "flavor-lexicon.json");
		const lex = parseJson<Lexicon>("R4", text);
		const tags = lex.tags ?? [];
		assert.ok(
			tags.length > 0,
			"R4: lexicon carries ZERO tags — a 'zero retired' pass over an empty corpus is vacuous (non-vacuous-zero discipline)",
		);
		const retired = tags.filter((t) => t.retired === true);
		assert.deepEqual(
			retired.map((t) => t.id),
			[],
			`R4: v1 ships ${retired.length} RETIRED-marked value(s): ${JSON.stringify(retired.map((t) => t.id))} — D-25-5 pins the v1 retired population EMPTY (the mechanism is what ships, not the population)`,
		);
		const mod = await loadValidation("R4"); // NAMED RED if the dep is undeclared
		assert.ok(
			mod.resolveTagLabel !== undefined || mod.activeTags !== undefined,
			"R4: retirement helpers absent from the validation public entry (land step 5 with the S/R wave) — the mechanism half unproven",
		);
		console.log(`[R4] total tags = ${tags.length}; retired-marked values = 0 (non-vacuous zero)`);
	});

	test("N2-json-no-network-literals: the three artifact files scanned for network URL literals ⇒ ZERO matches (per-file byte counters; closes check-network-ban's verified JSON scope gap)", () => {
		const LITERALS = ["http://", "https://", "ws://", "wss://"];
		let bytesTotal = 0;
		for (const name of ARTIFACTS) {
			const text = requireArtifact("N2", name); // NAMED RED if absent
			assert.ok(
				text.length > 0,
				`N2: ${name} is ZERO BYTES — vacuous scan target (no-false-green #2)`,
			);
			bytesTotal += text.length;
			for (const lit of LITERALS) {
				const idx = text.indexOf(lit);
				assert.equal(
					idx,
					-1,
					`N2: ${name} carries the network literal '${lit}' at offset ${idx} — AD-1 offline-always is structural over bundled bytes too`,
				);
			}
			console.log(`[N2] ${name}: bytes scanned = ${text.length}; network literals found = 0`);
		}
		console.log(`[N2] total bytes scanned across artifacts = ${bytesTotal}`);
	});

	// ── T7 (A1, P0; Coverage Plan A1 row — identifier-uniqueness census over shipped v1) ──
	// Baseline semantics at this step-4 RE-ENTRY (design §A1-6, binding): GREEN at baseline — shipped v1 was
	// independently re-censused in design Addendum A1 (§A1-3: lexicon ids 16/16 · distillery names 34/34 · all
	// option sites unique; free entries length 0). This arm is the positive half of closure over SHIPPED content —
	// a drift guard against a future compile that ships duplicates.

	test("T7-uniqueness-census (A1): shipped v1 ⇒ per-collection unique-count == total with printed unique/total pairs (lexicon ids · distillery names · option names at all eight non-free type sites; free entries pinned empty via T4 cross-ref); any mismatch REDs naming the collection + first duplicated identifier", () => {
		const reds: string[] = [];
		const pairs: string[] = [];
		let collectionsCensused = 0;

		/** Census one repeatable collection: every pair asserts unique === total && total > 0 for non-empty
		 * collections (no-false-green #2 — counters printed verbatim so vacuity is visible); a mismatch names the
		 * collection + first duplicated identifier. */
		const census = (collection: string, rawValues: Array<unknown>): void => {
			collectionsCensused += 1;
			if (rawValues.length === 0) {
				reds.push(
					`T7: collection '${collection}' is EMPTY in the shipped v1 — vacuous census target (no-false-green #2); a non-empty repeatable collection was expected here`,
				);
				pairs.push(`${collection}: unique/total = 0/0 (EMPTY)`);
				return;
			}
			const total = rawValues.length;
			const seen = new Set<unknown>();
			let unique = 0;
			const firstDups: string[] = [];
			for (const v of rawValues) {
				if (typeof v !== "string" || v.length === 0) {
					reds.push(
						`T7: collection '${collection}' carries a missing/empty identifier — uniqueness not judgeable at that entry (upstream shape defect; the schema-level check should have caught it)`,
					);
					continue;
				}
				if (seen.has(v)) {
					if (!firstDups.includes(v)) firstDups.push(v);
				} else {
					seen.add(v);
					unique += 1;
				}
			}
			pairs.push(`${collection}: unique/total = ${unique}/${total}`);
			if (unique !== total) {
				reds.push(
					`T7: collection '${collection}' carries DUPLICATED identifiers — unique ${unique} < total ${total}; first duplicated identifier(s): ${firstDups.map((d) => `'${d}'`).join(", ")} (A1 closedness ruling violated in shipped content)`,
				);
			}
		};

		const lex = parseJson<Lexicon>("T7", requireArtifact("T7", "flavor-lexicon.json"));
		census(
			"flavor-lexicon tag ids",
			(lex.tags ?? []).map((t) => t.id),
		);
		const dist = parseJson<Distilleries>("T7", requireArtifact("T7", "distilleries.json"));
		census(
			"distilleries record names",
			(dist.distilleries ?? []).map((r) => r.name),
		);
		const origins = parseJson<Origins>("T7", requireArtifact("T7", "origin-options.json"));
		const types = origins.types ?? {};
		for (const key of [
			"scotch",
			"bourbon",
			"rye",
			"american_single_malt",
			"rum",
			"irish",
			"japanese",
			"canadian",
		] as const) {
			census(`origin-options ${key} option names`, optionNames(types[key] as OriginType));
		}
		for (const key of ["world_whisky", "other"] as const) {
			assert.equal(
				optionNames(types[key] as OriginType).length,
				0,
				`T7 ${key}: free-entry options must be length 0 (T4 cross-ref — the closed taxonomy closes the type enum; these values stay open by glossary rule)`,
			);
		}
		for (const p of pairs) console.log(`[T7] ${p}`);
		console.log(
			`[T7] collections censused = ${collectionsCensused} (lexicon ids · distillery names · 8 non-free option sites; free entries pinned empty ×2 via T4 cross-ref)`,
		);
		// Control (no-false-green #3 · L5 pattern): the dup-detection branch must DISCRIMINATE — probe it with a synthetic
		// duplicated collection and require exactly ONE named red, then strip the probe's contribution so the shipped-v1 gate
		// below sees real-data results only. Probe B4 proved that without this, a neutralized branch leaves a live duplicate
		// unenforced (the pair prints "34/35" while the arm stays green over sibling-red noise).
		const redsBefore = reds.length;
		census("T7 self-control (synthetic duplicate)", ["dup-probe", "dup-probe"]);
		assert.equal(
			reds.length - redsBefore,
			1,
			`T7 control: dup-detection produced ${reds.length - redsBefore} red(s) for a synthetic duplicated collection — expected exactly 1 (branch neutralized/corrupted; no-false-green #2); the arm would pass vacuously over shipped duplicates`,
		);
		assert.match(
			String(reds[redsBefore]),
			/DUPLICATED identifiers.*'dup-probe'/,
			`T7 control: the synthetic-duplicate red does not name the duplicated identifier — saw: ${String(reds[redsBefore]).slice(0, 160)}`,
		);
		reds.length = redsBefore; // strip probe contribution (the gate below sees shipped-v1 results only)
		collectionsCensused -= 1; // restore the printed counter's value to the real-data census count
		assert.equal(
			reds.length,
			0,
			`T7: shipped v1 carries ${reds.length} uniqueness violation(s) — ${reds.join(" | ")}`,
		);
	});

	// ────────────────────────────────────────────────────────────────────────────────────────────────
	// Story 2.6 (G3 — design §E/§C + D-26-5 consuming-host proof). ADDITIVE block: every pre-existing
	// T/R4/N2/T7 test above stays byte-identical and still green = the extension-not-replacement proof
	// (a new suite's self-consumption does NOT satisfy D-26-5; this named baseline suite IS the witness).
	// RED at baseline (NAMED): @forgetfuldrinker/test-utils is UNDECLARED in apps/mobile until step 5
	// promotes it (D-26-4) and the generator export is absent from the placeholder entry — each stage
	// named distinctly; never a vacuous skip.
	// Re-aim of record (ATDD checklist deviation): design §E's "value-validated through the validation
	// public entry" is unsatisfiable at baseline — validation carries ONLY the taxonomy schema families
	// (the `entry` family is deferred to E3/E7); this story therefore pins its OWN entry contract in
	// test-utils and G3 value-validates every generated entry against that pinned shape here.

	const TEST_UTILS_SPEC: string = "@forgetfuldrinker/test-utils"; // non-literal specifier (same discipline as VALIDATION_SPEC above)

	async function loadTestUtils(arm: string): Promise<Record<string, unknown>> {
		try {
			return (await import(TEST_UTILS_SPEC)) as Record<string, unknown>;
		} catch (e) {
			const err = e as NodeJS.ErrnoException;
			assert.fail(
				`${arm} NAMED RED: @forgetfuldrinker/test-utils undeclared in apps/mobile — ${err.code ?? ""} ${String(err.message).slice(0, 140)} (the workspace dep promotion lands step 5 with D-26-4)`,
			);
			throw err; // unreachable: assert.fail throws AssertionError
		}
	}

	test("G3-generator-consumption-proof: THIS named baseline suite consumes the generator through the PUBLIC ENTRY only (package root — no deep imports) and value-validates every generated entry against the pinned Entry contract", async () => {
		const mod = await loadTestUtils("G3");
		assert.equal(
			mod.PACKAGE_NAME,
			"test-utils",
			"G3 NAMED RED: resolved module is NOT @forgetfuldrinker/test-utils' public entry (deep import or wrong resolution — D-26-5 consumes the PUBLIC ENTRY only)",
		);
		const gen = mod.generateCatalogFixture;
		assert.equal(
			typeof gen,
			"function",
			"G3 NAMED RED: export 'generateCatalogFixture' absent from the public entry — the catalog-fixture-generator family lands step 5 (design §E)",
		);
		const entries = JSON.parse(
			JSON.stringify((gen as (s?: unknown) => unknown)(20_260_828)),
		) as Array<Record<string, unknown>>;
		console.log(`[G3] entries consumed via public entry = ${entries.length}`);
		assert.ok(
			entries.length >= 500,
			`G3 NAMED RED: only ${entries.length} entries generated — the ≥500 floor is unmet`,
		);
		// value-level conformance through the pinned Entry contract (this story's pin — see re-aim note above):
		let conformed = 0;
		const bad: string[] = [];
		for (const [i, e] of entries.entries()) {
			const failed: string[] = [];
			if (typeof e.id !== "string" || e.id.length === 0) failed.push(`id=${String(e.id)}`);
			if (typeof e.label !== "string" || e.label.length === 0)
				failed.push(`label=${String(e.label)}`);
			if (typeof e.createdAtMs !== "number" || !Number.isFinite(e.createdAtMs) || e.createdAtMs < 0)
				failed.push(`createdAtMs=${String(e.createdAtMs)}`);
			if (failed.length === 0) conformed += 1;
			else bad.push(`entry[${i}] ${failed.join(" | ")}`);
		}
		console.log(
			`[G3] entries conformed = ${conformed}/${entries.length}${bad.length ? ` · first non-conforming: ${bad.slice(0, 3).join("; ")}` : ""}`,
		);
		assert.equal(
			conformed,
			entries.length,
			"G3 NAMED RED: generated entries do not conform to the pinned Entry contract (id/label/createdAtMs) — every entry must be volume-proof-ready for E4",
		);
	});
});
