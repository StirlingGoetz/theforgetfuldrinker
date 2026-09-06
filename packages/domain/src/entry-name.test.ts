import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { deriveEntryName, type EntryNameFallbackTemplate, type EntryNameInput } from "./index.ts";

const SYNTHETIC_FALLBACK_TEMPLATE = "⟦{type}⟧";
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

const REPEATED_PUBLIC_TEMPLATE = "{type} / {type}" satisfies EntryNameFallbackTemplate;

// @ts-expect-error public templates must contain the {type} token
const TOKEN_FREE_PUBLIC_TEMPLATE: EntryNameFallbackTemplate = "Untitled spirit";
// @ts-expect-error empty public templates cannot satisfy the token-bearing contract
const EMPTY_PUBLIC_TEMPLATE: EntryNameFallbackTemplate = "";
// @ts-expect-error whitespace-only public templates cannot satisfy the token-bearing contract
const WHITESPACE_PUBLIC_TEMPLATE: EntryNameFallbackTemplate = "   ";

void TOKEN_FREE_PUBLIC_TEMPLATE;
void EMPTY_PUBLIC_TEMPLATE;
void WHITESPACE_PUBLIC_TEMPLATE;

function namingInput(overrides: Partial<EntryNameInput> = {}): EntryNameInput {
	return { typeLabel: "Scotch", fallbackTemplate: SYNTHETIC_FALLBACK_TEMPLATE, ...overrides };
}

function expectedName(input: EntryNameInput): string {
	const override = input.nameOverride?.trim();
	if (override) return override;
	const identity = [input.distillery?.trim(), input.expression?.trim()].filter(
		(value): value is string => Boolean(value),
	);
	return identity.length > 0 ? identity.join(" ") : `⟦${input.typeLabel}⟧`;
}

const EXPLICIT_UNDEFINED_PUBLIC_INPUT: EntryNameInput = namingInput({
	nameOverride: undefined,
	distillery: undefined,
	expression: undefined,
});

describe("Story 3.7 derived entry naming through the public domain contract", () => {
	test("3.7-U01 [P0] a trimmed override wins and authored Unknown remains data", () => {
		assert.equal(
			deriveEntryName(
				namingInput({
					nameOverride: "  Unknown Reserve  ",
					distillery: "Ignored Distillery",
					expression: "Ignored Expression",
				}),
			),
			"Unknown Reserve",
		);
	});

	test("3.7-U02 [P0] distillery and expression trim only outer whitespace and join once", () => {
		assert.equal(
			deriveEntryName(
				namingInput({
					typeLabel: "Japanese",
					nameOverride: "  ",
					distillery: "  蒸留所  A  ",
					expression: "  Cask ÉDITION  ",
				}),
			),
			"蒸留所  A Cask ÉDITION",
		);
	});

	test("3.7-U03 [P0] either identity fact stands alone across every absent counterpart", () => {
		for (const absent of ABSENT_FACTS) {
			assert.equal(
				deriveEntryName(namingInput({ distillery: "  River Bend  ", expression: absent })),
				"River Bend",
			);
			assert.equal(
				deriveEntryName(namingInput({ distillery: absent, expression: "  Solera 23  " })),
				"Solera 23",
			);
		}
	});

	test("3.7-U04 [P0] all absent identity cross-products use caller-owned fallback copy", () => {
		for (const nameOverride of ABSENT_FACTS) {
			for (const distillery of ABSENT_FACTS) {
				for (const expression of ABSENT_FACTS) {
					const actual = deriveEntryName(
						namingInput({
							typeLabel: "American Single Malt",
							nameOverride,
							distillery,
							expression,
						}),
					);
					assert.equal(actual, "⟦American Single Malt⟧");
					assert.ok(actual.length > 0);
					assert.equal(actual.includes("Unknown"), false);
				}
			}
		}
	});

	test("3.7-U05 [P1] deterministic corpus matches an independent precedence oracle", () => {
		const optionalValues = [undefined, null, "", "   ", "  Alpha  ", "Beta  Two"] as const;
		let cases = 0;
		for (const nameOverride of optionalValues) {
			for (const distillery of optionalValues) {
				for (const expression of optionalValues) {
					const input = namingInput({
						typeLabel: "Canadian",
						nameOverride,
						distillery,
						expression,
					});
					const expected = expectedName(input);
					assert.equal(deriveEntryName(input), expected);
					assert.equal(deriveEntryName(input), expected, "repeated calls are deterministic");
					cases += 1;
				}
			}
		}
		assert.equal(cases, 216, "non-vacuity: the complete 6×6×6 corpus ran");
	});

	test("3.7-U06 [P1] a frozen input remains structurally unchanged", () => {
		const input = Object.freeze(
			namingInput({
				typeLabel: "Irish",
				nameOverride: null,
				distillery: "  Quiet Mill  ",
				expression: "  Batch  7  ",
			}),
		);
		const before = JSON.stringify(input);
		assert.equal(deriveEntryName(input), "Quiet Mill Batch  7");
		assert.equal(JSON.stringify(input), before);
	});

	test("3.7-U07 [P0] visible labels and localized template order remain caller-owned", () => {
		for (const typeLabel of VISIBLE_TYPE_LABELS) {
			assert.equal(deriveEntryName(namingInput({ typeLabel })), `⟦${typeLabel}⟧`);
		}
		assert.equal(
			deriveEntryName(namingInput({ typeLabel: "american_single_malt" })),
			"⟦american_single_malt⟧",
			"the helper consumes a display-ready label and never reformats a wire key",
		);
		assert.equal(
			deriveEntryName(
				namingInput({ typeLabel: "Whisky escocés", fallbackTemplate: "{type} — sin título" }),
			),
			"Whisky escocés — sin título",
			"a non-English caller controls complete fallback wording and reordered insertion",
		);
	});

	test("3.7-U10 [P0] fallback interpolation preserves replacement metacharacters literally", () => {
		for (const [typeLabel, expected] of [
			["Cask $& Reserve", "Cask $& Reserve — sin título"],
			["Cask $` Reserve", "Cask $` Reserve — sin título"],
			["Cask $' Reserve", "Cask $' Reserve — sin título"],
		] as const) {
			assert.equal(
				deriveEntryName(namingInput({ typeLabel, fallbackTemplate: "{type} — sin título" })),
				expected,
			);
		}
	});

	test("3.7-U11 [P0] public fallback templates replace every type token", () => {
		assert.equal(
			deriveEntryName(
				namingInput({ typeLabel: "Cask $& Reserve", fallbackTemplate: REPEATED_PUBLIC_TEMPLATE }),
			),
			"Cask $& Reserve / Cask $& Reserve",
		);
	});

	test("3.7-U12 [P0] runtime rejects malformed dynamic templates and empty type labels", () => {
		for (const fallbackTemplate of ["", "   ", "Untitled spirit"] as const) {
			assert.throws(
				() =>
					deriveEntryName({
						typeLabel: "Scotch",
						fallbackTemplate: fallbackTemplate as EntryNameFallbackTemplate,
					}),
				{ name: "TypeError", message: /fallbackTemplate.*\{type\}/ },
			);
		}
		assert.throws(() => deriveEntryName(namingInput({ typeLabel: " \t " })), {
			name: "TypeError",
			message: /typeLabel.*non-empty/,
		});
	});

	test("3.7-U09 [P0] public optional facts accept explicit undefined without casts", () => {
		assert.equal(deriveEntryName(EXPLICIT_UNDEFINED_PUBLIC_INPUT), "⟦Scotch⟧");
	});
});
