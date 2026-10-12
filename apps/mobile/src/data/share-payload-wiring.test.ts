// Story 6.2 (test-design-story-6-2 §L1b supporting W01; story Task 6) — the
// mobile Node lane's share-side app-decision coverage for the payload
// composition wiring. No store/RN claims: the wiring and hold rules are
// compile-time/source-census evidence (the CPIN-2 house precedent reads
// production sources), and the parity corpus runs BOTH pure modules in plain
// Node. `share-decisions.ts` and `share-decisions.atdd.test.ts` stay
// byte-green — this suite consumes the locked seam, never forks it.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";

import { composeSharePayload } from "@forgetfuldrinker/domain";

import { strings } from "../strings/en.ts";
import { decideTargetAvailability, entryIsUnnamed } from "./share-decisions.ts";

const SHARE_PAGE_PATH = join(import.meta.dirname, "../../app/entry/[id]/share.tsx");

/** The 17 frozen payload-template cells the page must inject into the composer. */
const PAYLOAD_CELL_KEYS = [
	"shareFriendIntroLoved",
	"shareFriendIntroLiked",
	"shareFriendIntroFine",
	"shareFriendIntroDisliked",
	"shareFriendIntroLovedUnnamed",
	"shareFriendIntroLikedUnnamed",
	"shareFriendIntroFineUnnamed",
	"shareFriendIntroDislikedUnnamed",
	"shareFriendTagsTwo",
	"shareFriendTagsThree",
	"shareFriendIntensityTwo",
	"shareFriendIntensityThree",
	"shareFriendExperienceBoth",
	"shareFriendExperienceTagsOnly",
	"shareFriendExperienceIntensityOnly",
	"shareFindSimilarTemplate",
	"shareBuyTemplate",
] as const;

/** The six consumed intensity endpoint words the page must inject (D7). */
const ENDPOINT_WORD_KEYS = [
	"logIntensitySweet",
	"logIntensityDry",
	"logIntensityLight",
	"logIntensityFull",
	"logIntensitySmooth",
	"logIntensityPunchy",
] as const;

/** The four caller-owned resolvers the page must inject (D8). */
const RESOLVER_KEYS = ["typeLabelFor", "originLabelFor", "flavorLabelFor", "dateFor"] as const;

describe("share payload wiring and hold (6.2 W01)", () => {
	test("W01-1 the page's injected-options wiring supplies all 18 frozen cells + the six endpoint words + the four resolvers through the public entry (zero copy literals in the composer)", () => {
		const source = readFileSync(SHARE_PAGE_PATH, "utf8");
		// The composer rides the PUBLIC ENTRY (AD-9) — never a deep module path.
		assert.match(
			source,
			/import\s*\{[^}]*composeSharePayload[^}]*\}\s*from\s*"@forgetfuldrinker\/domain"/,
			"the page composes through the @forgetfuldrinker/domain public entry",
		);
		assert.ok(
			!source.includes("share-payload"),
			"the page never deep-imports the composer module (public-entry-only pin)",
		);
		let wired = 0;
		for (const key of [...PAYLOAD_CELL_KEYS, "shareSparseNameNote" as const]) {
			assert.ok(
				source.includes(`strings.${key}`),
				`the page wiring must reference the frozen cell "${key}" (17 composer cells + the page's own note cell)`,
			);
			wired += 1;
		}
		for (const key of ENDPOINT_WORD_KEYS) {
			assert.ok(
				source.includes(`strings.${key}`),
				`the page wiring must inject the consumed endpoint word "${key}"`,
			);
			wired += 1;
		}
		assert.equal(wired, 24, "non-vacuity: 17 payload cells + the note cell + 6 endpoint words");
		for (const key of RESOLVER_KEYS) {
			assert.ok(source.includes(`${key}:`), `the page wiring must inject the "${key}" resolver`);
		}
		// Zero copy literals in the composer (D8): the composer's user-facing
		// bytes are exactly the injected cells — the app lane re-proves the
		// table source carries no payload-template literals outside en.ts by
		// asserting the page never inlines template wording.
		for (const banned of ["Find me other", "Find the best current price", "I loved this "]) {
			assert.ok(
				!source.includes(banned),
				`the page must never inline template wording ("${banned}") — every byte rides the frozen cells`,
			);
		}
	});

	test("W01-2 the composed-state hold rule: page-local display-only state, never rendered at 6.2, no persistence/serializer/module memory", () => {
		const source = readFileSync(SHARE_PAGE_PATH, "utf8");
		assert.match(
			source,
			/const \[composedPayload, setComposedPayload\] = useState<string \| null>\(null\);/,
			"the composed TEXT is held as page-local state",
		);
		// 6.3 SANCTIONED RE-PIN (explicit reason, recorded — never silent):
		// Story 6.3's preview bubble REPLACES the 6.2 display-only hold (the
		// story-mandated change: the `void composedPayload;` region becomes
		// real rendering), so the never-rendered clause retires. The hold
		// rule's remaining teeth stay byte-identical below (page-local state,
		// no persistence/serialization, no module memory, the single
		// param-less Edit push), and the composed TEXT still reaches the UI
		// through the SINGLE held value the 6.3 byte-identity contract pins
		// (render lane C01-1…C01-4: the bubble renders it verbatim — the same
		// value 6.4 will hand to the OS sheet).
		assert.match(
			source,
			/const previewValue = previewOverride \?\? composedPayload \?\? "";/,
			"the composed TEXT feeds the 6.3 preview bubble through the single held preview value",
		);
		for (const banned of [
			"AsyncStorage",
			"MMKV",
			"localStorage",
			"SharedPreferences",
			"JSON.stringify(composedPayload",
		]) {
			assert.ok(
				!source.includes(banned),
				`the composed state must never be persisted or serialized ("${banned}")`,
			);
		}
		// The hold dies with the screen: no module-level memo/cache exists.
		assert.ok(
			!/const composedPayloadCache|useRef<Record<string, string>>/.test(source),
			"no module-level or cross-mount cache of composed payloads",
		);
		// The composed value never rides navigation: exactly one push exists in
		// the page (the sparse-name Edit push), carrying no payload bytes.
		const pushes = source.match(/router\.push\(/g) ?? [];
		assert.equal(pushes.length, 1, "the page's only push is the sparse-name Edit control");
		assert.match(
			source,
			/router\.push\(`\/entry\/\$\{encodeURIComponent\(id \?\? ""\)\}\/edit`\)/,
			"the Edit push targets the EXISTING edit route with no params",
		);
	});

	test("W01-3 unnamed-classification parity: the composer's named/unnamed classification agrees with the locked entryIsUnnamed predicate over a fixture corpus", () => {
		const parityOptions = {
			shareFriendIntroLoved: strings.shareFriendIntroLoved,
			shareFriendIntroLiked: strings.shareFriendIntroLiked,
			shareFriendIntroFine: strings.shareFriendIntroFine,
			shareFriendIntroDisliked: strings.shareFriendIntroDisliked,
			shareFriendIntroLovedUnnamed: strings.shareFriendIntroLovedUnnamed,
			shareFriendIntroLikedUnnamed: strings.shareFriendIntroLikedUnnamed,
			shareFriendIntroFineUnnamed: strings.shareFriendIntroFineUnnamed,
			shareFriendIntroDislikedUnnamed: strings.shareFriendIntroDislikedUnnamed,
			shareFriendTagsTwo: strings.shareFriendTagsTwo,
			shareFriendTagsThree: strings.shareFriendTagsThree,
			shareFriendIntensityTwo: strings.shareFriendIntensityTwo,
			shareFriendIntensityThree: strings.shareFriendIntensityThree,
			shareFriendExperienceBoth: strings.shareFriendExperienceBoth,
			shareFriendExperienceTagsOnly: strings.shareFriendExperienceTagsOnly,
			shareFriendExperienceIntensityOnly: strings.shareFriendExperienceIntensityOnly,
			shareFindSimilarTemplate: strings.shareFindSimilarTemplate,
			shareBuyTemplate: strings.shareBuyTemplate,
			logIntensitySweet: strings.logIntensitySweet,
			logIntensityDry: strings.logIntensityDry,
			logIntensityLight: strings.logIntensityLight,
			logIntensityFull: strings.logIntensityFull,
			logIntensitySmooth: strings.logIntensitySmooth,
			logIntensityPunchy: strings.logIntensityPunchy,
			typeLabelFor: (stored: unknown) => (typeof stored === "string" ? stored : ""),
			originLabelFor: (stored: unknown) =>
				typeof stored === "string" && stored.trim().length > 0 ? stored : null,
			flavorLabelFor: () => null,
			dateFor: (iso: unknown) => (iso === "2026-07-30T23:30:00.000Z" ? "30 Jul 2026" : null),
		};
		const factValues = [null, "", "  ", "Ardbeg"] as const;
		let named = 0;
		let unnamed = 0;
		for (const nameOverride of factValues) {
			for (const distillery of factValues) {
				for (const expression of factValues) {
					const snapshot = {
						type: "scotch",
						name_override: nameOverride,
						distillery,
						expression,
						origin: null,
						flavor_tags: null,
						verdict: "Loved",
						slider_sweet_dry: null,
						slider_light_full: null,
						slider_smooth_punchy: null,
						logged_at: "2026-07-30T23:30:00.000Z",
					};
					const predicateSaysUnnamed = entryIsUnnamed(snapshot);
					const payload = composeSharePayload(snapshot, "friend", parityOptions) as string;
					// A named friend payload carries the identity line (two lines);
					// an unnamed one degrades to the single date-join intro (D2/D5).
					const composerSaysNamed = payload.split("\n").length === 2;
					assert.equal(
						composerSaysNamed,
						!predicateSaysUnnamed,
						`classification parity failed for ${JSON.stringify({ nameOverride, distillery, expression })}`,
					);
					if (composerSaysNamed) named += 1;
					else unnamed += 1;
				}
			}
		}
		assert.equal(named + unnamed, 64, "non-vacuity: the complete 4×4×4 corpus ran");
		assert.ok(named > 0 && unnamed > 0, "both classification arms are exercised");
	});

	test("W01-4 buy/unnamed seam parity (automation expansion): the composer's ai-buy TypeError agrees with decideTargetAvailability's disabled state over the same fixture corpus — and friend/find-similar compose exactly when available", () => {
		// The composer boundary pins buy as "named only — a null identity →
		// TypeError, mirroring the disabled seam"; decideTargetAvailability
		// gates the SAME class on the locked OQ-9 predicate. The two modules
		// derive namedness INDEPENDENTLY (domain deriveEntryIdentity vs the app
		// predicate), so the mirror relationship is a real drift class: if
		// either side ever diverges, the page would offer an enabled buy row
		// whose compose throws into the 4.6 error arm (or silently hide a
		// composable target). This arm pins the parity over the same 4×4×4
		// fact corpus W01-3 uses, plus the fail-closed boundary (a non-string
		// fact makes BOTH modules raise TypeError).
		const parityOptions = {
			shareFriendIntroLoved: strings.shareFriendIntroLoved,
			shareFriendIntroLiked: strings.shareFriendIntroLiked,
			shareFriendIntroFine: strings.shareFriendIntroFine,
			shareFriendIntroDisliked: strings.shareFriendIntroDisliked,
			shareFriendIntroLovedUnnamed: strings.shareFriendIntroLovedUnnamed,
			shareFriendIntroLikedUnnamed: strings.shareFriendIntroLikedUnnamed,
			shareFriendIntroFineUnnamed: strings.shareFriendIntroFineUnnamed,
			shareFriendIntroDislikedUnnamed: strings.shareFriendIntroDislikedUnnamed,
			shareFriendTagsTwo: strings.shareFriendTagsTwo,
			shareFriendTagsThree: strings.shareFriendTagsThree,
			shareFriendIntensityTwo: strings.shareFriendIntensityTwo,
			shareFriendIntensityThree: strings.shareFriendIntensityThree,
			shareFriendExperienceBoth: strings.shareFriendExperienceBoth,
			shareFriendExperienceTagsOnly: strings.shareFriendExperienceTagsOnly,
			shareFriendExperienceIntensityOnly: strings.shareFriendExperienceIntensityOnly,
			shareFindSimilarTemplate: strings.shareFindSimilarTemplate,
			shareBuyTemplate: strings.shareBuyTemplate,
			logIntensitySweet: strings.logIntensitySweet,
			logIntensityDry: strings.logIntensityDry,
			logIntensityLight: strings.logIntensityLight,
			logIntensityFull: strings.logIntensityFull,
			logIntensitySmooth: strings.logIntensitySmooth,
			logIntensityPunchy: strings.logIntensityPunchy,
			typeLabelFor: (stored: unknown) => (typeof stored === "string" ? stored : ""),
			originLabelFor: (stored: unknown) =>
				typeof stored === "string" && stored.trim().length > 0 ? stored : null,
			flavorLabelFor: () => null,
			dateFor: (iso: unknown) => (iso === "2026-07-30T23:30:00.000Z" ? "30 Jul 2026" : null),
		};
		const composeOrThrow = (
			snapshot: Record<string, unknown>,
			target: "friend" | "ai-find-similar" | "ai-buy",
		): boolean => {
			try {
				composeSharePayload(snapshot, target, parityOptions);
				return false;
			} catch (error) {
				if (!(error instanceof TypeError)) throw error;
				return true;
			}
		};
		const baseSnapshot = {
			type: "scotch",
			origin: null,
			flavor_tags: null,
			verdict: "Loved",
			slider_sweet_dry: null,
			slider_light_full: null,
			slider_smooth_punchy: null,
			logged_at: "2026-07-30T23:30:00.000Z",
		};
		const factValues = [null, "", "  ", "Ardbeg"] as const;
		// M7/F066 (review finding excessive-nesting): the 4×4×4×3 Cartesian
		// corpus is generated as a FLAT table first, then the parity assertion
		// runs in ONE loop — assertion nesting never exceeds three block
		// levels, and every case's label names all four inputs.
		const namesAndDistilleries = factValues.flatMap((nameOverride) =>
			factValues.map((distillery) => ({ nameOverride, distillery })),
		);
		const facts = namesAndDistilleries.flatMap(({ nameOverride, distillery }) =>
			factValues.map((expression) => ({ nameOverride, distillery, expression })),
		);
		const parityCases = facts.flatMap(({ nameOverride, distillery, expression }) => {
			const snapshot = { ...baseSnapshot, name_override: nameOverride, distillery, expression };
			const availability = decideTargetAvailability(snapshot);
			const factsLabel = JSON.stringify({ nameOverride, distillery, expression });
			return (["friend", "ai-find-similar", "ai-buy"] as const).map((target) => ({
				label: `${factsLabel} @ ${target}`,
				snapshot,
				target,
				available: availability[target].available,
			}));
		});
		assert.equal(
			parityCases.length,
			192,
			"non-vacuity: exactly the 4×4×4×3 = 192 combination table",
		);
		let buyNamed = 0;
		let buyDisabled = 0;
		for (const { label, snapshot, target, available } of parityCases) {
			assert.equal(composeOrThrow(snapshot, target), !available, `seam parity failed for ${label}`);
			if (target === "ai-buy") {
				if (available) buyNamed += 1;
				else buyDisabled += 1;
			}
		}
		assert.equal(buyNamed + buyDisabled, 64, "non-vacuity: the complete 4×4×4 corpus ran");
		assert.ok(
			buyNamed > 0 && buyDisabled > 0,
			"both buy arms are exercised (named composes; unnamed disabled AND TypeError)",
		);
		// The fail-closed boundary rides the SAME parity: a non-string stored
		// identity fact makes BOTH modules raise TypeError (the 6.1 w1
		// fail-closed class) — the page never faces a half-failed seam.
		for (const field of ["name_override", "distillery", "expression"] as const) {
			const snapshot = { ...baseSnapshot, [field]: 42 };
			assert.throws(
				() => decideTargetAvailability(snapshot),
				TypeError,
				`decideTargetAvailability must fail closed on a non-string ${field}`,
			);
			for (const target of ["friend", "ai-find-similar", "ai-buy"] as const) {
				assert.throws(
					() => composeSharePayload(snapshot, target, parityOptions),
					TypeError,
					`the composer must fail closed on a non-string ${field} for ${target}`,
				);
			}
		}
	});
});

// Story 6.4 (carried advisory a — resolver-closure identity pinning; story
// gate 7a; test-design-story-6-4 §L1b 6.4-NODE-003 R01, Node-lane pin
// extension under the recorded alternative shape): the resolver closures stay
// page-local (the W01-1 census pins the builder in share.tsx), so the
// identity-stability contract is pinned here as a SOURCE census — the three
// data-independent resolvers are module-level constants and the type-aware
// origin resolver is memoized per stored type — while the per-call RESOLUTION
// teeth ride the render lane's real-composer arms (R01-2…R01-5). No store/RN
// claims: compile-time evidence only.

describe("share resolver-closure identity pins (6.4 R01-1, carried advisory a)", () => {
	test("R01-1 the options builder does not churn resolver identities: the three data-independent resolvers are module-level constants and the origin resolver is memoized per stored type", () => {
		const source = readFileSync(SHARE_PAGE_PATH, "utf8");
		// The three data-independent resolvers live at MODULE scope (one
		// function object each, for the process lifetime — never a per-call
		// closure inside the builder).
		assert.match(
			source,
			/const SHARE_TYPE_LABEL_FOR = \(stored: unknown\) =>/,
			"typeLabelFor must be a module-level constant (identity-stable across recomposes)",
		);
		assert.match(
			source,
			/const SHARE_FLAVOR_LABEL_FOR = \(tag: unknown\): string \| null =>/,
			"flavorLabelFor must be a module-level constant (identity-stable across recomposes)",
		);
		assert.match(
			source,
			/typeLabelFor: SHARE_TYPE_LABEL_FOR,/,
			"the builder must inject the module-level typeLabelFor constant",
		);
		assert.match(
			source,
			/flavorLabelFor: SHARE_FLAVOR_LABEL_FOR,/,
			"the builder must inject the module-level flavorLabelFor constant",
		);
		assert.match(
			source,
			/dateFor: composeLoggedDatePart,/,
			"dateFor must be the direct composeLoggedDatePart reference (identity-stable, zero wrapper churn)",
		);
		// The type-aware origin resolver is memoized per stored type (single
		// slot): recomposes over the same snapshot reuse the SAME identity.
		assert.match(
			source,
			/function shareOriginLabelResolverFor\(type: string\)/,
			"the origin resolver must be built through the type-keyed memo factory",
		);
		assert.match(
			source,
			/originLabelFor: shareOriginLabelResolverFor\(type\),/,
			"the builder must inject the memoized origin resolver",
		);
		// The memo is a pure display-resolver memoization: it records no
		// payload, no send, and no composed state (the W01-2 module-memory ban
		// covers composed PAYLOAD caches — this is not one).
		assert.ok(
			!source.includes("composedPayloadCache"),
			"no composed-payload cache may exist (the hold dies with the screen)",
		);
		// The builder must NOT create per-call closures for the three
		// data-independent resolvers (the churn class the advisory names).
		assert.ok(
			!/typeLabelFor: \(stored: unknown\) =>/.test(source),
			"typeLabelFor must not be re-created per call",
		);
		assert.ok(
			!/flavorLabelFor: \(tag: unknown\) =>/.test(source),
			"flavorLabelFor must not be re-created per call",
		);
		assert.ok(
			!/dateFor: \(iso: unknown\) =>/.test(source),
			"dateFor must not be re-created per call",
		);
	});
});
