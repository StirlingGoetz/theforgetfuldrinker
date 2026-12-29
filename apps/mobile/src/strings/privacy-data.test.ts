import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { fileURLToPath, URL } from "node:url";
import { composeSharePayload, type SharePayloadOptions } from "@forgetfuldrinker/domain";
import {
	decidePalateState,
	PALATE_FULL_VIEW_MINIMUM,
	PALATE_PATTERN_FLOOR,
} from "../data/palate-states.ts";
import { createManualExporter } from "../services/backup/manual-export.ts";
import { createR3Fixture, r3Row } from "../services/backup/restore-outcomes-sqlite.test.helpers.ts";
import { readRecordOwnedSnapshotMeta, serializeSnapshot } from "../services/backup/serializer.ts";
import { strings } from "./en.ts";
import {
	POLICY_KEYS,
	UNCHANGED_COPY_COUNT,
	UNCHANGED_COPY_SHA256,
} from "./privacy-policy.test.helpers.ts";

// Mobile-owned independent synthetic corpus; public composer contract only.
function snap(overrides: Record<string, unknown> = {}): Record<string, unknown> {
	return {
		type: "single malt",
		name_override: null,
		distillery: null,
		expression: null,
		origin: null,
		flavor_tags: null,
		verdict: "Loved",
		notes: null,
		price_paid: null,
		slider_sweet_dry: null,
		slider_light_full: null,
		slider_smooth_punchy: null,
		logged_at: "2026-07-30T23:30:00.000Z",
		activity_at: "2026-09-16T00:00:00.000Z",
		...overrides,
	};
}
function options(): SharePayloadOptions {
	return {
		shareFriendIntroLoved: "I loved this {category}:",
		shareFriendIntroLiked: "I liked this {category}:",
		shareFriendIntroFine: "This {category} was fine:",
		shareFriendIntroDisliked: "I disliked this {category}:",
		shareFriendIntroLovedUnnamed: "I loved this {category}, logged {date}.",
		shareFriendIntroLikedUnnamed: "I liked this {category}, logged {date}.",
		shareFriendIntroFineUnnamed: "This {category} was fine, logged {date}.",
		shareFriendIntroDislikedUnnamed: "I disliked this {category}, logged {date}.",
		shareFriendTagsTwo: "{tag} and {tag}",
		shareFriendTagsThree: "{tag}, {tag} and {tag}",
		shareFriendIntensityTwo: "{pole}, {pole}",
		shareFriendIntensityThree: "{pole}, {pole}, {pole}",
		shareFriendExperienceBoth: "{tags} — {intensity}.",
		shareFriendExperienceTagsOnly: "{tags}.",
		shareFriendExperienceIntensityOnly: "{intensity}.",
		shareFindSimilarTemplate:
			"Find me other {type}s similar to one I {verdict}: {identity} ({category}) — {tags}, {intensity}. Suggest bottles with a one-line reason each.",
		shareBuyTemplate:
			"Find the best current price for {identity} ({category}) from reputable online shops.",
		logIntensitySweet: "Sweet",
		logIntensityDry: "Dry",
		logIntensityLight: "Light",
		logIntensityFull: "Full",
		logIntensitySmooth: "Smooth",
		logIntensityPunchy: "Punchy",
		typeLabelFor: (stored) => (typeof stored === "string" ? stored : ""),
		originLabelFor: (stored) => (stored === "islay" ? "Islay" : null),
		flavorLabelFor: (tag) => (tag === "flavor-peat" ? "Peat" : null),
		dateFor: (iso) => (iso === "2026-07-30T23:30:00.000Z" ? "30 Jul 2026" : null),
	};
}

describe("R5 privacy claim behavior proofs", () => {
	test("R5-P01 SQLCipher configuration retained; key never enters full-file envelope", () => {
		const config = JSON.parse(
			readFileSync(fileURLToPath(new URL("../../app.json", import.meta.url)), "utf8"),
		);
		assert.deepEqual(
			config.expo.plugins.find((p: unknown) => Array.isArray(p) && p[0] === "expo-sqlite"),
			["expo-sqlite", { useSQLCipher: true }],
		);
		const payload = JSON.parse(serializeSnapshot([], "2026-09-20T12:00:00.000Z", {}));
		assert.deepEqual(Object.keys(payload), [
			"format",
			"version",
			"exportedAt",
			"entryCount",
			"entries",
			"meta",
		]);
	});
	test("R5-P02 actual serializer and export carry private fields/timestamps but not actual draft/device meta/key", async () => {
		const f = createR3Fixture({ installSignals: true });
		try {
			const before = f.state();
			const output: Array<{ name: string; content: string }> = [];
			const deletions: string[] = [];
			const handoffs: string[] = [];
			const exporter = createManualExporter({
				readEntries: async () => [
					r3Row("r5-export-row", {
						notes: "SYNTHETIC PRIVATE NOTE",
						price_paid: "SYNTHETIC PRICE",
					}),
				],
				readRecordMeta: () => readRecordOwnedSnapshotMeta(f.meta),
				serialize: serializeSnapshot,
				writeQueue: f.writeQueue,
				clock: () => "2026-09-20T12:00:00.000Z",
				cacheTemp: {
					write: async (name, content) => {
						output.push({ name, content });
						return "file:///synthetic-r5-export.json";
					},
					delete: async (name) => {
						deletions.push(name);
					},
				},
				share: async (uri) => {
					handoffs.push(uri);
					return "sharedAction";
				},
			});
			assert.equal(await exporter.exportNow(), "show-transient");
			assert.equal(output.length, 1);
			const payload = JSON.parse(output[0]!.content);
			assert.deepEqual(payload.entries, [
				r3Row("r5-export-row", { notes: "SYNTHETIC PRIVATE NOTE", price_paid: "SYNTHETIC PRICE" }),
			]);
			assert.deepEqual(payload.meta, { milestone_backup_suggestion_dismissed: "1" });
			assert.equal(payload.exportedAt, "2026-09-20T12:00:00.000Z");
			assert.ok(!output[0]!.content.includes("synthetic old draft"));
			assert.ok(!output[0]!.content.includes("backup_last_timestamp"));
			assert.ok(!output[0]!.content.includes("store-key"));
			assert.deepEqual(handoffs, ["file:///synthetic-r5-export.json"]);
			assert.deepEqual(deletions, [output[0]!.name]);
			assert.equal(f.state(), before);
		} finally {
			await f.cleanup();
			assert.deepEqual(
				f.cleanupState(),
				{ closed: true, destroyed: true, pending: 0, intListener: false, termListener: false },
				"R5-SQLITE-CLEANUP-FAILED",
			);
		}
	});
	for (const named of [true, false]) {
		for (const target of ["friend", "ai-find-similar", "ai-buy"] as const) {
			test(`R5-P03 real composer ${named ? "named" : "unnamed"}/${target}: poisoned private getters, exact content class`, () => {
				const input = snap({
					name_override: named ? "SYNTHETIC BOTTLE" : null,
					origin: "islay",
					flavor_tags: '["flavor-peat"]',
					slider_sweet_dry: 0,
					slider_light_full: 1,
					verdict: "Loved",
				});
				let reads = 0;
				for (const key of ["notes", "price_paid"])
					Object.defineProperty(input, key, {
						enumerable: true,
						get() {
							reads++;
							throw new Error("R5-PRIVATE-FIELD-READ");
						},
					});
				if (!named && target === "ai-buy") {
					assert.throws(() => composeSharePayload(input, target, options()), TypeError);
				} else {
					const value = composeSharePayload(input, target, options());
					assert.equal(value.includes("SYNTHETIC BOTTLE"), named);
					assert.equal(value.includes("30 Jul 2026"), !named && target === "friend");
					assert.equal(value.includes("Peat"), target !== "ai-buy");
					assert.equal(
						value.includes("Sweet") && value.includes("Full"),
						target !== "ai-buy" && (named || target === "friend"),
					);
					assert.equal(/loved/i.test(value), target !== "ai-buy");
					assert.ok(value.includes("Islay single malt"));
					assert.ok(!value.includes("2026-09-16"));
				}
				assert.equal(reads, 0);
			});
		}
	}
	test("R5-P14 all other frozen string cells unchanged; only approved new cells enter inventory", () => {
		const excluded = new Set([
			"settingsAboutPrivacyStatement",
			"palateSharpeningLine",
			"settingsAboutPrivacyLink",
			// App-distribution notice delivery (2026-12-10): the About link and
			// route title are additive cells outside the frozen R5/INF01 inventory.
			"settingsAboutNoticesLink",
			"thirdPartyNoticesTitle",
			"thirdPartyNoticesBullet",
			// Journal adds these exact cells without changing the frozen 227.
			"journalNose",
			"journalSelected",
			"journalHeading",
			"journalFinish",
			"journalShortcuts",
			"journalFromPalate",
			"journalAfterfeel",
			"journalLength",
			"journalBrowse",
			"journalClose",
			"journalOpenGlyph",
			"journalClosedGlyph",
			"journalOily",
			"journalWarming",
			"journalDrying",
			"journalShort",
			"journalMedium",
			"journalLong",
			"journalChoice",
			"journalSummary",
			"journalIntensityCount",
			"journalFinder",
			...POLICY_KEYS,
		]);
		const pairs = Object.entries(strings)
			.filter(([key]) => !excluded.has(key))
			.sort(([a], [b]) => a.localeCompare(b));
		assert.equal(pairs.length, UNCHANGED_COPY_COUNT);
		assert.equal(
			createHash("sha256").update(JSON.stringify(pairs)).digest("hex"),
			UNCHANGED_COPY_SHA256,
			"Unapproved copy/key change outside INF01/R5 + INF02",
		);
	});
	test("R5-P09 older full backup reintroduces absent entries and replaces record/draft/record flags only", async () => {
		const f = createR3Fixture({
			installSignals: true,
			rows: [r3Row("historic-absent-r5")],
			recordMeta: {},
		});
		try {
			assert.equal(
				f.db.prepare("SELECT COUNT(*) AS n FROM entries WHERE id = ?").get("historic-absent-r5")!.n,
				0,
			);
			const deviceBefore = f
				.metaRows()
				.filter(
					(row) =>
						row.key !== "milestone_backup_suggestion_dismissed" &&
						row.key !== "backup_last_timestamp",
				);
			const gate = await f.flow.pickAndValidate();
			assert.equal(gate.outcome, "gate");
			const result = await f.flow.confirmRestore();
			assert.equal(result.outcome, "committed-verified");
			assert.deepEqual(
				f.rows().map((row) => row.id),
				["historic-absent-r5"],
			);
			assert.equal(f.db.prepare("SELECT COUNT(*) AS n FROM draft").get()!.n, 0);
			assert.equal(await f.meta.get("milestone_backup_suggestion_dismissed"), null);
			assert.deepEqual(
				f
					.metaRows()
					.filter(
						(row) =>
							row.key !== "milestone_backup_suggestion_dismissed" &&
							row.key !== "backup_last_timestamp",
					),
				deviceBefore,
			);
		} finally {
			await f.cleanup();
			assert.deepEqual(
				f.cleanupState(),
				{ closed: true, destroyed: true, pending: 0, intListener: false, termListener: false },
				"R5-RESTORE-CLEANUP-FAILED",
			);
		}
	});
	test("R5-P14 thresholds, states and floor remain independent of new sharpening words", () => {
		assert.equal(PALATE_PATTERN_FLOOR, 3);
		assert.equal(PALATE_FULL_VIEW_MINIMUM, 10);
		const derivation = {
			flavor: { families: [], leaning: null },
			intensity: ["sweetDry", "lightFull", "smoothPunchy"].map((axis) => ({
				axis,
				answered: 0,
				pole: null,
			})),
		} as never;
		for (const [count, expected] of [
			[0, "zero"],
			[1, "near-empty"],
			[2, "near-empty"],
			[3, "emerging"],
			[9, "emerging"],
			[10, "full"],
			[11, "full"],
		] as const)
			assert.equal(
				decidePalateState({ stage: "ok", entryCount: count, derivation }).state,
				expected,
			);
	});
});
