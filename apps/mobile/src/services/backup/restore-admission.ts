// Shared R2/S1 admission bounds. No field or flavor-cardinality limit is added.

import { JOURNAL_COLUMNS } from "../../journal.ts";
import { JOURNAL_FORMAT_ID, JOURNAL_VERSION } from "./serializer.ts";
import { RESTORE_BYTE_LIMIT } from "./snapshot-size.ts";

const stageArrays = new Set<string>(JOURNAL_COLUMNS.slice(0, 3));
const stageKeys = new Set<string>(JOURNAL_COLUMNS);

export { RESTORE_BYTE_LIMIT } from "./snapshot-size.ts";
export const RESTORE_CHUNK_BYTES = 65_536;
const RESTORE_MAX_DEPTH = 4;
const RESTORE_PROCESSING_MS = 5_000;

/** Cooperative only: synchronous provider/parser calls cannot be interrupted. */
export function createRestoreBudget(): () => void {
	const started = performance.now();
	return () => {
		if (performance.now() - started > RESTORE_PROCESSING_MS) {
			throw new Error("Restore admission budget exceeded");
		}
	};
}

/** Saturating UTF8 count without an encoded copy, followed by a nonrecursive
 * quote/escape-aware depth scan. Neither pass normalizes the input/BOM. */
export function admitRestoreText(text: string, checkBudget: () => void): boolean {
	let bytes = 0;
	let nextBlock = 0;
	for (let index = 0; index < text.length; index += 1) {
		let code: number;
		if (index >= nextBlock) {
			checkBudget();
			nextBlock = Math.min(
				text.length,
				index + RESTORE_CHUNK_BYTES,
				index + RESTORE_BYTE_LIMIT - bytes + 1,
			);
			// Consume the verified ASCII prefix once, then handle the returned
			// non-ASCII unit without walking back over any part of the prefix.
			const match = /[\u0080-\uffff]/.exec(text.slice(index, nextBlock));
			const ascii = match?.index ?? nextBlock - index;
			bytes += ascii;
			if (bytes > RESTORE_BYTE_LIMIT) return false;
			index += ascii;
			if (!match) {
				index -= 1;
				continue;
			}
			code = match[0].charCodeAt(0);
		} else code = text.charCodeAt(index);
		if (code < 0x80) bytes += 1;
		else if (code < 0x800) bytes += 2;
		else if (code >= 0xd800 && code <= 0xdbff && index + 1 < text.length) {
			const next = text.charCodeAt(index + 1);
			if (next >= 0xdc00 && next <= 0xdfff) {
				bytes += 4;
				index += 1;
			} else bytes += 3;
		} else bytes += 3;
		if (bytes > RESTORE_BYTE_LIMIT) return false;
	}
	let depth = 0;
	let quoted = false;
	let escaped = false;
	for (let index = 0; index < text.length; index += 1) {
		let code: number;
		if ((index & (RESTORE_CHUNK_BYTES - 1)) === 0) {
			checkBudget();
			if (!escaped) {
				const end = Math.min(text.length, index + RESTORE_CHUNK_BYTES);
				const match = /["\\[\]{}]/.exec(text.slice(index, end));
				if (!match) {
					index = end - 1;
					continue;
				}
				index += match.index;
				code = match[0].charCodeAt(0);
			} else code = text.charCodeAt(index);
		} else code = text.charCodeAt(index);
		if (quoted) {
			if (escaped) escaped = false;
			else if (code === 92) escaped = true;
			else if (code === 34) quoted = false;
		} else if (code === 34) quoted = true;
		else if (code === 123 || code === 91) {
			depth += 1;
			if (depth > RESTORE_MAX_DEPTH) return false;
		} else if (code === 125 || code === 93) depth -= 1;
	}
	checkBudget();
	return true;
}

/** Inspect large JSON syntax without materializing attacker-owned containers.
 * This is a routing optimization, not an input cap: small inputs use the same
 * existing predicates after parse. Frames are text-grammar frames, bounded by
 * the already-proved D4; no untrusted object graph is walked or cloned.
 * Only existing key/container/count rules are applied here. Scalar facts are
 * still checked by the original validator. Duplicate keys remain last-wins.
 */
export function inspectRestoreShape(
	text: string,
	checkBudget: () => void,
	rules: {
		rootKeys: readonly string[];
		rowKeys: ReadonlySet<string>;
		metaKeys: readonly string[];
		maxEntries: number;
	},
): { refusal?: "generic" | "version"; text: string } {
	if (text.length < 1_048_576) return { text };
	const STRING = 1,
		NUMBER = 2,
		OBJECT = 4,
		ARRAY = 5,
		INVALID = 8;
	type Context = "root" | "entries" | "row" | "tags" | "format" | "meta" | "skip";
	let cursor = 0,
		nextBudget = RESTORE_CHUNK_BYTES,
		nodes = 0;
	let versionPresent = false,
		versionSupported = false;
	let journalFormat = false,
		versionTwo = false;
	const shadows: Array<[number, number]> = [];
	const syntax = () => {
		throw new SyntaxError("Invalid restore JSON");
	};
	const checkpoint = () => {
		if (cursor >= nextBudget) {
			checkBudget();
			nextBudget = cursor + RESTORE_CHUNK_BYTES;
		}
	};
	const space = () => {
		while (cursor < text.length) {
			const c = text.charCodeAt(cursor);
			if (c !== 32 && c !== 9 && c !== 10 && c !== 13) break;
			cursor += 1;
			checkpoint();
		}
	};
	// Decode only bounded property names; never copy a free-text value or a
	// hostile long key. All accepted key names are shorter than this scratch.
	const string = (key: boolean): string => {
		if (text.charCodeAt(cursor++) !== 34) return syntax();
		let name = "",
			length = 0;
		// Bound the scan to a single budget interval. Only plain string
		// spans can skip per-character grammar checks. Never skip a key.
		let scanAt = cursor + 256;
		while (cursor < text.length) {
			let c: number;
			if (!key && cursor >= scanAt && cursor < nextBudget) {
				const end = Math.min(nextBudget, text.length);
				// biome-ignore lint/suspicious/noControlCharactersInRegex: JSON strings cannot contain raw control characters.
				const special = /["\\\x00-\x1f]/.exec(text.slice(cursor, end));
				if (!special) {
					cursor = end;
					checkpoint();
					continue;
				}
				cursor += special.index + 1;
				c = special[0].charCodeAt(0);
				scanAt = cursor + 256;
			} else c = text.charCodeAt(cursor++);
			checkpoint();
			if (c === 34) return length <= 64 ? name : "";
			if (c < 32) return syntax();
			if (c === 92) {
				c = text.charCodeAt(cursor++);
				if (c === 117) {
					let value = 0;
					for (let n = 0; n < 4; n += 1) {
						const h = text.charCodeAt(cursor++);
						const digit =
							h >= 48 && h <= 57
								? h - 48
								: h >= 65 && h <= 70
									? h - 55
									: h >= 97 && h <= 102
										? h - 87
										: -1;
						if (digit < 0) return syntax();
						value = value * 16 + digit;
					}
					c = value;
				} else {
					const index = '"\\/bfnrt'.indexOf(String.fromCharCode(c));
					if (index < 0) return syntax();
					c = [34, 92, 47, 8, 12, 10, 13, 9][index] as number;
				}
			}
			if (key) {
				length += 1;
				if (length <= 64) name += String.fromCharCode(c);
			}
		}
		return syntax();
	};
	const value = (context: Context, depth: number): number => {
		space();
		checkpoint();
		const start = cursor,
			c = text.charCodeAt(cursor);
		if (c === 34) {
			const decoded = string(context === "format");
			if (context === "format") journalFormat = decoded === JOURNAL_FORMAT_ID;
			return STRING;
		}
		if (c === 123 || c === 91) {
			if (depth > RESTORE_MAX_DEPTH) return syntax();
			nodes += 1;
			cursor += 1;
			space();
			const object = c === 123,
				end = object ? 125 : 93;
			const tracked = object && (context === "root" || context === "row" || context === "meta");
			const fields = tracked
				? new Map<string, { shape: number; start: number; end: number; nodes: number }>()
				: undefined;
			let count = 0,
				invalid = false;
			if (text.charCodeAt(cursor) !== end) {
				for (;;) {
					let key = "",
						child: Context = "skip";
					if (object) {
						nodes += 1;
						key = string(tracked);
						space();
						if (text.charCodeAt(cursor++) !== 58) return syntax();
						space();
						if (context === "root" && key === "entries") child = "entries";
						if (context === "root" && key === "format") {
							journalFormat = false;
							child = "format";
						}
						if (context === "root" && key === "meta") child = "meta";
						if (context === "row" && (key === "flavor_tags" || stageArrays.has(key)))
							child = "tags";
					} else if (context === "entries" && !invalid && count < rules.maxEntries) child = "row";
					const childStart = cursor,
						beforeNodes = nodes;
					const shape = value(child, depth + 1);
					count += 1;
					if (tracked) {
						const allowed =
							context === "root"
								? rules.rootKeys.includes(key)
								: context === "row"
									? rules.rowKeys.has(key) || stageKeys.has(key)
									: rules.metaKeys.includes(key);
						if (!allowed) invalid = true;
						else {
							const previous = fields?.get(key);
							// A discarded dense value must not be materialized just because a
							// later duplicate restores a valid producer field. Mask only that
							// discarded span, preserving the final field and original key order.
							if (previous && previous.nodes > RESTORE_CHUNK_BYTES)
								shadows.push([previous.start, previous.end]);
							fields?.set(key, {
								shape,
								start: childStart,
								end: cursor,
								nodes: nodes - beforeNodes,
							});
						}
						if (context === "root" && key === "version") {
							versionPresent = true;
							const version = shape === NUMBER ? Number(text.slice(childStart, cursor)) : 0;
							versionSupported = version === 1;
							versionTwo = version === JOURNAL_VERSION;
						}
					} else if (!object && context === "entries") {
						if (count > rules.maxEntries || shape !== OBJECT) invalid = true;
					} else if (!object && context === "tags" && shape !== STRING) invalid = true;
					space();
					if (text.charCodeAt(cursor) === end) break;
					if (text.charCodeAt(cursor++) !== 44) return syntax();
					space();
				}
			}
			cursor += 1;
			if (tracked && fields) {
				if (context === "root") {
					if (fields.size !== rules.rootKeys.length) invalid = true;
					let index = 0;
					for (const [key, field] of fields) {
						if (key !== rules.rootKeys[index++]) invalid = true;
						const expected =
							key === "entries"
								? ARRAY
								: key === "meta"
									? OBJECT
									: key === "version" || key === "entryCount"
										? NUMBER
										: STRING;
						if (field.shape !== expected) invalid = true;
					}
				} else if (context === "row") {
					if (
						fields.size !== rules.rowKeys.size &&
						fields.size !== rules.rowKeys.size + stageKeys.size
					)
						invalid = true;
					for (const [key, field] of fields) {
						if (
							stageArrays.has(key)
								? field.shape !== 0 && field.shape !== ARRAY
								: key === "flavor_tags"
									? field.shape !== ARRAY
									: (field.shape & 7) === OBJECT || (field.shape & 7) === ARRAY
						)
							invalid = true;
					}
				} else {
					for (const field of fields.values()) if (field.shape !== STRING) invalid = true;
				}
			}
			return (object ? OBJECT : ARRAY) | (invalid ? INVALID : 0);
		}
		if (c === 116 || c === 102 || c === 110) {
			const literal = c === 116 ? "true" : c === 102 ? "false" : "null";
			if (!text.startsWith(literal, cursor)) return syntax();
			cursor += literal.length;
			return c === 110 ? 0 : 3;
		}
		if (c === 45) cursor += 1;
		const digit = () => text.charCodeAt(cursor) >= 48 && text.charCodeAt(cursor) <= 57;
		if (text.charCodeAt(cursor) === 48) cursor += 1;
		else {
			if (!digit()) return syntax();
			while (digit()) {
				cursor += 1;
				checkpoint();
			}
		}
		if (text.charCodeAt(cursor) === 46) {
			cursor += 1;
			if (!digit()) return syntax();
			while (digit()) {
				cursor += 1;
				checkpoint();
			}
		}
		if (text.charCodeAt(cursor) === 101 || text.charCodeAt(cursor) === 69) {
			cursor += 1;
			if (text.charCodeAt(cursor) === 43 || text.charCodeAt(cursor) === 45) cursor += 1;
			if (!digit()) return syntax();
			while (digit()) {
				cursor += 1;
				checkpoint();
			}
		}
		if (cursor === start) return syntax();
		return NUMBER;
	};
	try {
		const shape = value("root", 1);
		space();
		checkBudget();
		if (cursor !== text.length || (shape & 7) !== OBJECT) return { refusal: "generic", text };
		if (versionPresent && !versionSupported && !(versionTwo && journalFormat))
			return { refusal: "version", text };
		if (shape & INVALID) return { refusal: "generic", text };
		if (!shadows.length) return { text };
		// Only overwritten dense branches are discarded. The single subsequent
		// JSON.parse still owns the sole accepted graph. Never normalize stored data.
		shadows.sort((a, b) => a[0] - b[0]);
		const parts: string[] = [];
		let from = 0;
		for (const [start, end] of shadows) {
			if (start < from) continue;
			parts.push(text.slice(from, start), "null");
			from = end;
			checkBudget();
		}
		parts.push(text.slice(from));
		return { text: parts.join("") };
	} catch {
		return { refusal: "generic", text };
	}
}
