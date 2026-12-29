// The original flavor_tags remains the only Palate column. No inference from a
// descriptor, timestamp or legacy row can create a Nose or Finish observation.
export const AFTERFEELS = ["oily", "warming", "drying"] as const;
export const LENGTHS = ["short", "medium", "long"] as const;
export type Afterfeel = (typeof AFTERFEELS)[number];
export type FinishLength = (typeof LENGTHS)[number];
export const JOURNAL_COLUMNS = [
	"nose_flavor_tags",
	"finish_flavor_tags",
	"finish_afterfeel",
	"finish_persistence",
] as const;
export interface JournalNotes {
	nose_flavor_tags: readonly string[] | null;
	finish_flavor_tags: readonly string[] | null;
	finish_afterfeel: readonly Afterfeel[] | null;
	finish_persistence: FinishLength | null;
}
export const EMPTY_JOURNAL: JournalNotes = {
	nose_flavor_tags: null,
	finish_flavor_tags: null,
	finish_afterfeel: null,
	finish_persistence: null,
};
export function hasJournal(j: JournalNotes): boolean {
	return !!(
		j.nose_flavor_tags?.length ||
		j.finish_flavor_tags?.length ||
		j.finish_afterfeel?.length ||
		j.finish_persistence
	);
}
function validArray(tags: unknown, check?: () => void): boolean {
	if (tags === null) return true;
	if (!Array.isArray(tags)) return false;
	for (let i = 0; i < tags.length; i++) {
		if ((i & 0xffff) === 0) check?.();
		if (typeof tags[i] !== "string" || tags[i].length > 128) return false;
	}
	return true;
}
function isAfterfeel(value: unknown): value is readonly Afterfeel[] | null {
	return (
		value === null ||
		(Array.isArray(value) &&
			value.length <= AFTERFEELS.length &&
			value.every((item) => AFTERFEELS.includes(item)) &&
			new Set(value).size === value.length)
	);
}
function isLength(value: unknown): value is FinishLength | null {
	return value === null || LENGTHS.some((item) => item === value);
}
export function validJournal(row: Record<string, unknown>, check?: () => void): boolean {
	return (
		validArray(row.nose_flavor_tags, check) &&
		validArray(row.finish_flavor_tags, check) &&
		isAfterfeel(row.finish_afterfeel) &&
		isLength(row.finish_persistence)
	);
}
function parseArray(value: unknown): unknown {
	if (typeof value !== "string") return value;
	try {
		return JSON.parse(value);
	} catch {
		return undefined;
	}
}
// Drafts and display tolerate a bad field independently. A backup must fail
// instead of silently replacing an unreadable observation with absence.
export function readJournal(row: Record<string, unknown>, strict = false): JournalNotes {
	const nose = parseArray(row.nose_flavor_tags),
		finish = parseArray(row.finish_flavor_tags),
		feel = parseArray(row.finish_afterfeel),
		length = row.finish_persistence;
	const tags = (v: unknown): readonly string[] | null => {
		if (validArray(v)) return v as readonly string[] | null;
		if (strict) throw new TypeError("Invalid stored journal tags");
		return null;
	};
	if (strict && (!isAfterfeel(feel) || !isLength(length)))
		throw new TypeError("Invalid stored finish");
	return {
		nose_flavor_tags: tags(nose),
		finish_flavor_tags: tags(finish),
		finish_afterfeel: isAfterfeel(feel) ? feel : null,
		finish_persistence: isLength(length) ? length : null,
	};
}
export function journalColumn(
	journal: Partial<JournalNotes> | undefined,
	column: keyof JournalNotes,
): string | null {
	const value = journal?.[column];
	return value == null ? null : typeof value === "string" ? value : JSON.stringify(value);
}
export function journalInsert(journal?: Partial<JournalNotes>) {
	if (!journal || !JOURNAL_COLUMNS.some((key) => Object.hasOwn(journal, key)))
		return { columns: "", placeholders: "", params: [] };
	if (!validJournal(journal as Record<string, unknown>)) throw new TypeError("Invalid journal");
	return {
		columns: ', "nose_flavor_tags", "finish_flavor_tags", "finish_afterfeel", "finish_persistence"',
		placeholders: ", ?, ?, ?, ?",
		params: JOURNAL_COLUMNS.map((key) => journalColumn(journal, key)),
	};
}
