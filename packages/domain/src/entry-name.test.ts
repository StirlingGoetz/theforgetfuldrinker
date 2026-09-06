import assert from "node:assert/strict";
import { describe, test } from "node:test";

import * as domainEntry from "./index.ts";

type DisplayNameInput = Readonly<{
	typeLabel: string;
	nameOverride?: string | null | undefined;
	distillery?: string | null | undefined;
	expression?: string | null | undefined;
}>;

type DeriveEntryName = (input: DisplayNameInput) => string;

const VISIBLE_TYPE_LABELS = [
	"Scotch",
	"Bourbon",
	"Rye",
	"Rum",
	"Irish",
	"Other",
	"American Single Malt",
	"Japanese",
	"Canadian",
	"World Whisky",
] as const;

const ABSENT_FACTS = [undefined, null, "", " \t\n "] as const;

function namingContract(): DeriveEntryName {
	const candidate = (domainEntry as unknown as Record<string, unknown>).deriveEntryName;
	assert.equal(
		typeof candidate,
		"function",
		"Story 3.7 requires deriveEntryName on the @forgetfuldrinker/domain public entry",
	);
	return candidate as DeriveEntryName;
}

function independentExpected(input: DisplayNameInput): string {
	const override = input.nameOverride?.trim();
	if (override) return override;
	const identity = [input.distillery?.trim(), input.expression?.trim()].filter(
		(value): value is string => Boolean(value),
	);
	return identity.length > 0 ? identity.join(" ") : `Untitled ${input.typeLabel}`;
}

describe("Story 3.7 derived entry naming through the public domain contract", () => {
	test("3.7-U01 [P0] a trimmed override wins and authored Unknown remains data", () => {
		const deriveEntryName = namingContract();
		assert.equal(
			deriveEntryName({
				typeLabel: "Scotch",
				nameOverride: "  Unknown Reserve  ",
				distillery: "Ignored Distillery",
				expression: "Ignored Expression",
			}),
			"Unknown Reserve",
		);
	});

	test("3.7-U02 [P0] distillery and expression trim only outer whitespace and join once", () => {
		const deriveEntryName = namingContract();
		assert.equal(
			deriveEntryName({
				typeLabel: "Japanese",
				nameOverride: "  ",
				distillery: "  蒸留所  A  ",
				expression: "  Cask ÉDITION  ",
			}),
			"蒸留所  A Cask ÉDITION",
		);
	});

	test("3.7-U03 [P0] either identity fact stands alone across every absent counterpart", () => {
		const deriveEntryName = namingContract();
		for (const absent of ABSENT_FACTS) {
			assert.equal(
				deriveEntryName({ typeLabel: "Rye", distillery: "  River Bend  ", expression: absent }),
				"River Bend",
			);
			assert.equal(
				deriveEntryName({ typeLabel: "Rum", distillery: absent, expression: "  Solera 23  " }),
				"Solera 23",
			);
		}
	});

	test("3.7-U04 [P0] all absent identity cross-products produce the exact non-Unknown fallback", () => {
		const deriveEntryName = namingContract();
		for (const nameOverride of ABSENT_FACTS) {
			for (const distillery of ABSENT_FACTS) {
				for (const expression of ABSENT_FACTS) {
					const actual = deriveEntryName({
						typeLabel: "American Single Malt",
						nameOverride,
						distillery,
						expression,
					});
					assert.equal(actual, "Untitled American Single Malt");
					assert.ok(actual.length > 0);
					assert.equal(actual.includes("Unknown"), false);
				}
			}
		}
	});

	test("3.7-U05 [P1] deterministic corpus matches an independent precedence oracle", () => {
		const deriveEntryName = namingContract();
		const optionalValues = [undefined, null, "", "   ", "  Alpha  ", "Beta  Two"] as const;
		let cases = 0;
		for (const nameOverride of optionalValues) {
			for (const distillery of optionalValues) {
				for (const expression of optionalValues) {
					const input = { typeLabel: "Canadian", nameOverride, distillery, expression } as const;
					const expected = independentExpected(input);
					assert.equal(deriveEntryName(input), expected);
					assert.equal(deriveEntryName(input), expected, "repeated calls are deterministic");
					cases += 1;
				}
			}
		}
		assert.equal(cases, 216, "non-vacuity: the complete 6×6×6 corpus ran");
	});

	test("3.7-U06 [P1] a frozen input remains structurally unchanged", () => {
		const deriveEntryName = namingContract();
		const input = Object.freeze({
			typeLabel: "Irish",
			nameOverride: null,
			distillery: "  Quiet Mill  ",
			expression: "  Batch  7  ",
		});
		const before = JSON.stringify(input);
		assert.equal(deriveEntryName(input), "Quiet Mill Batch  7");
		assert.equal(JSON.stringify(input), before);
	});

	test("3.7-U07 [P0] all canonical visible labels remain exact in fallbacks", () => {
		const deriveEntryName = namingContract();
		for (const typeLabel of VISIBLE_TYPE_LABELS) {
			assert.equal(deriveEntryName({ typeLabel }), `Untitled ${typeLabel}`);
		}
		assert.equal(
			deriveEntryName({ typeLabel: "american_single_malt" }),
			"Untitled american_single_malt",
			"the helper consumes a display-ready label and never reformats a wire key",
		);
	});
});
