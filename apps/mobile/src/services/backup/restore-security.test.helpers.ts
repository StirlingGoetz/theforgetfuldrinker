// R2 test-only producer fixtures. Never import a test runner from this module.
import flavorLexicon from "../../assets/data/flavor-lexicon.json" with { type: "json" };
import type { RestoreEntryRow } from "./restore-decisions.ts";
import { serializeSnapshot } from "./serializer.ts";

export const fixtureActivity = { calls: 0, bytes: 0 };

export const BYTE_LIMIT = 33_554_432;
export const CHUNK_LIMIT = 65_536;
export const EXPORTED_AT = "2026-09-10T09:00:00.000Z";
export const FLAG = "milestone_backup_suggestion_dismissed";

export function securityRow(overrides: Partial<RestoreEntryRow> = {}): RestoreEntryRow {
	fixtureActivity.calls += 1;
	return {
		id: "r2-synthetic-1",
		type: "unknown-nonblank-type",
		distillery: "Synthetic maker",
		expression: null,
		name_override: "Synthetic name",
		origin: null,
		flavor_tags: ["", "custom synthetic", "flavor-retired-synthetic"],
		slider_sweet_dry: 0,
		slider_light_full: null,
		slider_smooth_punchy: 1,
		verdict: "Loved",
		notes: 'Synthetic 😀 \uFEFF [ { \\ " } ]',
		price_paid: "0",
		logged_at: "2026-08-01T01:02:03.000Z",
		activity_at: "2026-09-01T04:05:06.000Z",
		...overrides,
	};
}

export function producerText(rows: readonly RestoreEntryRow[] = [securityRow()]): string {
	fixtureActivity.calls += 1;
	return serializeSnapshot(rows, EXPORTED_AT, { [FLAG]: "1" });
}

export function compatibilityRows(count = 512): RestoreEntryRow[] {
	const tags = [
		...flavorLexicon.tags.map((tag) => tag.id),
		...Array.from({ length: 501 }, (_, n) =>
			n % 2 ? `custom synthetic ${n}` : `flavor-retired-${n}`,
		),
		"",
	];
	return Array.from({ length: count }, (_, n) =>
		securityRow({
			id: `r2-synthetic-${n}`,
			flavor_tags: tags,
			name_override: "n".repeat(1025),
			notes: `${"s".repeat(4097)} 😀 \uFEFF [\\"]`,
			price_paid: "p".repeat(257),
			slider_sweet_dry: n % 2 ? null : 0,
		}),
	);
}

// Only call boundary factories inside an isolated measured process.
export function exactProducerBytes(size: number, multibyte = false): string {
	const base = producerText([securityRow({ notes: "" })]);
	const padding = size - Buffer.byteLength(base, "utf8");
	if (padding < 0) throw new Error("R2-FIXTURE-SIZE");
	const notes = multibyte
		? "é".repeat(Math.floor(padding / 2)) + "x".repeat(padding % 2)
		: "x".repeat(padding);
	return producerText([securityRow({ notes })]);
}

// The native boundary owns bytes, so do not first allocate a full notes string,
// serialized string and Buffer. Only the small producer envelope is encoded.
export function exactProducerByteArray(size: number): Uint8Array {
	const base = producerText([securityRow({ notes: "" })]);
	const start = base.indexOf('"notes":""') + '"notes":"'.length;
	if (start < '"notes":"'.length) throw new Error("R2-FIXTURE-NOTES");
	const prefix = Buffer.from(base.slice(0, start), "utf8");
	const suffix = Buffer.from(base.slice(start), "utf8");
	if (size < prefix.length + suffix.length) throw new Error("R2-FIXTURE-SIZE");
	const bytes = new Uint8Array(size);
	bytes.set(prefix);
	bytes.fill(0x78, prefix.length, size - suffix.length);
	bytes.set(suffix, size - suffix.length);
	return bytes;
}

export function deepText(depth: number, version = 1): string {
	fixtureActivity.calls += 1;
	// Iterative text generation; no recursive hostile object allocation.
	return `{"version":${version},"nested":${"[".repeat(depth - 1)}0${"]".repeat(depth - 1)}}`;
}
