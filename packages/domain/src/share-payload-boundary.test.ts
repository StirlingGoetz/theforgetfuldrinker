import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, test } from "node:test";
import {
	FLAVOR_LABELS,
	loadComposer,
	ORIGIN_LABELS,
	options,
	SHORT_MONTHS,
	snap,
	TYPE_LABELS,
	VERDICT_LOOP,
} from "./share-payload-fixtures.ts";

// H5/F025 lineage: the sparse-degradation (6.2-UNIT-004), fail-closed
// scaffold (6.2-UNIT-005 D9), and purity/fail-closed DEV suites, split from
// `share-payload.test.ts` (same directory, same shared harness; the FS-reading
// purity arms keep their exact relative paths — the directory is unchanged).

describe("share-payload: sparse degradation (6.2-UNIT-004 red scaffold)", () => {
	test("U04-1 verdict-only friend: {category} is the type label alone, NO generic word invented (D3)", async () => {
		const compose = await loadComposer();
		// 6.2 scaffold correction SC-03 (recorded in the atdd-checklist-6-2
		// corrections log, never silent): a degenerate verdict-only entry is
		// UNNAMED (all three identity facts absent), so D5's per-verdict
		// date-join intro applies — the sibling arm U01-4 pins exactly that
		// shape for unnamed friends. The original expected bytes
		// ("I loved this Other:") omitted the date join. The corrected bytes
		// keep the arm's intent (the {category} type fill "Other", no generic
		// word invented) and conform to the frozen cells 5/8.
		assert.equal(
			compose(snap({ verdict: "Loved", type: "other" }), "friend", options()),
			"I loved this Other, logged 30 Jul 2026.",
			"degenerate verdict-only entry composes the guaranteed type fill — no generic arm, no invented copy (unnamed date-join per D5)",
		);
		assert.equal(
			compose(snap({ verdict: "Disliked", type: "other" }), "friend", options()),
			"I disliked this Other, logged 30 Jul 2026.",
		);
	});

	test("U04-2 verdict-only find-similar: story-pinned example byte-exact", async () => {
		const compose = await loadComposer();
		assert.equal(
			compose(snap({ verdict: "Fine", type: "other" }), "ai-find-similar", options()),
			"Find me other Others similar to one I Fine: (Other). Suggest bottles with a one-line reason each.",
		);
	});

	test("U04-3 sparse arms: tags-only / poles-only / origin-absent compose with absent parts omitted, never invented", async () => {
		const compose = await loadComposer();
		assert.equal(
			compose(
				snap({ name_override: "Owner Name", flavor_tags: JSON.stringify(["flavor-peat"]) }),
				"friend",
				options(),
			),
			"I loved this single malt:\nOwner Name\nPeat.",
		);
		assert.equal(
			compose(
				snap({ name_override: "Owner Name", slider_smooth_punchy: 0.9 }),
				"friend",
				options(),
			),
			"I loved this single malt:\nOwner Name\nPunchy.",
		);
		// unnamed + no experience at all -> single-line intro only
		assert.equal(
			compose(snap({ verdict: "Liked", type: "bourbon" }), "friend", options()),
			"I liked this Bourbon, logged 30 Jul 2026.",
		);
		// find-similar tags-alone degradation with unknown type verbatim
		assert.equal(
			compose(
				snap({
					verdict: "Liked",
					type: "mystery spirit",
					flavor_tags: JSON.stringify(["flavor-vanilla"]),
				}),
				"ai-find-similar",
				options(),
			),
			"Find me other mystery spirits similar to one I Liked: (mystery spirit) — Vanilla. Suggest bottles with a one-line reason each.",
		);
	});

	test("U04-4 unknown/retired ids: unresolvable tags contribute nothing (D6a); retired origin id rides VERBATIM via the injected resolver (D6b)", async () => {
		const compose = await loadComposer();
		assert.equal(
			compose(
				snap({
					name_override: "Owner Name",
					origin: "legacy-origin-9",
					flavor_tags: JSON.stringify(["flavor-gone", "flavor-peat"]),
				}),
				"friend",
				options(),
			),
			"I loved this legacy-origin-9 single malt:\nOwner Name\nPeat.",
			"retired origin id rides verbatim (the entry HAS an origin); unresolvable tag id contributes nothing",
		);
		assert.equal(
			compose(
				snap({ verdict: "Liked", type: "scotch", flavor_tags: JSON.stringify(["flavor-gone"]) }),
				"ai-find-similar",
				options(),
			),
			"Find me other Scotchs similar to one I Liked: (Scotch). Suggest bottles with a one-line reason each.",
			"all tags unresolvable -> tags fragment absent under the pinned omission rules",
		);
	});
});

// ---------------------------------------------------------------------------
// D9 malformed-call TypeError corpus (6.2-UNIT-005 scaffold subset — the
// assignment's template-output family carries this corpus; U05-1/2/4 land WITH
// the composer per the brief)
// ---------------------------------------------------------------------------
describe("share-payload: fail-closed boundary (6.2-UNIT-005 scaffold subset, D9)", () => {
	test("U05-3a structurally invalid calls raise TypeError: non-object snapshot / unknown target / blank-or-non-string type / verdict outside VERDICTS", async () => {
		const compose = await loadComposer();
		for (const bad of [null, undefined, 42, "row", []]) {
			assert.throws(
				() => compose(bad, "friend", options()),
				TypeError,
				`snapshot ${JSON.stringify(bad)} must fail closed`,
			);
		}
		for (const target of ["buddy", "ai", "", null, 42]) {
			assert.throws(
				() => compose(snap({ name_override: "Owner Name" }), target as string, options()),
				TypeError,
				`unknown target ${JSON.stringify(target)} must fail closed`,
			);
		}
		for (const type of ["", "   ", null, 42, undefined]) {
			assert.throws(
				() => compose(snap({ type }), "friend", options()),
				TypeError,
				`blank/non-string type ${JSON.stringify(type)} must fail closed (D3)`,
			);
		}
		for (const verdict of ["loved", "LOVED", "Great", "", null, 42]) {
			assert.throws(
				() => compose(snap({ verdict, name_override: "Owner Name" }), "friend", options()),
				TypeError,
				`verdict ${JSON.stringify(verdict)} outside VERDICTS must fail closed`,
			);
		}
	});

	test("U05-3b structurally invalid injected options raise TypeError: missing/non-string template cells, non-function resolvers, unnamed-friend unparseable date", async () => {
		const compose = await loadComposer();
		const missingCell = options();
		delete (missingCell as Record<string, unknown>).shareFriendIntroLoved;
		assert.throws(
			() => compose(snap({ name_override: "Owner Name" }), "friend", missingCell),
			TypeError,
			"missing template cell must fail closed",
		);
		const badCell = options({ shareBuyTemplate: 42 });
		assert.throws(
			() => compose(snap({ name_override: "Owner Name" }), "ai-buy", badCell),
			TypeError,
			"non-string template cell must fail closed",
		);
		const badResolver = options({ flavorLabelFor: 42 });
		assert.throws(
			() => compose(snap({ name_override: "Owner Name" }), "friend", badResolver),
			TypeError,
			"non-function resolver must fail closed",
		);
		const badDate = options({ dateFor: () => null });
		assert.throws(
			() => compose(snap({}), "friend", badDate),
			TypeError,
			"dateFor returning null in the unnamed friend arm is a structurally invalid call (D5)",
		);
	});
});

// ---------------------------------------------------------------------------
// 6.2-UNIT-005 DEV additions (story Task 6 — the scaffold owns U05-3; these
// arms land WITH the composer per the brief and never weaken a scaffold
// assertion): U05-1 determinism, U05-2 input immutability, U05-4 import/
// purity census + public-entry-export-only pin.
// ---------------------------------------------------------------------------
describe("share-payload: purity and fail-closed boundary (6.2-UNIT-005 DEV additions)", () => {
	function deepFreeze<T>(value: T): T {
		if (value !== null && typeof value === "object") {
			for (const key of Object.keys(value as object)) {
				deepFreeze((value as Record<string, unknown>)[key]);
			}
			Object.freeze(value);
		}
		return value;
	}

	test("U05-1 determinism: same-in/same-out forever across repeated and structurally-equal calls", async () => {
		const compose = await loadComposer();
		const named = snap({
			verdict: "Loved",
			origin: "islay",
			name_override: "Ardbeg 10",
			flavor_tags: JSON.stringify(["flavor-peat", "flavor-smoke"]),
			slider_sweet_dry: 0.25,
			slider_light_full: 0.75,
		});
		const first = compose(named, "friend", options()) as string;
		assert.equal(
			compose(named, "friend", options()),
			first,
			"the same objects compose identically",
		);
		assert.equal(
			compose(snap(JSON.parse(JSON.stringify(named))), "friend", options()),
			first,
			"structurally-equal fresh inputs compose identically",
		);
		assert.equal(
			compose(named, "ai-find-similar", options()),
			compose(snap(JSON.parse(JSON.stringify(named))), "ai-find-similar", options()),
			"determinism holds across targets",
		);
	});

	test("U05-2 input immutability: a deeply frozen snapshot + options compose successfully and stay structurally unchanged", async () => {
		const compose = await loadComposer();
		const frozenSnapshot = deepFreeze(
			snap({
				verdict: "Liked",
				origin: "speyside",
				name_override: "Owner Name",
				flavor_tags: JSON.stringify(["flavor-peat"]),
				slider_light_full: 0.8,
			}),
		);
		const frozenOptions = deepFreeze(options());
		const beforeSnapshot = JSON.stringify(frozenSnapshot);
		const beforeOptions = JSON.stringify(frozenOptions, (_key, value) =>
			typeof value === "function" ? "fn" : value,
		);
		const out = compose(frozenSnapshot, "friend", frozenOptions) as string;
		assert.ok(typeof out === "string" && out.length > 0, "frozen inputs still compose");
		assert.equal(
			JSON.stringify(frozenSnapshot),
			beforeSnapshot,
			"the snapshot was never mutated (a mutation attempt would throw on frozen data)",
		);
		assert.equal(
			JSON.stringify(frozenOptions, (_key, value) => (typeof value === "function" ? "fn" : value)),
			beforeOptions,
			"the injected options were never mutated",
		);
	});

	test("U05-4 import/purity census: no runtime/network/token-only-banned imports in the composer source; the public entry is the only in-package consumer", async () => {
		const composerPath = new URL("./share-payload.ts", import.meta.url);
		const source = readFileSync(composerPath, "utf8");
		const banned =
			/(react|react-native|expo-|from\s+["']expo["']|node:|require\(|fetch\(|XMLHttpRequest|setTimeout|setInterval|Date\.now|Math\.random|process\.)/i;
		assert.ok(!banned.test(source), "the composer source stays store-free/RN-free/IO-free (AD-9)");
		// Public-entry-export-only pin (AD-9): inside packages/domain only the
		// public entry consumes the composer module.
		const srcDir = new URL("./", import.meta.url);
		const entries = readdirSync(srcDir).filter((name) => /\.ts$/.test(name));
		let consumers = 0;
		for (const name of entries) {
			if (name === "share-payload.test.ts") continue;
			const text = readFileSync(new URL(name, srcDir), "utf8");
			if (/(?:from|import)\s+["']\.\/share-payload(?:\.ts)?["']/.test(text)) consumers += 1;
		}
		assert.equal(consumers, 1, "exactly one in-package consumer: the public entry (index.ts)");
	});
});
