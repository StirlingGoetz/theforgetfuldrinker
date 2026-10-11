import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";

import { strings } from "./en.ts";

// ATDD Story 2.2 AC3 voice rules (UX-DR6 groundwork; design R-005 discipline).
// Four rejection classes over the REAL seeded module, each with matcher-sensitivity
// probes (the matcher must FIRE on synthetic violations) and negative-discipline
// PASS arms (the matcher must NOT false-fire on legitimate neighboring copy).
// RED phase: this file fails at the import — apps/mobile/src/strings/en.ts is
// absent until DEV authors the module (never a config failure).

const ALL_VALUES = () => Object.values(strings).filter((v): v is string => typeof v === "string");

/** Whole-word, case-insensitive "Oops" — \b keeps "Scoops"/"Whoops" legal. */
const OOPS_RE = /\boops\b/i;

/** Bare-label rule: the ban is on a value equal to exactly "OK"/"Cancel", never on the words inside fuller copy. */
function isBareOkOrCancel(value: string): boolean {
	const t = value.trim().toLowerCase();
	return t === "ok" || t === "cancel";
}

function escapeRegExp(literal: string): string {
	return literal.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function brandMatcher(brand: string): RegExp {
	return new RegExp(`\\b${escapeRegExp(brand)}\\b`, "i");
}

function denyList(): string[] {
	const raw = readFileSync(join(import.meta.dirname, "brand-denylist.fixture.jsonc"), "utf8");
	// Tiny JSONC reader (stdlib only): the fixture header carries the curation rule.
	const stripped = raw.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'])\/\/.*$/gm, "$1");
	return JSON.parse(stripped) as string[];
}

// F084 (M4): the file's arms grouped under one module subject
// (suite-level failure label; interleaved harness defs ride inside the
// describe scope; assertions byte-preserved, nothing moved).
describe("voice rules: no Oops/exclamation/brand/bare-OK (NFR-13)", () => {
	test("voice: no value says 'Oops' (case-insensitive, whole-word — no false positives)", () => {
		const values = ALL_VALUES();
		assert.ok(values.length > 0, "non-vacuity: values must exist before the Oops sweep");
		for (const value of values) {
			assert.doesNotMatch(
				value,
				OOPS_RE,
				`voice rule breach — blame-free copy never says "Oops": ${JSON.stringify(value)}`,
			);
		}
		// Matcher-sensitivity probes: the rule must FIRE on a synthetic violation.
		assert.match("Oops — that went wrong.", OOPS_RE, "Oops rule must fire on a genuine breach");
		assert.match("oops", OOPS_RE, "Oops rule is case-insensitive");
		// Negative-discipline PASS arms: unrelated words containing the letters must pass.
		for (const legit of ["Scoops of raspberry ripple", "Whoops there it was", "Hoopla aside"]) {
			assert.doesNotMatch(
				legit,
				OOPS_RE,
				`Oops rule false-fired on legitimate copy: ${JSON.stringify(legit)}`,
			);
		}
		console.log(
			`[voice] no-Oops rule: ${values.length} values clean, sensitivity + 3 negatives verified`,
		);
	});

	test("voice: no value contains an exclamation mark", () => {
		const values = ALL_VALUES();
		assert.ok(values.length > 0, "non-vacuity: values must exist before the ! sweep");
		for (const value of values) {
			assert.ok(
				!value.includes("!"),
				`voice rule breach — calm copy never shouts: ${JSON.stringify(value)}`,
			);
		}
		// Sensitivity probe: synthetic "!" copy must be classified as a breach.
		assert.ok("Great job!".includes("!"), "exclamation probe sanity (the ! channel is observable)");
		console.log(`[voice] no-exclamation rule: ${values.length} values clean`);
	});

	test("voice: no value names a brand (whole-word, case-insensitive, against the maintained deny-list)", () => {
		const brands = denyList();
		// Non-vacuity of the fixture itself — the brand arm must never run against an empty list.
		assert.ok(brands.length > 0, "brand deny-list fixture must be non-empty (maintained data)");
		for (const brand of brands) {
			assert.ok(
				typeof brand === "string" && brand.length >= 3,
				`deny-list entries are distinctive marks (≥3 chars): ${JSON.stringify(brand)}`,
			);
		}
		const values = ALL_VALUES();
		assert.ok(values.length > 0, "non-vacuity: values must exist before the brand sweep");
		let checks = 0;
		for (const value of values) {
			for (const brand of brands) {
				assert.doesNotMatch(
					value,
					brandMatcher(brand),
					`voice rule breach — app copy never names brand "${brand}": ${JSON.stringify(value)}`,
				);
				checks += 1;
			}
		}
		// Matcher-sensitivity probes: must FIRE on a synthetic brand sentence, for every mark.
		for (const brand of brands) {
			assert.match(
				`Now available via ${brand}.`,
				brandMatcher(brand),
				`brand rule must fire on a genuine "${brand}" breach`,
			);
		}
		// Negative-discipline PASS arms: brand substrings inside unrelated words must pass
		// (word-boundary discipline — "exposition" is not "Expo", "googled" is not "Google").
		for (const legit of [
			"A map exposition entry",
			"metadata fields",
			"googled maps data",
			"amazonian heightmaps",
		]) {
			for (const brand of brands) {
				assert.doesNotMatch(
					legit,
					brandMatcher(brand),
					`brand rule false-fired "${brand}" inside legitimate copy: ${JSON.stringify(legit)}`,
				);
			}
		}
		console.log(
			`[voice] brand rule: ${values.length} values × ${brands.length} deny-list entries = ${checks} checks clean`,
		);
	});

	test("voice: deny-list discipline — entries trimmed, de-duplicated, never mutually subsuming (R-005 curation)", () => {
		// Curation discipline for the MAINTAINED deny-list (fixture header rule). A
		// list that duplicates a mark, ships untrimmed whitespace, or nests one mark
		// inside another ("Meta" inside a longer entry) is silently unmaintained data
		// — this arm keeps the maintained-fixture contract observable.
		const brands = denyList();
		assert.ok(brands.length > 0, "deny-list non-empty (non-vacuity guard)");
		for (const brand of brands) {
			assert.equal(
				brand,
				brand.trim(),
				`deny-list entries are pre-trimmed: ${JSON.stringify(brand)}`,
			);
			assert.ok(
				brand.length >= 3,
				`deny-list entries are distinctive marks (>=3 chars): ${JSON.stringify(brand)}`,
			);
		}
		// De-duplication after case-fold: two entries differing only by case are one mark listed twice.
		const folded = brands.map((b) => b.toLowerCase());
		assert.equal(
			new Set(folded).size,
			folded.length,
			`deny-list holds no duplicate marks (case-insensitive): ${JSON.stringify(brands)}`,
		);
		// Non-subsumption under the SAME whole-word semantics the voice arm matches
		// with (6b TR-2 — handed-over scrutiny item c): a longer entry is redundant
		// only when the shorter mark's own whole-word matcher fires inside it
		// ("Meta" inside "Meta Platform" — every firing of the longer phrase is a
		// firing of the shorter mark). A substring test over-rejects DISTINCT marks:
		// \bMeta\b never fires inside "MetaMask", so a word-internal extension is
		// legitimate copy a curated list may legitimately name. The predicate below
		// therefore applies brandMatcher, never String.includes.
		let pairs = 0;
		for (const a of folded) {
			for (const b of folded) {
				if (a === b) continue;
				pairs += 1;
				if (brandMatcher(a).test(b)) {
					assert.fail(
						`deny-list entry "${a}" subsumes entry "${b}" — keep distinctive, non-nesting marks only`,
					);
				}
			}
		}
		// Matcher-sensitivity probes: the predicate must FIRE on a genuinely
		// redundant phrase and stay SILENT on word-internal extensions (the
		// distinct-mark class the substring form wrongly rejected).
		assert.ok(
			brandMatcher("meta").test("meta platform"),
			"subsumption predicate must fire on a truly redundant phrase",
		);
		assert.ok(
			!brandMatcher("meta").test("metamask"),
			"subsumption predicate must NOT fire on a word-internal extension (distinct mark)",
		);
		console.log(
			`[voice] deny-list discipline: ${brands.length} marks, ${pairs} ordered pairs checked — trimmed, deduped, non-subsuming`,
		);
	});

	test("voice: no value is a BARE 'OK' or 'Cancel' (the ban is on bare labels, not on the words in fuller copy)", () => {
		const values = ALL_VALUES();
		assert.ok(values.length > 0, "non-vacuity: values must exist before the bare-label sweep");
		// Story 7.5 SANCTIONED EXCEPTION (recorded reason): the confirmation gate's
		// [Cancel] label is FOUNDER-FROZEN copy (epics Story 7.5 / PRD L607 — the
		// replace-with-confirmation gate's frozen verbatim bytes, byte-pinned by the
		// 7.5 CPIN census in services/backup/structure.test.ts). The bare-label
		// rule's intent — "copy must say what happens" — is carried by the gate's
		// full body directly above the paired buttons ("This will replace your
		// current record ({m} entries) with {n} entries from {date}…") and the
		// paired [Restore] action names the consequence; the bare word stays the
		// OS-conventional dismiss label the founder froze. The exception is
		// KEY-scoped to this one cell, never a value pattern — every other cell
		// stays swept, and the matcher probes below stay intact.
		const founderFrozenBareLabelKeys = new Set<string>(["settingsRestoreGateCancelLabel"]);
		let swept = 0;
		for (const [key, value] of Object.entries(strings)) {
			if (typeof value !== "string") continue;
			if (founderFrozenBareLabelKeys.has(key)) continue;
			assert.ok(
				!isBareOkOrCancel(value),
				`voice rule breach — bare OK/Cancel labels are forbidden (copy must say what happens): ${JSON.stringify(value)}`,
			);
			swept += 1;
		}
		assert.ok(
			swept === values.length - founderFrozenBareLabelKeys.size,
			"non-vacuity: the sweep covered every non-exempt string value exactly once",
		);
		// Matcher-sensitivity probes: must FIRE on bare forms (trim + case-insensitive).
		for (const bare of ["OK", "ok", " OK ", "Cancel", "CANCEL", "  cancel"]) {
			assert.ok(isBareOkOrCancel(bare), `bare-label rule must fire on ${JSON.stringify(bare)}`);
		}
		// Negative-discipline PASS arms: the words inside fuller copy are legal.
		for (const fuller of [
			"Cancel anytime — your record stays.",
			"It's OK to go back.",
			"Okay, noted",
		]) {
			assert.ok(
				!isBareOkOrCancel(fuller),
				`bare-label rule false-fired on fuller copy: ${JSON.stringify(fuller)}`,
			);
		}
		console.log(
			`[voice] bare-OK/Cancel rule: ${swept} values clean (1 founder-frozen exception: settingsRestoreGateCancelLabel), 6 firing + 3 negative probes verified`,
		);
	});
});
