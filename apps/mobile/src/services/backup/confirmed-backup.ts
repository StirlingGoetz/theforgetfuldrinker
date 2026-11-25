import { parseBackupTimestampIso } from "../../data/backup-relative-date.ts";
import { isWellFormedFolderReference, type MetaBookkeepingPort } from "./ports.ts";
import {
	parseReplacementJournal,
	parseUnambiguousPrivate,
	sameContent,
	validOperation,
} from "./replacement-journal.ts";
import {
	BACKUP_LAST_CONFIRMED,
	type ConfirmedBackup,
	REPLACEMENT_AUTHORITY_PREFIX,
	REPLACEMENT_JOURNAL_PREFIX,
	REPLACEMENT_SPACE_PREFIX,
	type ReplacementCrypto,
	replacementNames,
	SPACE_AUTHORITY_PREFIX,
	SPACE_JOURNAL_PREFIX,
} from "./replacement-types.ts";
import { type BackupSetupState, decideBackupSetupState } from "./setup-state.ts";

const exact = (v: unknown, names: string[]): v is Record<string, unknown> =>
	typeof v === "object" &&
	v !== null &&
	!Array.isArray(v) &&
	Object.keys(v).length === names.length &&
	names.every((k) => Object.hasOwn(v, k));
const content = (v: unknown): v is { byteLength: number; sha256: string } =>
	exact(v, ["byteLength", "sha256"]) &&
	Number.isSafeInteger(v.byteLength) &&
	(v.byteLength as number) >= 0 &&
	typeof v.sha256 === "string" &&
	/^[a-f0-9]{64}$/.test(v.sha256);

export function parseConfirmedBackup(raw: string): ConfirmedBackup {
	const decoded: unknown = JSON.parse(raw);
	const extended =
		typeof decoded === "object" &&
		decoded !== null &&
		"version" in decoded &&
		decoded.version === 2;
	const v: unknown = extended ? parseUnambiguousPrivate(raw) : decoded;
	if (
		!exact(v, [
			...(extended ? ["spaceId"] : []),
			"version",
			"origin",
			"folder",
			"fingerprint",
			"operationId",
			"timestamp",
			"candidate",
			"final",
		]) ||
		v.version !== (extended ? 2 : 1) ||
		(extended &&
			(typeof v.spaceId !== "string" ||
				!/^[1-9][0-9]*$/.test(v.spaceId) ||
				v.origin !== "native")) ||
		!isWellFormedFolderReference(v.folder) ||
		!exact(v.folder, ["platform", "uri", "displayName"]) ||
		typeof v.fingerprint !== "string" ||
		!/^[a-f0-9]{64}$/.test(v.fingerprint) ||
		parseBackupTimestampIso(v.timestamp) === null
	)
		throw new Error("backup confirmation is invalid");
	if (v.origin === "legacy-compatible") {
		if (v.operationId !== null || v.candidate !== null || v.final !== null)
			throw new Error("backup legacy confirmation is invalid");
	} else if (v.origin === "native") {
		const f = v.final;
		if (
			!validOperation(v.operationId) ||
			!content(v.candidate) ||
			!exact(f, ["name", "uri", "kind", "byteLength", "sha256", "creatorOperationId"]) ||
			f.name !== replacementNames(extended ? (v.spaceId as string) : null).F ||
			f.kind !== "file" ||
			typeof f.uri !== "string" ||
			!f.uri.trim() ||
			f.creatorOperationId !== v.operationId ||
			!sameContent(f as unknown as { byteLength: number; sha256: string }, v.candidate)
		)
			throw new Error("backup native confirmation is invalid");
	} else throw new Error("backup confirmation origin is invalid");
	return v as ConfirmedBackup;
}

/** One attempted put and one exact readback, even after an effect-then-throw. */
export async function acknowledgePrivate(
	meta: MetaBookkeepingPort,
	key: string,
	raw: string,
): Promise<void> {
	let failure: unknown;
	try {
		await meta.set(key, raw);
	} catch (error) {
		failure = error;
	}
	try {
		if ((await meta.get(key)) === raw) return;
	} catch (error) {
		if (failure === undefined) failure = error;
	}
	throw failure ?? new Error("backup private checkpoint unconfirmed");
}

export async function readConfirmedRecord(
	meta: MetaBookkeepingPort,
	crypto?: ReplacementCrypto,
): Promise<ConfirmedBackup | null> {
	const raw = await meta.get(BACKUP_LAST_CONFIRMED);
	if (raw === null) return null;
	const c = parseConfirmedBackup(raw);
	if (
		(crypto ? await crypto.sha256(c.folder.uri) : folderFingerprint(c.folder.uri)) !== c.fingerprint
	)
		throw new Error("backup confirmation folder mismatch");
	return c;
}

/** Bounded read-only legacy admission. Read C last to close partial raw-tuple races. */
export async function readConfirmedBackup(
	meta: MetaBookkeepingPort,
	crypto?: ReplacementCrypto,
): Promise<BackupSetupState> {
	const c = await readConfirmedRecord(meta, crypto);
	if (c) return { arm: "state-b", reference: c.folder, timestamp: c.timestamp };
	const ref = await meta.get("backup_folder_reference");
	const time = await meta.get("backup_last_timestamp");
	const derived = decideBackupSetupState(ref, time);
	let admissible = false;
	let extensionKeys: string[] = [];
	if (derived.arm === "state-b") {
		const digest = crypto
			? await crypto.sha256(derived.reference.uri)
			: folderFingerprint(derived.reference.uri);
		const j = await meta.get(REPLACEMENT_JOURNAL_PREFIX + digest);
		const k = await meta.get(REPLACEMENT_AUTHORITY_PREFIX + digest);
		extensionKeys = [
			REPLACEMENT_SPACE_PREFIX,
			SPACE_JOURNAL_PREFIX,
			SPACE_AUTHORITY_PREFIX,
			"backup_retention_handoff:",
		].map((prefix) => prefix + digest);
		const markers = await Promise.all(extensionKeys.map((key) => meta.get(key)));
		if (k === null && markers.every((value) => value === null)) {
			if (j === null) admissible = true;
			else {
				try {
					const parsed = parseReplacementJournal(j, digest, derived.reference);
					if (parsed.bookkeeping && ["completed", "established"].includes(parsed.phase)) {
						// Old acknowledged cleanup can retain the established phase. Apply
						// ALL completed-generation constraints, never just the flag.
						parseReplacementJournal(
							JSON.stringify({ ...parsed, phase: "completed" }),
							digest,
							derived.reference,
						);
						admissible = true;
					}
				} catch {
					/* Present invalid authority never falls back. */
				}
			}
		}
	}
	const refAfter = await meta.get("backup_folder_reference");
	const timeAfter = await meta.get("backup_last_timestamp");
	const markersAfter = await Promise.all(extensionKeys.map((key) => meta.get(key)));
	const latest = await readConfirmedRecord(meta, crypto);
	if (latest) return { arm: "state-b", reference: latest.folder, timestamp: latest.timestamp };
	return admissible &&
		markersAfter.every((value) => value === null) &&
		refAfter === ref &&
		timeAfter === time
		? derived
		: { arm: "state-a" };
}

/** Called only by a real new native writer, before changing any raw success fields. */
export async function freezeConfirmedBaseline(
	meta: MetaBookkeepingPort,
	crypto: ReplacementCrypto,
): Promise<void> {
	if (await readConfirmedRecord(meta, crypto)) return;
	const prior = await readConfirmedBackup(meta, crypto);
	if (prior.arm !== "state-b") return;
	const baseline: ConfirmedBackup = {
		version: 1,
		origin: "legacy-compatible",
		folder: prior.reference,
		fingerprint: await crypto.sha256(prior.reference.uri),
		operationId: null,
		timestamp: prior.timestamp,
		candidate: null,
		final: null,
	};
	await acknowledgePrivate(meta, BACKUP_LAST_CONFIRMED, JSON.stringify(baseline));
}

/** Exact SHA-256 of UTF-8 folder bytes for synchronous closed-record validation.
 * Status parsing is store-only and does not await a native/WebCrypto worker.
 * This comparison is not an authentication primitive or provider authority.
 */
function folderFingerprint(text: string): string {
	const constants = [
		0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
		0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
		0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
		0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
		0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
		0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
		0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
		0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
	];
	const bytes: number[] = [];
	for (const character of text) {
		let p = character.codePointAt(0) ?? 0;
		if (p >= 0xd800 && p <= 0xdfff) p = 0xfffd;
		if (p < 128) bytes.push(p);
		else if (p < 2048) bytes.push(0xc0 | (p >>> 6), 0x80 | (p & 63));
		else if (p < 65536) bytes.push(0xe0 | (p >>> 12), 0x80 | ((p >>> 6) & 63), 0x80 | (p & 63));
		else
			bytes.push(
				0xf0 | (p >>> 18),
				0x80 | ((p >>> 12) & 63),
				0x80 | ((p >>> 6) & 63),
				0x80 | (p & 63),
			);
	}
	const length = bytes.length * 8;
	bytes.push(128);
	while (bytes.length % 64 !== 56) bytes.push(0);
	const high = Math.floor(length / 0x100000000);
	for (const word of [high, length >>> 0])
		for (const shift of [24, 16, 8, 0]) bytes.push((word >>> shift) & 255);
	const state = [
		0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
	];
	const rotate = (n: number, count: number) => (n >>> count) | (n << (32 - count));
	for (let start = 0; start < bytes.length; start += 64) {
		const w = new Int32Array(64);
		for (let i = 0; i < 16; i++)
			w[i] =
				(bytes[start + i * 4]! << 24) |
				(bytes[start + i * 4 + 1]! << 16) |
				(bytes[start + i * 4 + 2]! << 8) |
				bytes[start + i * 4 + 3]!;
		for (let i = 16; i < 64; i++) {
			const x = w[i - 15]!,
				y = w[i - 2]!;
			w[i] =
				(w[i - 16]! +
					(rotate(x, 7) ^ rotate(x, 18) ^ (x >>> 3)) +
					w[i - 7]! +
					(rotate(y, 17) ^ rotate(y, 19) ^ (y >>> 10))) |
				0;
		}
		let [a, b, c, d, e, f, g, h] = state as [
			number,
			number,
			number,
			number,
			number,
			number,
			number,
			number,
		];
		for (let i = 0; i < 64; i++) {
			const t1 =
				(h +
					(rotate(e, 6) ^ rotate(e, 11) ^ rotate(e, 25)) +
					((e & f) ^ (~e & g)) +
					constants[i]! +
					w[i]!) |
				0;
			const t2 =
				((rotate(a, 2) ^ rotate(a, 13) ^ rotate(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
			h = g;
			g = f;
			f = e;
			e = (d + t1) | 0;
			d = c;
			c = b;
			b = a;
			a = (t1 + t2) | 0;
		}
		for (const [i, v] of [a, b, c, d, e, f, g, h].entries()) state[i] = (state[i]! + v) | 0;
	}
	return state.map((word) => (word >>> 0).toString(16).padStart(8, "0")).join("");
}
