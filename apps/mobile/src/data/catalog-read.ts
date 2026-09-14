import {
	deriveEntryName,
	type EntryNameFallbackTemplate,
	VERDICTS,
	type Verdict,
} from "@forgetfuldrinker/domain";
import {
	type CatalogFixtureEntry,
	FPS_FRAME_BUDGET_MS,
	judgeFps,
} from "@forgetfuldrinker/test-utils";

import type { RowQuery } from "./draft-read.ts";
import { getOriginDisplayLabel } from "./origin-options.ts";

export interface CatalogRawRow {
	id: string;
	type: string;
	distillery: string | null;
	expression: string | null;
	name_override: string | null;
	origin: string | null;
	verdict: Verdict;
	logged_at: string;
	activity_at: string;
	notes: string | null;
	flavor_tags: readonly string[];
}

export interface CatalogDisplayRow {
	id: string;
	displayName: string;
	meta: string;
	verdict: Verdict;
	verdictIcon: string;
	accessibilityLabel: string;
}

export interface CatalogProjectionOptions {
	typeLabels: Readonly<Record<string, string>>;
	fallbackTemplate: EntryNameFallbackTemplate;
}

export interface CatalogPerformanceReceipt {
	status: "PASS" | "FAIL" | "PRECONDITION-MISSING";
	target: string;
	platform: string;
	corpusCount: number;
	frameCount: number;
	exclusions: readonly number[];
	frameDurationsMs: readonly number[];
	measuredMeanMs: number;
	budgetMs: number;
}

const CATALOG_SELECT =
	'SELECT "id", "type", "distillery", "expression", "name_override", "origin", "verdict", "logged_at", "activity_at", "notes", "flavor_tags" FROM "entries" ORDER BY "activity_at" DESC, "logged_at" DESC, "id" ASC';

const VERDICT_ICONS: Record<Verdict, string> = {
	Disliked: "👎",
	Fine: "😐",
	Liked: "👍",
	Loved: "⭐",
};

const SHORT_MONTHS = [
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
] as const;
const LONG_MONTHS = [
	"January",
	"February",
	"March",
	"April",
	"May",
	"June",
	"July",
	"August",
	"September",
	"October",
	"November",
	"December",
] as const;

function isNullableString(value: unknown): value is string | null {
	return value === null || typeof value === "string";
}

function parseFlavorTags(value: unknown): readonly string[] {
	if (typeof value === "string") {
		try {
			value = JSON.parse(value) as unknown;
		} catch {
			throw new TypeError("Catalog row flavor_tags is invalid");
		}
	}
	if (!Array.isArray(value)) throw new TypeError("Catalog row flavor_tags is invalid");
	return value.map((tag) => {
		if (typeof tag !== "string") throw new TypeError("Catalog row flavor_tags is invalid");
		return tag;
	});
}

function parseCatalogRow(value: unknown): CatalogRawRow {
	if (typeof value !== "object" || value === null || Array.isArray(value)) {
		throw new TypeError("Catalog row must be an object");
	}
	const row = value as Record<string, unknown>;
	if (typeof row.id !== "string" || row.id.length === 0)
		throw new TypeError("Catalog row id is invalid");
	if (typeof row.type !== "string" || row.type.trim().length === 0)
		throw new TypeError("Catalog row type is invalid");
	for (const field of ["distillery", "expression", "name_override", "origin"] as const) {
		if (!isNullableString(row[field])) throw new TypeError(`Catalog row ${field} is invalid`);
	}
	if (!isNullableString(row.notes)) throw new TypeError("Catalog row notes is invalid");
	const flavorTags = parseFlavorTags(row.flavor_tags);
	if (typeof row.verdict !== "string" || !VERDICTS.includes(row.verdict as Verdict))
		throw new TypeError("Catalog row verdict is invalid");
	for (const field of ["logged_at", "activity_at"] as const) {
		if (typeof row[field] !== "string" || !Number.isFinite(Date.parse(row[field])))
			throw new TypeError(`Catalog row ${field} is invalid`);
	}
	return { ...(row as unknown as CatalogRawRow), flavor_tags: flavorTags };
}

function formatUtcDate(value: string, long: boolean): string {
	const date = new Date(value);
	const month = (long ? LONG_MONTHS : SHORT_MONTHS)[date.getUTCMonth()];
	if (month === undefined) throw new TypeError("Catalog row logged_at is invalid");
	return `${date.getUTCDate()} ${month}`;
}

export async function readCatalogRows(query: RowQuery): Promise<readonly CatalogRawRow[]> {
	const rows = await query.queryRows(CATALOG_SELECT, []);
	return rows.map(parseCatalogRow);
}

export async function projectCatalogRows(
	rows: readonly CatalogRawRow[],
	options: CatalogProjectionOptions,
): Promise<readonly CatalogDisplayRow[]> {
	return rows.map((input) => {
		const row = parseCatalogRow(input);
		const typeLabel = Object.hasOwn(options.typeLabels, row.type)
			? (options.typeLabels[row.type] ?? row.type)
			: row.type;
		if (typeLabel.trim().length === 0) throw new TypeError("Catalog type label is invalid");
		const originLabel = getOriginDisplayLabel(row.type, row.origin);
		const displayName = deriveEntryName({
			typeLabel,
			fallbackTemplate: options.fallbackTemplate,
			nameOverride: row.name_override,
			distillery: row.distillery,
			expression: row.expression,
		});
		const visibleDate = formatUtcDate(row.logged_at, false);
		const spokenDate = formatUtcDate(row.logged_at, true);
		return {
			id: row.id,
			displayName,
			meta: [typeLabel, originLabel, visibleDate].filter(Boolean).join(" · "),
			verdict: row.verdict,
			verdictIcon: VERDICT_ICONS[row.verdict],
			accessibilityLabel: [displayName, row.verdict, typeLabel, originLabel, spokenDate]
				.filter(Boolean)
				.join(", "),
		};
	});
}

export function adaptCatalogFixture(
	fixture: readonly CatalogFixtureEntry[],
): readonly CatalogRawRow[] {
	return fixture.map((entry, index) => {
		if (!entry.id || !entry.label || !Number.isFinite(entry.createdAtMs) || entry.createdAtMs < 0)
			throw new TypeError("Catalog fixture entry is invalid");
		const timestamp = new Date(entry.createdAtMs).toISOString();
		return {
			id: entry.id,
			type: "other",
			distillery: null,
			expression: null,
			name_override: entry.label,
			origin: null,
			verdict: VERDICTS[index % VERDICTS.length] ?? "Fine",
			logged_at: timestamp,
			activity_at: timestamp,
			notes: null,
			flavor_tags: [],
		};
	});
}

export function createCatalogPerformanceReceipt(input: {
	target: string;
	platform: string;
	corpusCount: number;
	frameDurationsMs: readonly number[];
}): CatalogPerformanceReceipt {
	const verdict = judgeFps(input.frameDurationsMs);
	const prerequisitesHold = input.target.trim().length > 0 && input.corpusCount >= 500;
	return {
		status:
			prerequisitesHold && input.frameDurationsMs.length > 0
				? verdict.pass
					? "PASS"
					: "FAIL"
				: "PRECONDITION-MISSING",
		target: input.target || "PRECONDITION-MISSING: target identity unavailable",
		platform: input.platform,
		corpusCount: input.corpusCount,
		frameCount: input.frameDurationsMs.length,
		exclusions: [],
		frameDurationsMs: [...input.frameDurationsMs],
		measuredMeanMs: verdict.measuredMs,
		budgetMs: FPS_FRAME_BUDGET_MS,
	};
}
