// Story 7.1 (DEV Task 4) — the relative-date composition for the State B
// status row ("Last backup: {relative date}, {time}"). Pure / store-free /
// RN-free / IO-free: stored ISO 8601 UTC + injected now → the composed display
// line, deterministic and input-immutability-proven (R01-6). EN-only per the
// story record; the relative vocabulary (today / yesterday / weekday names /
// the date fallback) is module-local date-composition vocabulary in the
// catalog-read.ts SHORT_MONTHS precedent — production date words already live
// beside their pure composition module, and the externalized-strings gate's
// channels (JSX text / named props / brace literals) do not fire on them.
//
// Absent/malformed stored timestamps NEVER compose a display (R01-5): absent =
// no composition, never invented. The strict ISO-instant shape is shared with
// the persisted-state derivation (`setup-state.ts`) so the page can never
// disagree with itself about what a committed timestamp is.

/** Strict ISO 8601 UTC instant shape the engine writes (Date.toISOString()). */
const ISO_UTC_INSTANT_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;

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

const WEEKDAYS = [
	"Sunday",
	"Monday",
	"Tuesday",
	"Wednesday",
	"Thursday",
	"Friday",
	"Saturday",
] as const;

/** Module-local relative vocabulary (UTC calendar-day comparison; EN-only). */
const TODAY = "today";
const YESTERDAY = "yesterday";

/**
 * The strict stored-timestamp validator: ONLY a full ISO 8601 UTC instant
 * (calendar date + T + time + Z) parses — a loose `Date.parse` would accept
 * "yesterday" and fabricate a display. Returns the parsed UTC date, or null
 * for absent/malformed input (never throws on stored truth).
 */
export function parseBackupTimestampIso(value: unknown): Date | null {
	if (typeof value !== "string" || !ISO_UTC_INSTANT_RE.test(value)) return null;
	const parsed = new Date(value);
	if (Number.isNaN(parsed.getTime())) return null;
	// Reject shape-valid but impossible dates (out-of-range components rotate
	// under Date parsing — the strict calendar re-check keeps stored truth honest).
	const [datePart] = value.split("T");
	const utcCalendarDate =
		`${parsed.getUTCFullYear()}`.padStart(4, "0") +
		"-" +
		`${parsed.getUTCMonth() + 1}`.padStart(2, "0") +
		"-" +
		`${parsed.getUTCDate()}`.padStart(2, "0");
	if (datePart !== utcCalendarDate) {
		return null;
	}
	return parsed;
}

function utcDayKey(date: Date): string {
	return (
		`${date.getUTCFullYear()}`.padStart(4, "0") +
		`${date.getUTCMonth() + 1}`.padStart(2, "0") +
		`${date.getUTCDate()}`.padStart(2, "0")
	);
}

function relativeDateWord(stored: Date, now: Date): string | null {
	const storedKey = utcDayKey(stored);
	const nowKey = utcDayKey(now);
	if (storedKey === nowKey) return TODAY;
	const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
	if (storedKey === utcDayKey(yesterday)) return YESTERDAY;
	// Within the past week → the weekday name; older → the UTC calendar date
	// (the house short-month form: UTC day + short month + full year).
	const weekAgo = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000);
	if (stored.getTime() > weekAgo.getTime() && stored.getTime() < now.getTime()) {
		const weekday = WEEKDAYS[stored.getUTCDay()];
		return weekday ?? null;
	}
	const month = SHORT_MONTHS[stored.getUTCMonth()];
	if (month === undefined) return null;
	return `${stored.getUTCDate()} ${month} ${stored.getUTCFullYear()}`;
}

/**
 * Composes the frozen `Last backup: {relative date}, {time}` line from the
 * stored UTC timestamp and the injected now. Returns null when either side is
 * absent/malformed — a display is never invented from nothing (R01-5).
 * The template is caller-owned copy (the frozen cell); the module owns no
 * user-facing template bytes.
 */
export function composeBackupLastBackupLine(
	storedIso: unknown,
	nowIso: unknown,
	lastBackupTemplate: string,
): string | null {
	if (typeof lastBackupTemplate !== "string" || lastBackupTemplate.length === 0) return null;
	const stored = parseBackupTimestampIso(storedIso);
	const now = parseBackupTimestampIso(nowIso);
	if (stored === null || now === null) return null;
	const relative = relativeDateWord(stored, now);
	if (relative === null) return null;
	const time = `${`${stored.getUTCHours()}`.padStart(2, "0")}:${`${stored.getUTCMinutes()}`.padStart(2, "0")}`;
	return lastBackupTemplate.replace("{relative date}", relative).replace("{time}", time);
}
