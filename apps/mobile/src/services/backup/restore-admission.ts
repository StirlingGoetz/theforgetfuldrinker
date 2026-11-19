// Shared R2/S1 admission bounds. No field or flavor-cardinality limit is added.
export const RESTORE_BYTE_LIMIT = 33_554_432;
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
	for (let index = 0; index < text.length; index += 1) {
		if ((index & (RESTORE_CHUNK_BYTES - 1)) === 0) checkBudget();
		const code = text.charCodeAt(index);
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
		if ((index & (RESTORE_CHUNK_BYTES - 1)) === 0) checkBudget();
		const code = text.charCodeAt(index);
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
