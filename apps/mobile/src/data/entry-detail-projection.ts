// Story 4.5 (Task 2) — the pure display-projection seam for the entry detail
// read view (the catalog-projection precedent: projectCatalogRows in
// catalog-read.ts). Plain-Node testable, store-free, RN-free, copy-free:
// localized type labels, the identity fallback, the frozen logged-date
// template, and the origin/flavor label resolvers are INJECTED options — this
// module owns no user-facing copy. Identity precedence is consumed from the
// domain owner (deriveEntryName, never re-declared). The locked date
// composition is UTC day + short month + full year behind the injected
// template — never local time, never the catalog row day+month form, never a
// relative date. Presence is the stored truth: per-section AND per-slider,
// explicit null is absence (never a midpoint — the intensity acceptance
// contract) while zero is the answered endpoint (a value). Unknown or retired
// flavor ids render verbatim in stored order; price passes through with no
// formatting opinions. Defensive display parse: malformed optional values
// resolve to absent (never a crash); an unparseable logged_at cannot render
// the locked format, so the row is unreadable (null — the page existing
// placeholder shape; the full-page error surface stays story 4.6 work).

import { deriveEntryName, VERDICTS, type Verdict } from "@forgetfuldrinker/domain";

/** The raw id-addressed row shape the stable single-doorway seam returns. */
export interface EntryDetailRowInput {
	id: string | number;
	data: Record<string, unknown>;
}

export type EntryDetailSliderAxis = "sweetDry" | "lightFull" | "smoothPunchy";

export interface EntryDetailSliderValue {
	id: EntryDetailSliderAxis;
	value: number;
}

export interface EntryDetailProjectionOptions {
	/** Localized display labels per known Spirit Type id; unknown ids stay verbatim. */
	typeLabels: Readonly<Record<string, string>>;
	/** Caller-owned localized identity fallback containing the {type} token. */
	fallbackTemplate: `${string}{type}${string}`;
	/** Caller-owned frozen logged-date template containing the {date} token. */
	loggedTemplate: string;
	/** Caller-owned Origin label resolver (stored id → display label, or null). */
	originLabelFor: (type: string, origin: string | null) => string | null;
	/** Caller-owned flavor label resolver (bundled id → label, or null = verbatim). */
	flavorLabelFor: (tagId: string) => string | null;
}

export interface EntryDetailDisplay {
	displayName: string;
	typeLabel: string;
	originLabel: string | null;
	loggedLabel: string;
	verdict: Verdict;
	flavors: readonly string[];
	intensity: ReadonlyArray<EntryDetailSliderValue>;
	notes: string | null;
	pricePaid: string | null;
}

const SLIDER_AXES = [
	{ id: "sweetDry", column: "slider_sweet_dry" },
	{ id: "lightFull", column: "slider_light_full" },
	{ id: "smoothPunchy", column: "slider_smooth_punchy" },
] as const;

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

function isPresentString(value: unknown): value is string {
	return typeof value === "string" && value.trim().length > 0;
}

/** Malformed optional values resolve to absent — blank or non-string is absent. */
function optionalText(value: unknown): string | null {
	return isPresentString(value) ? value : null;
}

/** Catalog-projection precedent: unknown nonblank types render verbatim. */
function resolveTypeLabel(
	type: unknown,
	typeLabels: EntryDetailProjectionOptions["typeLabels"],
): string | null {
	if (!isPresentString(type)) return null;
	const label = Object.hasOwn(typeLabels, type) ? typeLabels[type] : type;
	return isPresentString(label) ? label : null;
}

/**
 * Stored flavor tags are JSON text (an already-parsed string array is accepted
 * too, mirroring the catalog boundary). Malformed payloads never crash: the
 * whole field resolves to absent. Resolved labels keep stored order; an id
 * outside the bundled lexicon renders verbatim (retired taxonomy contract).
 */
function parseFlavorLabels(
	value: unknown,
	flavorLabelFor: EntryDetailProjectionOptions["flavorLabelFor"],
): readonly string[] {
	let tags: unknown = value;
	if (typeof tags === "string") {
		try {
			tags = JSON.parse(tags) as unknown;
		} catch {
			return [];
		}
	}
	if (!Array.isArray(tags)) return [];
	const labels: string[] = [];
	for (const tag of tags) {
		if (typeof tag !== "string") return [];
		labels.push(flavorLabelFor(tag) ?? tag);
	}
	return labels;
}

/**
 * Story 6.2 additive export (D5): the locked date-part composition behind the
 * injected template — UTC day + short month + full year (e.g. "30 Jul 2026").
 * A non-string or unparseable logged_at cannot render the locked format — the
 * caller receives null. The share payload composer's `{date}` fill consumes
 * THIS exact composition through the page-injected `dateFor` resolver (never
 * a fork, never local time, never the catalog day+month form, never relative).
 */
export function composeLoggedDatePart(value: unknown): string | null {
	if (typeof value !== "string") return null;
	const date = new Date(value);
	if (!Number.isFinite(date.getTime())) return null;
	const month = SHORT_MONTHS[date.getUTCMonth()];
	if (month === undefined) return null;
	return `${date.getUTCDate()} ${month} ${date.getUTCFullYear()}`;
}

/**
 * The locked composition behind the injected template: UTC day + short month +
 * full year. A non-string or unparseable logged_at cannot render the locked
 * format — the caller receives null (the unreadable-row shape).
 */
function composeLoggedLabel(value: unknown, loggedTemplate: string): string | null {
	if (typeof loggedTemplate !== "string" || !loggedTemplate.includes("{date}")) {
		throw new TypeError("Entry detail loggedTemplate must contain the {date} token");
	}
	const composed = composeLoggedDatePart(value);
	return composed === null ? null : loggedTemplate.split("{date}").join(composed);
}

/**
 * Project one found row into the display-ready detail shape, or null when the
 * row is unreadable (missing/blank type or verdict outside the locked
 * vocabulary, or an unparseable logged_at). Deterministic and side-effect free.
 */
export function projectEntryDetail(
	row: EntryDetailRowInput,
	options: EntryDetailProjectionOptions,
): EntryDetailDisplay | null {
	const data: unknown = row.data;
	if (typeof data !== "object" || data === null || Array.isArray(data)) return null;
	const record = data as Record<string, unknown>;

	const type = record.type;
	const typeLabel = resolveTypeLabel(type, options.typeLabels);
	if (typeLabel === null || typeof type !== "string") return null;
	const verdict = record.verdict;
	if (typeof verdict !== "string" || !VERDICTS.includes(verdict as Verdict)) return null;
	const loggedLabel = composeLoggedLabel(record.logged_at, options.loggedTemplate);
	if (loggedLabel === null) return null;

	const origin = typeof record.origin === "string" ? record.origin : null;
	const displayName = deriveEntryName({
		typeLabel,
		fallbackTemplate: options.fallbackTemplate,
		nameOverride: optionalText(record.name_override),
		distillery: optionalText(record.distillery),
		expression: optionalText(record.expression),
	});

	// Per-slider presence: only a finite number is a value; explicit null (and
	// any malformed value) drops exactly its own row — never coerced, never a
	// midpoint. Zero is the answered endpoint.
	const intensity: EntryDetailSliderValue[] = [];
	for (const axis of SLIDER_AXES) {
		const value = record[axis.column];
		if (typeof value === "number" && Number.isFinite(value)) {
			intensity.push({ id: axis.id, value });
		}
	}

	return {
		displayName,
		typeLabel,
		originLabel: options.originLabelFor(type, origin),
		loggedLabel,
		verdict: verdict as Verdict,
		flavors: parseFlavorLabels(record.flavor_tags, options.flavorLabelFor),
		intensity,
		notes: optionalText(record.notes),
		pricePaid: optionalText(record.price_paid),
	};
}
