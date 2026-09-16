// Story 4.5 ATDD freeze — U01/U02: the pure display-projection seam.
// UNIT-LEVEL (plain Node; no RN/Expo/store imports in the module under test) —
// never cited as native/render/DB proof. Module contract (spec Task 2;
// catalog-projection precedent `projectCatalogRows` in catalog-read.ts):
//   projectEntryDetail(row, options) → EntryDetailDisplay | null
//   - store-free/RN-free/copy-free: type labels, the "Untitled {type}" fallback,
//     the frozen "Logged {date}" template, origin/flavor label resolvers are
//     INJECTED options — the module owns no user-facing copy (U02 census);
//   - identity precedence consumed from the domain owner `deriveEntryName`
//     (never re-declared): name_override → distillery+expression → fallback;
//   - UTC "Logged {date}" composition (never local time, never relative);
//   - per-section AND per-slider presence (absent = absent; explicit null is
//     never a midpoint — the intensity acceptance contract);
//   - verbatim unknown/retired flavor ids (never dropped, never relabeled);
//   - price passthrough with no formatting opinions;
//   - defensive display parse: malformed optional → absent; an unparseable
//     `logged_at` makes the row unreadable (null — the page's existing
//     not-found/placeholder shape; the full-page error surface stays 4.6's).
// Timing note (ATDD checklist receipt): created at scaffold time per the step-5
// dispatch; `entry-detail-projection.ts` does not exist yet, so every arm below
// fails on the NAMED module-absence oracle (never a load crash) and U01/U02's
// behavioral green runs land with DEV Task 2. The pre-implementation RED gate
// for AC1b/AC2/AC4 is the L2 behavioral absence in the render suite.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { VERDICTS } from "@forgetfuldrinker/domain";
import { strings } from "../strings/en.ts";

type ProjectionModule = {
	projectEntryDetail?: (row: unknown, options: unknown) => unknown;
} & Record<string, unknown>;

type DetailRow = { id: string | number; data: Record<string, unknown> };

type DisplayShape = {
	displayName: string;
	typeLabel: string;
	originLabel: string | null;
	loggedLabel: string;
	verdict: string;
	flavors: readonly string[];
	intensity: ReadonlyArray<{ id: string; value: number }>;
	notes: string | null;
	pricePaid: string | null;
};

async function loadProjectionModule(): Promise<ProjectionModule | null> {
	const modulePath = "./entry-detail-projection.ts";
	try {
		return (await import(modulePath)) as ProjectionModule;
	} catch (error) {
		if (error instanceof Error && /Cannot find module|ERR_MODULE_NOT_FOUND/.test(error.message))
			return null;
		throw error;
	}
}

async function loadProject(): Promise<(row: DetailRow, options: unknown) => DisplayShape | null> {
	const mod = await loadProjectionModule();
	assert.notEqual(
		mod,
		null,
		"4.5-U01/U02 RED: entry-detail-projection.ts does not exist yet — the pure display-projection seam (spec Task 2) is not implemented",
	);
	const project = mod!.projectEntryDetail;
	assert.equal(
		typeof project,
		"function",
		"entry-detail-projection.ts exports projectEntryDetail(row, options)",
	);
	return (row, options) => project!(row as never, options as never) as DisplayShape | null;
}

function detailRow(overrides: Record<string, unknown> = {}): DetailRow {
	// Correction-class fix (4.4 sibling precedent, recorded): the arms pass
	// `{ data: { ... } }` patches, but this helper spread `overrides` INSIDE
	// the data record, so every patch landed as an unread nested `data.data`
	// key and the override arms silently asserted the unchanged default row.
	// The helper now merges the patch into the data record — the call sites
	// and every assertion are untouched.
	const patch = (overrides.data ?? {}) as Record<string, unknown>;
	return {
		id: "fixt-entry-4501",
		data: {
			type: "scotch",
			distillery: "Ardbeg",
			expression: "Uigeadail",
			name_override: null,
			origin: "islay",
			verdict: "Loved",
			flavor_tags: JSON.stringify(["flavor-smoke", "flavor-vanilla"]),
			slider_sweet_dry: 0.25,
			slider_light_full: 0.75,
			slider_smooth_punchy: 0.5,
			notes: "Sherry depth with a long peat finish.",
			price_paid: "£85",
			logged_at: "2026-07-30T23:30:00.000Z",
			activity_at: "2026-09-08T04:00:00.000Z",
			...patch,
		},
	};
}

const projectionOptions = {
	typeLabels: { scotch: "Scotch", other: "Other" },
	fallbackTemplate: "Untitled {type}",
	loggedTemplate: "Logged {date}",
	originLabelFor: (_type: string, origin: string | null) => (origin === "islay" ? "Islay" : origin),
	flavorLabelFor: (tagId: string) =>
		tagId === "flavor-smoke"
			? "Smoke"
			: tagId === "flavor-vanilla"
				? "Vanilla"
				: tagId === "flavor-honey"
					? "Honey"
					: null,
};

/** TZ-independent UTC oracle for the locked composition (test-side only). */
function utcDayMonthYear(iso: string): string {
	const date = new Date(iso);
	const months = [
		"Jan",
		"Feb",
		"Mar",
		"Apr",
		"May",
		"Jun",
		"Jul",
		"Aug",
		"Sep",
		"Oct",
		"Nov",
		"Dec",
	];
	return `${date.getUTCDate()} ${months[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

describe("Story 4.5 entry detail projection data acceptance (U01/U02)", () => {
	test("4.5-U01 [P1] the full found row projects every display-ready field: identity, type · origin, locked UTC date, flavors, all three present sliders, notes, verbatim price", async () => {
		const project = await loadProject();
		assert.deepEqual(project(detailRow(), projectionOptions), {
			displayName: "Ardbeg Uigeadail",
			typeLabel: "Scotch",
			originLabel: "Islay",
			loggedLabel: "Logged 30 Jul 2026",
			verdict: "Loved",
			flavors: ["Smoke", "Vanilla"],
			intensity: [
				{ id: "sweetDry", value: 0.25 },
				{ id: "lightFull", value: 0.75 },
				{ id: "smoothPunchy", value: 0.5 },
			],
			notes: "Sherry depth with a long peat finish.",
			pricePaid: "£85",
		});
	});

	test("4.5-U01 [P1] identity precedence: name_override wins, distillery+expression next, injected 'Untitled {type}' fallback last; blank facts never win", async () => {
		const project = await loadProject();
		assert.equal(
			project(
				detailRow({ data: { type: "scotch", name_override: "Lagavulin 16" } }),
				projectionOptions,
			)?.displayName,
			"Lagavulin 16",
		);
		// Blank/whitespace facts are absent facts (the derived entry naming contract's
		// presentFact semantics — consumed, never re-declared). Correction-class fix
		// (4.4 sibling precedent, recorded): this row carries type "scotch", whose
		// injected label is "Scotch", so the derived-naming fallback composes
		// "Untitled Scotch" — the written "Untitled Other" contradicted the arm's
		// own injected typeLabels and duplicated the sanctioned-unset case already
		// covered by the next assertion (type "other" → "Untitled Other").
		assert.equal(
			project(
				detailRow({
					data: { type: "scotch", distillery: null, expression: null, name_override: null },
				}),
				projectionOptions,
			)?.displayName,
			"Untitled Scotch",
		);
		// The sanctioned-unset type composes its own label ("Untitled Other").
		assert.equal(
			project(
				detailRow({
					data: { type: "other", distillery: "   ", expression: "", name_override: null },
				}),
				projectionOptions,
			)?.displayName,
			"Untitled Other",
		);
	});

	test("4.5-U01 [P1] the locked date is composed in UTC behind the injected template — never local time, never the catalog row's day+month form", async () => {
		const project = await loadProject();
		assert.equal(project(detailRow(), projectionOptions)?.loggedLabel, "Logged 30 Jul 2026");
		// A non-UTC offset instant composes from its UTC day (the oracle decomposes
		// the instant with UTC getters — TZ-independent on any machine).
		const offsetInstant = "2026-07-30T23:30:00-05:00";
		assert.equal(
			project(detailRow({ data: { logged_at: offsetInstant } }), projectionOptions)?.loggedLabel,
			`Logged ${utcDayMonthYear(offsetInstant)}`,
		);
	});

	test("4.5-U01 [P1] per-section AND per-slider presence matrix: each absent section is absent, each null slider drops only its own row; zero and midpoint are values", async () => {
		const project = await loadProject();
		// Only sweetDry present; flavors/notes/price/other sliders absent.
		assert.deepEqual(
			project(
				detailRow({
					data: {
						type: "scotch",
						verdict: "Liked",
						flavor_tags: "[]",
						slider_sweet_dry: 0.25,
						slider_light_full: null,
						slider_smooth_punchy: null,
						notes: null,
						price_paid: null,
						distillery: null,
						expression: null,
						name_override: "Lagavulin 16",
						origin: "islay",
					},
				}),
				projectionOptions,
			),
			{
				displayName: "Lagavulin 16",
				typeLabel: "Scotch",
				originLabel: "Islay",
				loggedLabel: "Logged 30 Jul 2026",
				verdict: "Liked",
				flavors: [],
				intensity: [{ id: "sweetDry", value: 0.25 }],
				notes: null,
				pricePaid: null,
			},
		);
		// Zero is a value (the answered endpoint — never absence); the midpoint is a
		// value; explicit null is absence (never a midpoint).
		const zeroAndMidpoint = project(
			detailRow({
				data: {
					type: "scotch",
					verdict: "Loved",
					flavor_tags: "[]",
					slider_sweet_dry: null,
					slider_light_full: 0,
					slider_smooth_punchy: 0.5,
					notes: null,
					price_paid: null,
					distillery: "Ardbeg",
					expression: null,
					name_override: null,
					origin: null,
				},
			}),
			projectionOptions,
		);
		assert.deepEqual(zeroAndMidpoint?.intensity, [
			{ id: "lightFull", value: 0 },
			{ id: "smoothPunchy", value: 0.5 },
		]);
		const allUnanswered = project(
			detailRow({
				data: {
					type: "scotch",
					verdict: "Loved",
					flavor_tags: "[]",
					slider_sweet_dry: null,
					slider_light_full: null,
					slider_smooth_punchy: null,
					notes: null,
					price_paid: null,
					distillery: "Ardbeg",
					expression: null,
					name_override: null,
					origin: null,
				},
			}),
			projectionOptions,
		);
		assert.deepEqual(allUnanswered?.intensity, []);
	});

	test("4.5-U01 [P1] unknown/retired flavor ids render verbatim in stored order — never dropped, never relabeled, never invented", async () => {
		const project = await loadProject();
		assert.deepEqual(
			project(
				detailRow({
					data: { flavor_tags: JSON.stringify(["retired-smoked-plum", "flavor-smoke"]) },
				}),
				projectionOptions,
			)?.flavors,
			["retired-smoked-plum", "Smoke"],
		);
	});

	test("4.5-U01 [P1] price passthrough has no formatting opinions: the stored string is the displayed string, symbol as entered", async () => {
		const project = await loadProject();
		const first = project(detailRow(), projectionOptions)?.pricePaid;
		const second = project(
			detailRow({ data: { price_paid: "$1,234.56" } }),
			projectionOptions,
		)?.pricePaid;
		assert.equal(first, "£85");
		assert.equal(second, "$1,234.56");
	});

	test("4.5-U01 [P1] defensive display parse: malformed optionals resolve to absent (never crash); an unparseable logged_at, a blank type, or a verdict outside the locked vocabulary makes the row unreadable (the existing null → placeholder shape)", async () => {
		const project = await loadProject();
		const malformed = project(
			detailRow({
				data: {
					type: "scotch",
					verdict: "Loved",
					flavor_tags: "{not json at all",
					slider_sweet_dry: "0.5",
					notes: 42,
					distillery: "Ardbeg",
					expression: null,
					name_override: null,
					origin: null,
				},
			}),
			projectionOptions,
		);
		assert.deepEqual(malformed?.flavors, []);
		assert.equal(malformed?.notes, null);
		assert.equal(
			malformed?.intensity.some((row) => row.id === "sweetDry"),
			false,
			"a malformed slider value is absent, never coerced",
		);
		// The unreadable-row shape covers every contract trigger (root contract,
		// "Entry detail read-view contract"): a blank type and a verdict outside
		// the locked NFR-8 vocabulary are unreadable exactly like an unparseable
		// logged_at — never silently displayed.
		assert.equal(
			project(detailRow({ data: { type: "   " } }), projectionOptions),
			null,
			"a blank type cannot render — the row is unreadable (the placeholder shape)",
		);
		assert.equal(
			project(detailRow({ data: { verdict: "Transcendent" } }), projectionOptions),
			null,
			"a verdict outside the locked vocabulary cannot render — the row is unreadable",
		);
		assert.equal(
			project(detailRow({ data: { logged_at: "not-a-date" } }), projectionOptions),
			null,
			"an unparseable logged_at cannot render the locked format — the row is unreadable",
		);
	});

	test("4.5-U02 [P2] seam census: the projection module is store-free, RN-free, and copy-free; identity comes from the domain owner; display text never leaks activity_at, raw entry ids, or resolved flavor ids; and it is deterministic", async () => {
		const mod = await loadProjectionModule();
		assert.notEqual(mod, null, "4.5-U02 RED: entry-detail-projection.ts does not exist yet");
		const source = readFileSync(
			new URL("./entry-detail-projection.ts", import.meta.url).pathname,
			"utf8",
		);
		// Import census (comment-safe): runtime imports resolve to the domain
		// owner only; type-only imports may restate the row shape. No store, RN,
		// or Expo surface reaches this module at runtime.
		const typeImports = [...source.matchAll(/import\s+type\s+[^;]*?from\s+"([^"]+)"/g)].map(
			(match) => match[1] ?? "",
		);
		const allImports = [...source.matchAll(/from\s+"([^"]+)"/g)].map((match) => match[1] ?? "");
		assert.deepEqual(
			allImports.filter((specifier) => !typeImports.includes(specifier)),
			["@forgetfuldrinker/domain"],
		);
		for (const specifier of allImports) {
			assert.equal(
				/react-native|^expo|connection|runtime-access|draft-read|draft-writer|writer/.test(
					specifier,
				),
				false,
				`the projection module stays store-free/RN-free — no ${specifier} import`,
			);
		}
		assert.equal(
			source.includes("deriveEntryName"),
			true,
			"identity precedence is consumed from the domain owner, never re-declared",
		);
		// Copy-free census over STRING LITERALS only (comments may not carry the
		// frozen copy either — the injected options are the only copy channel).
		const stringLiterals = [
			...source.matchAll(/"((?:[^"\\]|\\.)*)"/g),
			...source.matchAll(/'((?:[^'\\]|\\.)*)'/g),
		].map((match) => match[1] ?? "");
		for (const copy of [
			"What I tasted",
			"How intense",
			"My notes",
			"Details",
			"Price paid",
			"Logged {date}",
			"Untitled {type}",
			// A2 (wave-1 remediation): the census is the FULL locked copy set, not a
			// subset — the six intensity endpoint words come from the frozen string
			// table and all four verdict words from the locked domain vocabulary.
			strings.logIntensitySweet,
			strings.logIntensityDry,
			strings.logIntensityLight,
			strings.logIntensityFull,
			strings.logIntensitySmooth,
			strings.logIntensityPunchy,
			...VERDICTS,
			"closer to {pole}",
			"midway between {left} and {right}",
		]) {
			assert.equal(
				stringLiterals.includes(copy),
				false,
				`the projection module owns no user-facing copy — "${copy}" is injected, not owned`,
			);
		}
		// Display-text census over the full row: no activity_at value, no raw entry
		// id, no resolved flavor id in the display text (unknown ids stay verbatim
		// by contract and are covered by the U01 verbatim arm).
		const project = (await loadProject())!;
		const display = JSON.stringify(project(detailRow(), projectionOptions));
		assert.equal(display.includes("2026-09-08T04:00:00.000Z"), false, "activity_at never displays");
		assert.equal(display.includes("fixt-entry-4501"), false, "raw entry ids never display");
		assert.equal(display.includes("flavor-smoke"), false, "resolved flavor ids never display");
		// Deterministic: same input, same output.
		const projectFn = project;
		assert.deepEqual(
			projectFn(detailRow(), projectionOptions),
			projectFn(detailRow(), projectionOptions),
		);
	});
});
