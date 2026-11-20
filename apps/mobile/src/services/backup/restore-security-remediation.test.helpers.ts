// Synthetic dense fixtures: never materialize the hostile graph in the runner.
import { BYTE_LIMIT, producerText, securityRow } from "./restore-security.test.helpers.ts";
export const GRAPH_CASES = [
	"dense-entries",
	"dense-arrays",
	"wide-root",
	"wide-row",
	"wide-meta",
	"tags-early",
	"tags-middle",
	"tags-late",
	"valid-tags",
] as const;
export function graphFixture(id: string): Uint8Array {
	if (id.startsWith("tags-") || id === "valid-tags") {
		const row = producerText([securityRow({ flavor_tags: [] })]);
		const where = row.indexOf('"flavor_tags":[]') + '"flavor_tags":['.length;
		const count = 400_000;
		const fault = id === "tags-early" ? 0 : id === "tags-middle" ? count / 2 : count - 1;
		const tags =
			id === "valid-tags"
				? `${'"",'.repeat(count - 1)}""`
				: `${'"",'.repeat(fault)}17${",17".repeat(count - fault - 1)}`;
		return Buffer.from(row.slice(0, where) + tags + row.slice(where), "utf8");
	}
	const prefixes: Record<string, [string, string]> = {
		"dense-entries": ['{"version":1,"entries":[', "]}"],
		"dense-arrays": ['{"version":1,"entries":[', "]}"],
		"wide-root": ['{"version":1,', "}"],
		"wide-row": ['{"version":1,"entries":[{', "}]}"],
		"wide-meta": ['{"version":1,"meta":{', "}}"],
	};
	const pair = prefixes[id];
	if (!pair) throw new Error("R2-UNKNOWN-GRAPH-FIXTURE");
	const [prefix, suffix] = pair;
	const bytes = Buffer.alloc(BYTE_LIMIT, 32);
	let cursor = bytes.write(prefix);
	if (id.startsWith("dense-")) {
		const pattern = id === "dense-arrays" ? "[]," : "{},";
		const slots = Math.floor((BYTE_LIMIT - prefix.length - suffix.length + 1) / pattern.length);
		const total = slots * pattern.length;
		bytes.write(pattern, cursor);
		for (let filled = pattern.length; filled < total; ) {
			const amount = Math.min(filled, total - filled);
			bytes.copy(bytes, cursor + filled, cursor, cursor + amount);
			filled += amount;
		}
		cursor += total - 1;
	} else {
		let index = 0;
		for (;;) {
			const key = `"x${index++}":0,`;
			if (cursor + key.length + suffix.length > BYTE_LIMIT) break;
			cursor += bytes.write(key, cursor);
		}
		cursor -= 1;
	}
	bytes.write(suffix, cursor);
	return bytes;
}
