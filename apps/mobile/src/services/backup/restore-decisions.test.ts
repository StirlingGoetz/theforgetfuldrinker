// Story 7.5 ATDD RED scaffold — test-design-story-7-5 §L1a 7.5-UNIT-001 (D45-1…10)
// + §7.5-UNIT-003 (V45-1…8): restore's validate-before-touch decisions as a pure
// plain-Node seam + the version-tagged envelope Zod corpus (contract 2 — the SAME
// locked envelope 7.1 serializes is what 7.5 validates).
//
// The planned production module DOES NOT exist yet (`./restore-decisions.ts`), so
// every arm below fails BEHAVIORALLY at the planned-module guard with a named
// missing-export reason — never an import crash, skip, or zero-work failure (the
// 7.2/7.4 scaffold precedent). The arm bodies encode the FULL planned contract so
// the DEV leaf (Story 7.5 DEV Tasks 1–2) satisfies them by implementing the
// module; scaffold corrections are recorded, never silent. This scaffold task
// writes NO production code (the 7.5 dispatch hard rule): the guard is the only
// seam.
//
// Planned contract (documented here; module/file names are the brief's
// suggestion, final at implementation — behavior is binding):
//
//   restore-decisions.ts (pure / copy-free / store-free / RN-free / IO-free):
//     validateSnapshotFile(text, observation?) → RestoreValidationDecision —
//       parse → envelope schema (Zod at DEV) → version ∈ the supported set
//       {SNAPSHOT_FORMAT_VERSION} → entry count ≥ 0 → entryCount == actual →
//       all entry ids unique → taxonomy ids preserved-as-is → record-owned meta
//       selected through the CONSUMED `readRecordOwnedSnapshotMeta` semantics
//       (exact-"1" sentinels only; a device-local key present in the file's meta
//       is REJECTED — the leak fence extends to the read direction). ANY invalid
//       arm → `{ ok: false, reasonKey }` with ZERO writes (the store/meta/file
//       observation doubles below carry invocation counters and must stay zero).
//     decideRestoreGate(snapshot, currentCommittedCount) → RestoreGateComposition
//       — the {m}/{n}/{date} count-delta composition: {m} = the current
//       committed catalog count INPUT (the caller's FIFO queued READ, taken
//       AFTER validation — never inside it), {n} = the file count, {date} =
//       exportedAt. Pure composition; the module never reads the store.
//     RESTORE_VERSION_REASON_KEY: "settingsRestoreFailureVersionReason" — the
//       version arm's typed reasonKey (the founder-ruled plain reason BYTES are
//       pinned at the strings level, CPIN-7.5a; the module carries only the cell
//       REFERENCE — the 6.1/7.1 copy-free convention).
//     RESTORE_GENERIC_REASON_KEY: "settingsRestoreFailureReason".
//
// Purity (copy-free/store-free/RN-free/IO-free) is asserted from scaffold time:
// the planned module imports nothing Expo/RN/store and owns no copy bytes.

import assert from "node:assert/strict";
import { describe, mock, test } from "node:test";
import flavorLexicon from "../../assets/data/flavor-lexicon.json" with { type: "json" };
import type { FileSystemPort, MetaBookkeepingPort } from "./ports.ts";
import { DEVICE_LOCAL_SNAPSHOT_EXCLUDED_META_KEYS, serializeSnapshot } from "./serializer.ts";

// ---------------------------------------------------------------------------
// The planned 7.5 decision contract (documented; binding at DEV).
// ---------------------------------------------------------------------------

/** The stored entry truth exactly as the dedicated read seam guarantees it. */
type RestoreEntryRow = {
	id: string;
	type: string;
	distillery: string | null;
	expression: string | null;
	name_override: string | null;
	origin: string | null;
	flavor_tags: readonly string[];
	slider_sweet_dry: number | null;
	slider_light_full: number | null;
	slider_smooth_punchy: number | null;
	verdict: string | null;
	notes: string | null;
	price_paid: string | null;
	logged_at: string;
	activity_at: string;
};

type ValidatedSnapshot = {
	exportedAt: string;
	entryCount: number;
	entries: readonly RestoreEntryRow[];
	recordMeta: Readonly<Record<string, string>>;
};

type RestoreValidationDecision =
	| { ok: true; snapshot: ValidatedSnapshot }
	| {
			ok: false;
			reasonKey: "settingsRestoreFailureVersionReason" | "settingsRestoreFailureReason";
	  };

type RestoreGateComposition = {
	/** {m} — the current committed catalog count (the caller's queued READ input). */
	currentCount: number;
	/** {n} — the file's entry count. */
	fileCount: number;
	/** {date} — the snapshot's exportedAt. */
	backupDate: string;
};

/**
 * The write-observing ports the zero-write proof rides: validation is
 * store-free/IO-free, so the doubles' write counters must stay ZERO in every
 * arm (the only store consult in the whole pre-gate flow is the {m} READ the
 * CALLER dispatches after validation — the module itself never consults).
 */
type RestoreObservation = {
	meta: MetaBookkeepingPort;
	file: FileSystemPort;
	queue: { enqueue(job: () => Promise<unknown>): Promise<unknown> };
};

type PlannedDecisions = {
	validateSnapshotFile: (
		text: string,
		observation?: RestoreObservation,
	) => RestoreValidationDecision;
	decideRestoreGate: (
		snapshot: ValidatedSnapshot,
		currentCommittedCount: number,
	) => RestoreGateComposition;
	RESTORE_VERSION_REASON_KEY: string;
	RESTORE_GENERIC_REASON_KEY: string;
	RESTORE_MAX_FILE_TEXT_LENGTH: number;
	RESTORE_MAX_ENTRIES: number;
	RESTORE_MAX_TIMESTAMP_LENGTH: number;
	RESTORE_MAX_FLAVOR_TAG_LENGTH: number;
};

const DECISIONS_PATH = "./restore-decisions.ts";

/**
 * The planned-module guard: every arm fails HERE with the named missing-export
 * reason until the DEV leaf lands the decisions module.
 */
async function plannedDecisions(): Promise<PlannedDecisions> {
	let decisions: PlannedDecisions | undefined;
	try {
		decisions = (await import(DECISIONS_PATH)) as unknown as PlannedDecisions;
	} catch {
		decisions = undefined;
	}
	if (
		decisions === undefined ||
		typeof decisions.validateSnapshotFile !== "function" ||
		typeof decisions.decideRestoreGate !== "function"
	) {
		assert.fail(
			`Story 7.5 RED (missing export): the planned restore decisions module ` +
				`${DECISIONS_PATH} does not exist yet (or its planned exports are absent) — ` +
				`validate-before-touch (Story 7.5 DEV Task 1) is the RED surface; the ` +
				`parse→envelope→version∈{1}→count≥0→count==actual→unique-ids decision ` +
				`contract and the {m}/{n}/{date} gate composition cannot be observed ` +
				`until it lands.`,
		);
	}
	return decisions;
}

// ---------------------------------------------------------------------------
// The version-tagged fixture corpora (canonical shapes produced by the REAL
// locked serializer — V45-1/V45-8 ride serializeSnapshot byte-for-byte).
// ---------------------------------------------------------------------------

const EXPORTED_AT = "2026-09-20T12:00:00.000Z";
const RECORD_OWNED_FLAG_KEY = "milestone_backup_suggestion_dismissed";

function canonicalEntry(overrides: Partial<RestoreEntryRow> = {}): RestoreEntryRow {
	return {
		id: "entry-1",
		type: "scotch",
		distillery: "Glen Example",
		expression: "12 Year",
		name_override: null,
		origin: "speyside",
		flavor_tags: ["vanilla", "oak"],
		slider_sweet_dry: 0.25,
		slider_light_full: null,
		slider_smooth_punchy: 0.5,
		verdict: "Loved",
		notes: "festival pour",
		price_paid: "$50",
		logged_at: "2026-09-01T10:00:00.000Z",
		activity_at: "2026-09-01T10:00:00.000Z",
		...overrides,
	};
}

function canonicalCorpusText(
	entries: readonly RestoreEntryRow[] = [
		canonicalEntry({ id: "entry-1" }),
		canonicalEntry({
			id: "entry-2",
			type: "rum",
			verdict: "Fine",
			logged_at: "2026-09-02T11:00:00.000Z",
			activity_at: "2026-09-02T11:00:00.000Z",
		}),
	],
	recordMeta: Record<string, string> = { [RECORD_OWNED_FLAG_KEY]: "1" },
): string {
	return serializeSnapshot(entries, EXPORTED_AT, recordMeta);
}

/** Parses + mutates + re-stringifies the canonical corpus bytes. */
function mutateCorpus(mutate: (root: Record<string, unknown>) => void): string {
	const root = JSON.parse(canonicalCorpusText()) as Record<string, unknown>;
	mutate(root);
	return JSON.stringify(root);
}

/**
 * Mutates the canonical corpus's FIRST entry through a guarded handle (the
 * lint-clean shape for the malformed-shape arms: no non-null assertions, no
 * assignments inside expressions).
 */
function mutateFirstEntry(
	root: Record<string, unknown>,
	mutate: (entry: Record<string, unknown>) => void,
): void {
	const entries = root.entries;
	if (!Array.isArray(entries) || entries.length === 0) {
		throw new Error("the canonical corpus has no entries to mutate");
	}
	const first = entries[0];
	if (typeof first !== "object" || first === null || Array.isArray(first)) {
		throw new Error("the canonical corpus entry is not an object");
	}
	mutate(first as Record<string, unknown>);
}

/**
 * Mutates the canonical corpus so its SECOND entry's id duplicates the FIRST
 * (the guarded lint-clean shape for the duplicate-id arms).
 */
function duplicateFirstEntryId(root: Record<string, unknown>): void {
	const entries = root.entries;
	if (!Array.isArray(entries) || entries.length < 2) {
		throw new Error("the canonical corpus needs two entries to duplicate an id");
	}
	const first = entries[0];
	const second = entries[1];
	if (
		typeof first !== "object" ||
		first === null ||
		typeof second !== "object" ||
		second === null
	) {
		throw new Error("the canonical corpus entries are not objects");
	}
	(second as Record<string, unknown>).id = (first as Record<string, unknown>).id;
}

// ---------------------------------------------------------------------------
// The write-observing doubles (the D45 zero-write proof shape): every arm
// validates through `observedValidate()` and asserts the counters stay ZERO.
// ---------------------------------------------------------------------------

type ObservationCounters = {
	metaSet: number;
	metaGet: number;
	fileWrite: number;
	fileDelete: number;
	fileRename: number;
	queueEnqueue: number;
};

function makeObservation(): { counters: ObservationCounters; observation: RestoreObservation } {
	const counters: ObservationCounters = {
		metaSet: 0,
		metaGet: 0,
		fileWrite: 0,
		fileDelete: 0,
		fileRename: 0,
		queueEnqueue: 0,
	};
	const observation: RestoreObservation = {
		meta: {
			set: async () => {
				counters.metaSet += 1;
			},
			get: async () => {
				counters.metaGet += 1;
				return null;
			},
		},
		file: {
			write: async () => {
				counters.fileWrite += 1;
			},
			read: async () => "",
			delete: async () => {
				counters.fileDelete += 1;
			},
			exists: async () => false,
			rename: async () => {
				counters.fileRename += 1;
			},
		},
		queue: {
			enqueue: async () => {
				counters.queueEnqueue += 1;
			},
		},
	};
	return { counters, observation };
}

function assertZeroWrites(counters: ObservationCounters, arm: string): void {
	for (const [name, value] of Object.entries(counters)) {
		assert.equal(value, 0, `${arm}: zero writes (counter ${name} must stay 0)`);
	}
}

/** Every validation in this suite rides the write-observing doubles. */
async function observedValidate(
	text: string,
): Promise<{ counters: ObservationCounters; decision: RestoreValidationDecision }> {
	const { validateSnapshotFile } = await plannedDecisions();
	const { counters, observation } = makeObservation();
	const decision = validateSnapshotFile(text, observation);
	assertZeroWrites(counters, "validation");
	return { counters, decision };
}

describe("restore decisions: validate-before-touch (7.5-UNIT-001)", () => {
	test("7.5-UNIT-001 D45-1 [P0] the valid arm → the validated record + the {m}/{n}/{date} gate composition ({m} = the current committed count INPUT — the only store consult, a FIFO queued READ taken AFTER validation, never inside it; {n} = the file count; {date} = exportedAt) — RED: the planned decisions module is absent", async () => {
		const { decideRestoreGate, RESTORE_VERSION_REASON_KEY } = await plannedDecisions();
		const { counters, decision } = await observedValidate(canonicalCorpusText());
		// PLANNED CONTRACT (binds at DEV): the valid arm carries the whole stored
		// truth verbatim + the record-owned meta selected through the consumed
		// reader semantics.
		assert.deepEqual(decision, {
			ok: true,
			snapshot: {
				exportedAt: EXPORTED_AT,
				entryCount: 2,
				entries: [
					canonicalEntry({ id: "entry-1" }),
					canonicalEntry({
						id: "entry-2",
						type: "rum",
						verdict: "Fine",
						logged_at: "2026-09-02T11:00:00.000Z",
						activity_at: "2026-09-02T11:00:00.000Z",
					}),
				],
				recordMeta: { [RECORD_OWNED_FLAG_KEY]: "1" },
			},
		});
		if (!decision.ok) throw new Error("D45-1: the valid arm must validate");
		// The count-delta gate composition: {m} is an INPUT (the committed count),
		// {n} the file count, {date} the snapshot's exportedAt.
		assert.deepEqual(decideRestoreGate(decision.snapshot, 5), {
			currentCount: 5,
			fileCount: 2,
			backupDate: EXPORTED_AT,
		});
		// Zero writes in the VALID arm too (validation is store-free; the {m} read
		// is the caller's queued READ, never a module consult).
		assertZeroWrites(counters, "D45-1");
		// The version reasonKey constant is the version arm's typed discriminator.
		assert.equal(RESTORE_VERSION_REASON_KEY, "settingsRestoreFailureVersionReason");
	});

	test("7.5-UNIT-001 D45-2 [P0] parse failure → the invalid decision with ZERO writes (the store is byte-identical after every invalid arm; E7-R01's catastrophic class starts at zero) — RED: the planned decisions module is absent", async () => {
		const { counters, decision } = await observedValidate("this is not json at all");
		assert.deepEqual(decision, {
			ok: false,
			reasonKey: "settingsRestoreFailureReason",
		});
		assertZeroWrites(counters, "D45-2");
	});

	test("7.5-UNIT-001 D45-3 [P0] version ∉ the supported set {1} → the invalid decision carrying the VERSION reasonKey (the founder-ruled plain reason bytes are pinned at the strings level, CPIN-7.5a — the module carries only the cell reference, never copy) — RED: the planned decisions module is absent", async () => {
		const { RESTORE_VERSION_REASON_KEY, RESTORE_GENERIC_REASON_KEY } = await plannedDecisions();
		const { counters, decision } = await observedValidate(
			mutateCorpus((root) => {
				root.version = 2;
			}),
		);
		assert.equal(decision.ok, false);
		if (!decision.ok) {
			assert.equal(
				decision.reasonKey,
				RESTORE_VERSION_REASON_KEY,
				"the version arm owns its distinct founder-ruled reason cell",
			);
			assert.notEqual(decision.reasonKey, RESTORE_GENERIC_REASON_KEY);
		}
		assertZeroWrites(counters, "D45-3");
	});

	test("7.5-UNIT-001 D45-4 [P0] negative entry count → the invalid decision with ZERO writes — RED: the planned decisions module is absent", async () => {
		const { counters, decision } = await observedValidate(
			mutateCorpus((root) => {
				root.entryCount = -1;
			}),
		);
		assert.deepEqual(decision, { ok: false, reasonKey: "settingsRestoreFailureReason" });
		assertZeroWrites(counters, "D45-4");
	});

	test("7.5-UNIT-001 D45-5 [P0] entryCount ≠ the actual entries length → the invalid decision with ZERO writes (the count==actual gate) — RED: the planned decisions module is absent", async () => {
		const { counters, decision } = await observedValidate(
			mutateCorpus((root) => {
				root.entryCount = 5;
			}),
		);
		assert.deepEqual(decision, { ok: false, reasonKey: "settingsRestoreFailureReason" });
		assertZeroWrites(counters, "D45-5");
	});

	test("7.5-UNIT-001 D45-6 [P0] duplicate entry ids → the invalid decision with ZERO writes (all ids unique) — RED: the planned decisions module is absent", async () => {
		const { counters, decision } = await observedValidate(mutateCorpus(duplicateFirstEntryId));
		assert.deepEqual(decision, { ok: false, reasonKey: "settingsRestoreFailureReason" });
		assertZeroWrites(counters, "D45-6");
	});

	test("7.5-UNIT-001 D45-7 [P0] {n}=0 empty backup → VALID and reaches the gate (the count delta makes its consequence explicit; the gate composition carries fileCount 0) — RED: the planned decisions module is absent", async () => {
		const { decideRestoreGate } = await plannedDecisions();
		const { counters, decision } = await observedValidate(canonicalCorpusText([], {}));
		assert.equal(decision.ok, true, "an empty backup is VALID");
		if (decision.ok) {
			assert.equal(decision.snapshot.entryCount, 0);
			assert.deepEqual(decision.snapshot.entries, []);
			assert.deepEqual(decideRestoreGate(decision.snapshot, 3), {
				currentCount: 3,
				fileCount: 0,
				backupDate: EXPORTED_AT,
			});
		}
		assertZeroWrites(counters, "D45-7");
	});

	test("7.5-UNIT-001 D45-8 [P1] taxonomy ids preserved-as-is: retired/unknown flavor tag ids, an unknown nonblank type, and an unknown origin ride VERBATIM through validation (no normalization, no migration, no floor application — NFR-14) — RED: the planned decisions module is absent", async () => {
		const exotic = canonicalEntry({
			id: "entry-x",
			type: "moonshine-adjacent",
			origin: "prehistoric-lowlands",
			flavor_tags: ["retired-cask-tag", "never-known-tag", "vanilla"],
		});
		const { counters, decision } = await observedValidate(canonicalCorpusText([exotic]));
		assert.equal(decision.ok, true, "unknown taxonomy ids never invalidate the file");
		if (decision.ok) {
			assert.deepEqual(decision.snapshot.entries[0], exotic);
			assert.deepEqual(
				decision.snapshot.entries[0].flavor_tags,
				["retired-cask-tag", "never-known-tag", "vanilla"],
				"stored bytes identical to the file's — preservation, not migration",
			);
		}
		assertZeroWrites(counters, "D45-8");
	});

	test("7.5-UNIT-001 D45-9 [P0] malformed decision inputs fail closed (TypeError — the purity conventions): a non-string text and malformed gate inputs never crash the caller with a partial state — RED: the planned decisions module is absent", async () => {
		const { validateSnapshotFile, decideRestoreGate } = await plannedDecisions();
		const { counters, observation } = makeObservation();
		assert.throws(() => validateSnapshotFile(42 as unknown as string, observation), TypeError);
		assert.throws(() => validateSnapshotFile(null as unknown as string, observation), TypeError);
		assert.throws(
			() => decideRestoreGate({} as unknown as ValidatedSnapshot, Number.NaN),
			TypeError,
		);
		assert.throws(
			() =>
				decideRestoreGate(
					{
						exportedAt: EXPORTED_AT,
						entryCount: 0,
						entries: [],
						recordMeta: {},
					},
					"three" as unknown as number,
				),
			TypeError,
		);
		assertZeroWrites(counters, "D45-9");
	});

	test('7.5-UNIT-001 D45-10 [P1] determinism + input-immutability + the record-owned meta read via the CONSUMED readRecordOwnedSnapshotMeta semantics (exact-"1" sentinels only; a device-local key present in the file\'s meta is REJECTED fail-closed — the leak fence extends to the read direction) — RED: the planned decisions module is absent', async () => {
		// The guard fires (the planned module is asserted present) even though
		// this arm's assertions ride observedValidate's recorded decisions.
		await plannedDecisions();
		// Determinism: the same bytes in → the same decision out, forever.
		const text = canonicalCorpusText();
		const first = await observedValidate(text);
		const second = await observedValidate(text);
		assert.deepEqual(first.decision, second.decision, "deterministic: same in, same out");
		// Input immutability: a frozen corpus validates without mutation errors.
		const frozenText = Object.freeze(canonicalCorpusText());
		const frozen = await observedValidate(frozenText);
		assert.equal(frozen.decision.ok, true, "a frozen input validates identically");
		// The exact-sentinel selection: a stray value is absence, never fabricated —
		// the file still validates (a stray sentinel is not invalidity), and the
		// selected record-owned meta is EMPTY.
		const stray = await observedValidate(
			mutateCorpus((root) => {
				root.meta = { [RECORD_OWNED_FLAG_KEY]: "yes" };
			}),
		);
		assert.equal(stray.decision.ok, true, "a stray sentinel value is absence, never invalidity");
		if (stray.decision.ok) {
			assert.deepEqual(
				stray.decision.snapshot.recordMeta,
				{},
				'a stray sentinel value never travels (exact-"1" only)',
			);
		}
		// A device-local key present in the file's meta is REJECTED (the leak fence).
		const leaking = await observedValidate(
			mutateCorpus((root) => {
				root.meta = {
					[RECORD_OWNED_FLAG_KEY]: "1",
					[DEVICE_LOCAL_SNAPSHOT_EXCLUDED_META_KEYS[0] ?? "backup_folder_reference"]: "{}",
				};
			}),
		);
		assert.deepEqual(
			leaking.decision,
			{ ok: false, reasonKey: "settingsRestoreFailureReason" },
			"a device-local key in the file meta is a malformed record-owned meta shape",
		);
	});
});

describe("restore decisions: the envelope Zod corpus (7.5-UNIT-003)", () => {
	test("7.5-UNIT-003 V45-1 [P0] the supported-v1 corpus validates (canonical shapes produced by serializeSnapshot — the SAME envelope 7.1 serializes is what 7.5 validates; contract 2) — RED: the planned decisions module is absent", async () => {
		const shapes = [
			canonicalCorpusText(),
			canonicalCorpusText([canonicalEntry({ id: "solo" })]),
			canonicalCorpusText([], {}),
			canonicalCorpusText([canonicalEntry({ id: "bare", notes: null, price_paid: null })], {}),
		];
		let validated = 0;
		for (const text of shapes) {
			const { decision } = await observedValidate(text);
			assert.equal(decision.ok, true, "every canonical v1 shape validates");
			validated += 1;
		}
		assert.equal(validated, shapes.length, "non-vacuity: the corpus validated every shape");
	});

	test("7.5-UNIT-003 V45-2 [P0] unsupported versions (v2/newer AND a non-integer version) reject with the frozen version reasonKey — RED: the planned decisions module is absent", async () => {
		for (const version of [2, 3, 1.5, "1"]) {
			const { decision } = await observedValidate(
				mutateCorpus((root) => {
					root.version = version;
				}),
			);
			assert.deepEqual(
				decision,
				{ ok: false, reasonKey: "settingsRestoreFailureVersionReason" },
				`version ${JSON.stringify(version)} is outside the supported set {1}`,
			);
		}
		// 7.5 remediation wave 1 (the version-precedence remediation — the
		// ABSOLUTE reading): the version gate is hoisted ABOVE the fixed-key-
		// order fence, so a forked serializer that drifted the key order AND
		// carries a non-1 version still lands the founder-ruled version reason
		// (never the generic arm).
		const driftedVersionTwo = (() => {
			const root = JSON.parse(canonicalCorpusText()) as Record<string, unknown>;
			root.version = 2;
			const ordered: Record<string, unknown> = {};
			for (const key of Object.keys(root).sort()) ordered[key] = root[key];
			return JSON.stringify(ordered);
		})();
		const { decision: driftedVersionDecision } = await observedValidate(driftedVersionTwo);
		assert.deepEqual(
			driftedVersionDecision,
			{ ok: false, reasonKey: "settingsRestoreFailureVersionReason" },
			"ANY present-but-not-1 version lands the version reason — even with a drifted key order",
		);
	});

	test("7.5-UNIT-003 V45-3 [P0] malformed shapes fail closed to the invalid decision (non-object root · missing keys · non-array entries · non-string id/type/verdict · verdict outside the locked vocabulary · malformed flavor_tags · malformed record-owned meta incl. a device-local key · unparseable exportedAt) — RED: the planned decisions module is absent", async () => {
		const malformed: Array<[string, string]> = [
			["non-object root", "[1,2,3]"],
			["non-object root (string)", '"a string"'],
			["missing format", mutateCorpus((root) => void delete root.format)],
			["missing version", mutateCorpus((root) => void delete root.version)],
			["missing exportedAt", mutateCorpus((root) => void delete root.exportedAt)],
			["missing entryCount", mutateCorpus((root) => void delete root.entryCount)],
			["missing entries", mutateCorpus((root) => void delete root.entries)],
			["missing meta", mutateCorpus((root) => void delete root.meta)],
			[
				"non-array entries",
				mutateCorpus((root) => {
					root.entries = { id: "x" };
				}),
			],
			[
				"non-string id",
				mutateCorpus((root) => {
					mutateFirstEntry(root, (entry) => {
						entry.id = 7;
					});
				}),
			],
			[
				"non-string type",
				mutateCorpus((root) => {
					mutateFirstEntry(root, (entry) => {
						entry.type = null;
					});
				}),
			],
			[
				"non-string verdict",
				mutateCorpus((root) => {
					mutateFirstEntry(root, (entry) => {
						entry.verdict = true;
					});
				}),
			],
			[
				// 7.5 remediation wave 1 (the migration-data verdict-null class):
				// the stored column is NOT NULL, so a null verdict is NEVER a
				// valid stored shape — the validator rejects it (the generic arm,
				// zero writes) instead of gate-authorizing a file whose replace
				// INSERT would fail wholesale.
				"null verdict (the stored column is NOT NULL)",
				mutateCorpus((root) => {
					mutateFirstEntry(root, (entry) => {
						entry.verdict = null;
					});
				}),
			],
			[
				"verdict outside the locked vocabulary",
				mutateCorpus((root) => {
					mutateFirstEntry(root, (entry) => {
						entry.verdict = "Best";
					});
				}),
			],
			[
				"malformed flavor_tags element",
				mutateCorpus((root) => {
					mutateFirstEntry(root, (entry) => {
						entry.flavor_tags = [42];
					});
				}),
			],
			[
				"device-local key present in meta",
				mutateCorpus((root) => {
					root.meta = {
						...(root.meta as Record<string, string>),
						backup_last_timestamp: "2026-09-20T12:00:00.000Z",
					};
				}),
			],
			[
				"unparseable exportedAt",
				mutateCorpus((root) => {
					root.exportedAt = "not-a-date";
				}),
			],
		];
		let rejected = 0;
		for (const [name, text] of malformed) {
			const { decision } = await observedValidate(text);
			assert.deepEqual(
				decision,
				{ ok: false, reasonKey: "settingsRestoreFailureReason" },
				`the malformed shape "${name}" lands the invalid decision (never a crash, never a partial state)`,
			);
			rejected += 1;
		}
		assert.equal(rejected, malformed.length, "non-vacuity: every malformed shape was exercised");
	});

	test("7.5-UNIT-003 V45-4 [P0] count-mismatch shapes rejected (entryCount above and below the actual length) — RED: the planned decisions module is absent", async () => {
		for (const entryCount of [0, 1, 3, 99]) {
			const { decision } = await observedValidate(
				mutateCorpus((root) => {
					root.entryCount = entryCount;
				}),
			);
			assert.equal(decision.ok, false, `entryCount ${entryCount} ≠ 2 must reject`);
		}
	});

	test("7.5-UNIT-003 V45-5 [P0] duplicate-id shapes rejected (adjacent and non-adjacent duplicates) — RED: the planned decisions module is absent", async () => {
		const { decision: adjacent } = await observedValidate(mutateCorpus(duplicateFirstEntryId));
		assert.equal(adjacent.ok, false);
		const tripleText = canonicalCorpusText([
			canonicalEntry({ id: "dup" }),
			canonicalEntry({ id: "dup", type: "rum" }),
			canonicalEntry({ id: "dup", type: "gin" }),
		]);
		const { decision: triple } = await observedValidate(tripleText);
		assert.equal(triple.ok, false, "a three-way duplicate id rejects");
	});

	test("7.5-UNIT-003 V45-6 [P0] {n}=0 valid (an empty backup is restorable — the count delta makes its consequence explicit at the gate) — RED: the planned decisions module is absent", async () => {
		const { decision } = await observedValidate(canonicalCorpusText([], {}));
		assert.equal(decision.ok, true, "{n}=0 is VALID");
	});

	test("7.5-UNIT-003 V45-7 [P1] taxonomy-id shapes preserved-as-is (old/unknown/retired ids byte-identical through validation — never normalized, never migrated) — RED: the planned decisions module is absent", async () => {
		const corpusEntries = [
			canonicalEntry({
				id: "old-1",
				type: "unknown-nonblank-type",
				origin: "retired-origin-id",
				flavor_tags: ["old-family-tag", "unknown-tag"],
			}),
		];
		const { decision } = await observedValidate(canonicalCorpusText(corpusEntries, {}));
		assert.equal(decision.ok, true);
		if (decision.ok) {
			assert.deepEqual(
				decision.snapshot.entries,
				corpusEntries,
				"the validated entries are byte-identical to the file's stored shapes",
			);
		}
	});

	test("7.5-UNIT-003 V45-8 [P0] round-trip parity (contract 2): EVERY corpus serializeSnapshot produces validates through the restore decisions, and a drifted-key-order re-serialization of the SAME data FAILS (the fixed-key-order envelope is the validated shape) — RED: the planned decisions module is absent", async () => {
		const corpora = [
			canonicalCorpusText(),
			canonicalCorpusText([canonicalEntry({ id: "rt-1" })], {}),
			canonicalCorpusText(
				[
					canonicalEntry({ id: "rt-2", flavor_tags: [] }),
					// 7.5 remediation wave 1 (rt-3 re-pin): the verdict is NEVER null
					// — the stored column is NOT NULL, so the round-trip corpus
					// carries a locked-vocabulary verdict (the migration-data
					// verdict-null class now rejects at validation; the corpus
					// models what the app's own serializer can produce).
					canonicalEntry({ id: "rt-3", verdict: "Fine", notes: null }),
				],
				{ [RECORD_OWNED_FLAG_KEY]: "1" },
			),
			// 7.5 remediation wave 2 (the caps-rejects-app-produced-backups
			// class): the round-trip parity extends to an APP-PRODUCED-EXTREME
			// corpus — the producer-uncapped free-text fields at extremes far
			// beyond the wave-1 caps. The app's own serializer bytes must
			// validate (the app's own backups always restore).
			canonicalCorpusText(
				[
					canonicalEntry({
						id: "rt-extreme",
						name_override: "N".repeat(150_000),
						notes: "n".repeat(150_000),
						price_paid: "p".repeat(5_000),
					}),
				],
				{},
			),
		];
		for (const text of corpora) {
			const { decision } = await observedValidate(text);
			assert.equal(decision.ok, true, "the serializer's own bytes validate");
		}
		// Drifted key order: the same data re-serialized with alphabetized envelope
		// keys is NOT the locked envelope shape — the validation rejects it.
		const drifted = (() => {
			const root = JSON.parse(canonicalCorpusText()) as Record<string, unknown>;
			const ordered: Record<string, unknown> = {};
			for (const key of Object.keys(root).sort()) ordered[key] = root[key];
			return JSON.stringify(ordered);
		})();
		const { decision: driftedDecision } = await observedValidate(drifted);
		assert.equal(
			driftedDecision.ok,
			false,
			"a drifted key order is a contract-2 violation (a forked shape never validates)",
		);
	});

	test("7.5-UNIT-003 V45-9 [P0] (7.5 remediation wave 1, sec-2; wave 2 producer-bound re-derivation) the validator is RESOURCE-BOUNDED: an over-cap file text is the invalid decision BEFORE any parse, an over-cap exportedAt (parseable, 81 chars > the 64 cap) never validates, the entries cardinality cap rejects an over-cap array, and every KEPT per-field cap is producer-bound (identity over the capture's enforced 80-char caps) — every cap exceeded lands the generic invalid arm with ZERO writes, while the producer-UNCAPPED free-text fields (name_override/notes/price_paid) accept app-produced extremes (the app's own backups always restore)", async () => {
		const { RESTORE_MAX_ENTRIES, RESTORE_MAX_FILE_TEXT_LENGTH, RESTORE_MAX_TIMESTAMP_LENGTH } =
			await plannedDecisions();
		// 1. The file-text cap: a text over RESTORE_MAX_FILE_TEXT_LENGTH is the
		// invalid decision BEFORE any parse (the validator's FIRST check — an
		// over-cap file never reaches JSON.parse, and the fail-closed invalid
		// decision never throws past the catch).
		const oversizedText = "x".repeat(RESTORE_MAX_FILE_TEXT_LENGTH + 1);
		assert.equal(oversizedText.length, RESTORE_MAX_FILE_TEXT_LENGTH + 1);
		const parses = mock.method(JSON, "parse");
		try {
			const oversized = await observedValidate(oversizedText);
			assert.deepEqual(
				oversized.decision,
				{ ok: false, reasonKey: "settingsRestoreFailureReason" },
				"an over-cap file text is the invalid decision before any parse",
			);
			assert.equal(parses.mock.callCount(), 0, "over-cap text never reaches JSON.parse");
			// R2 dense-graph admission now rejects large non-envelopes before parse.
			// Re-pin the old invalid-array fixture explicitly; preserve a separate
			// producer-valid exact-byte boundary so preparse refusal cannot hide
			// rejection of a legitimate backup or bypass the next validator stage.
			const boundaryEntry = canonicalEntry({ notes: "" });
			const emptyBoundaryText = canonicalCorpusText([boundaryEntry]);
			boundaryEntry.notes = "x".repeat(
				RESTORE_MAX_FILE_TEXT_LENGTH - Buffer.byteLength(emptyBoundaryText, "utf8"),
			);
			const validAtCapText = canonicalCorpusText([boundaryEntry]);
			assert.equal(Buffer.byteLength(validAtCapText, "utf8"), RESTORE_MAX_FILE_TEXT_LENGTH);
			parses.mock.resetCalls();
			const validAtCap = await observedValidate(validAtCapText);
			assert.equal(validAtCap.decision.ok, true, "a producer-valid at-cap backup is admitted");
			assert.equal(parses.mock.callCount(), 1, "valid at-cap text reaches JSON.parse once");
			assert.deepEqual(parses.mock.calls[0]?.arguments, [validAtCapText]);
			if (!validAtCap.decision.ok) assert.fail("the exact-byte producer control must validate");
			assert.deepEqual(validAtCap.decision.snapshot, {
				exportedAt: EXPORTED_AT,
				entryCount: 1,
				entries: [boundaryEntry],
				recordMeta: { [RECORD_OWNED_FLAG_KEY]: "1" },
			});
			const invalidAtCapText = JSON.stringify(["x".repeat(RESTORE_MAX_FILE_TEXT_LENGTH - 4)]);
			assert.equal(Buffer.byteLength(invalidAtCapText, "utf8"), RESTORE_MAX_FILE_TEXT_LENGTH);
			parses.mock.resetCalls();
			const invalidAtCap = await observedValidate(invalidAtCapText);
			assert.deepEqual(
				invalidAtCap.decision,
				{ ok: false, reasonKey: "settingsRestoreFailureReason" },
				"an at-cap non-envelope stays the generic invalid arm",
			);
			assert.equal(parses.mock.callCount(), 0, "invalid at-cap text is refused before JSON.parse");
		} finally {
			parses.mock.restore();
		}
		// 2. The exportedAt length cap: an 81-char PARSEABLE exportedAt exceeds
		// the 64-char timestamp cap — the LENGTH cap rejects it (the parseable
		// refine alone would pass), and the gate is never reached.
		const longExportedAt = `2026-09-20T12:00:00.${"0".repeat(60)}Z`;
		assert.ok(longExportedAt.length > RESTORE_MAX_TIMESTAMP_LENGTH);
		assert.ok(!Number.isNaN(Date.parse(longExportedAt)), "the fixture stays parseable");
		const oversizedDate = await observedValidate(
			mutateCorpus((root) => {
				root.exportedAt = longExportedAt;
			}),
		);
		assert.equal(
			oversizedDate.decision.ok,
			false,
			"an oversized (parseable) exportedAt never reaches the gate",
		);
		// 3. The entries cardinality cap: 100_001 minimal VALID-shaped entries
		// exceed RESTORE_MAX_ENTRIES — the array-length cap rejects the file
		// (fail-closed, zero writes) before any gate composition.
		const minimalEntry = canonicalEntry({
			id: "e",
			distillery: null,
			expression: null,
			origin: null,
			flavor_tags: [],
			slider_sweet_dry: null,
			slider_smooth_punchy: null,
			notes: null,
			price_paid: null,
		});
		// Unique, otherwise-valid rows isolate the cardinality bound from
		// duplicate-ID rejection. The exact boundary is the positive control.
		const boundedEntries = Array.from({ length: RESTORE_MAX_ENTRIES + 1 }, (_, index) => ({
			...minimalEntry,
			id: index.toString(36),
		}));
		const atEntryCapText = canonicalCorpusText(boundedEntries.slice(0, RESTORE_MAX_ENTRIES));
		const overCapText = canonicalCorpusText(boundedEntries);
		assert.ok(
			overCapText.length <= RESTORE_MAX_FILE_TEXT_LENGTH,
			"cardinality fixture stays below the separate text cap",
		);
		const atEntryCap = await observedValidate(atEntryCapText);
		assert.equal(
			atEntryCap.decision.ok,
			true,
			"otherwise-valid unique rows exactly at the cardinality cap validate",
		);
		if (!atEntryCap.decision.ok) assert.fail("cardinality boundary control must validate");
		assert.equal(atEntryCap.decision.snapshot.entryCount, RESTORE_MAX_ENTRIES);
		assert.equal(atEntryCap.decision.snapshot.entries.length, RESTORE_MAX_ENTRIES);
		assert.equal(atEntryCap.decision.snapshot.entries[0]?.id, "0");
		assert.equal(
			atEntryCap.decision.snapshot.entries.at(-1)?.id,
			(RESTORE_MAX_ENTRIES - 1).toString(36),
		);
		const overCap = await observedValidate(overCapText);
		assert.deepEqual(
			overCap.decision,
			{ ok: false, reasonKey: "settingsRestoreFailureReason" },
			"otherwise-valid unique rows above the cardinality cap reject without writes",
		);
		// 4. The KEPT per-field caps are producer-bound (sampled): an over-cap
		// distillery (257 > the 256 cap held ~3× above the capture's ENFORCED
		// 80-char input caps) still lands the invalid arm.
		const longDistillery = await observedValidate(
			mutateCorpus((root) => {
				mutateFirstEntry(root, (entry) => {
					entry.distillery = "d".repeat(257);
				});
			}),
		);
		assert.equal(longDistillery.decision.ok, false, "an over-cap distillery is the invalid arm");
		// 5. (7.5 remediation wave 2, the caps-rejects-app-produced-backups
		// class) The producer-UNCAPPED free-text fields carry NO cap: the
		// app's own edit/capture inputs store name_override/notes/price_paid
		// verbatim (no maxLength, no schema CHECK), so an APP-PRODUCED-EXTREME
		// value must VALIDATE — the wave-1 caps here (notes 100 000, price
		// 256, name 256) could reject a backup the app itself produced
		// (denial-of-recovery). Each formerly-capped field rides the extreme
		// leg through the REAL validator and must round-trip byte-identical.
		const extremeNote = "n".repeat(150_001);
		const extremeName = "N".repeat(150_001);
		const extremePrice = "p".repeat(5_001);
		const extremeNoteArm = await observedValidate(
			mutateCorpus((root) => {
				mutateFirstEntry(root, (entry) => {
					entry.notes = extremeNote;
				});
			}),
		);
		assert.equal(
			extremeNoteArm.decision.ok,
			true,
			"a 150k-char app-produced note validates (the notes cap is gone — the app's own backups always restore)",
		);
		if (extremeNoteArm.decision.ok) {
			assert.equal(
				extremeNoteArm.decision.snapshot.entries[0]?.notes,
				extremeNote,
				"the extreme note round-trips byte-identical (the stored truth is preserved verbatim)",
			);
		}
		const extremeNameArm = await observedValidate(
			mutateCorpus((root) => {
				mutateFirstEntry(root, (entry) => {
					entry.name_override = extremeName;
				});
			}),
		);
		assert.equal(
			extremeNameArm.decision.ok,
			true,
			"a 150k-char app-produced name_override validates (the identity cap no longer binds the producer-uncapped name)",
		);
		if (extremeNameArm.decision.ok) {
			assert.equal(
				extremeNameArm.decision.snapshot.entries[0]?.name_override,
				extremeName,
				"the extreme name_override round-trips byte-identical",
			);
		}
		const extremePriceArm = await observedValidate(
			mutateCorpus((root) => {
				mutateFirstEntry(root, (entry) => {
					entry.price_paid = extremePrice;
				});
			}),
		);
		assert.equal(
			extremePriceArm.decision.ok,
			true,
			"a 5k-char app-produced price_paid validates (the price cap is gone)",
		);
		if (extremePriceArm.decision.ok) {
			assert.equal(
				extremePriceArm.decision.snapshot.entries[0]?.price_paid,
				extremePrice,
				"the extreme price_paid round-trips byte-identical",
			);
		}
		// (The zero-write proof rides observedValidate's assertZeroWrites gate —
		// every arm above, valid or invalid, performed ZERO writes.)
	});

	test("7.5-UNIT-003 V45-10 [P0] (7.5 remediation wave 1, the caps-rejects-app-produced-backups class — flavor_tags) the flavor_tags producer bound is NON-DENIABLE: an app-produced entry carrying ALL 70 bundled v3 lexicon ids validates, 500 distinct user-typed custom ids validate (the retired 64-tag array cap sat BELOW a producible stored value — denial-of-recovery), while the KEPT per-ID length cap and the string-element shape still land the generic invalid arm with ZERO writes", async () => {
		const { RESTORE_MAX_FLAVOR_TAG_LENGTH } = await plannedDecisions();
		const bundledIds = flavorLexicon.tags.map((tag: { id: string }) => tag.id);
		assert.equal(
			bundledIds.length,
			70,
			"non-vacuity: the bundled v3 lexicon carries 70 active tags (the capture picker offers all of them)",
		);
		assert.equal(
			new Set(bundledIds).size,
			bundledIds.length,
			"non-vacuity: the bundled ids are distinct",
		);
		// 1. ALL 70 bundled ids on ONE entry validate (the app itself can
		// produce this row: the picker offers every active tag).
		const bundledArm = await observedValidate(
			mutateCorpus((root) => {
				mutateFirstEntry(root, (entry) => {
					entry.flavor_tags = bundledIds;
				});
			}),
		);
		assert.equal(
			bundledArm.decision.ok,
			true,
			"an app-produced entry carrying all 70 bundled ids validates (no array-count cap)",
		);
		if (!bundledArm.decision.ok) assert.fail("the all-70-bundled-ids arm must validate");
		assert.deepEqual(
			bundledArm.decision.snapshot.entries[0]?.flavor_tags,
			bundledIds,
			"the 70 bundled ids round-trip verbatim (stored order preserved)",
		);
		// 2. Custom ids are producer-UNCAPPED free text (each ≤ the 40-char
		// custom-id cap): 500 distinct customs validate.
		const customIds = Array.from({ length: 500 }, (_, index) => `custom flavor ${index}`);
		assert.equal(new Set(customIds).size, 500, "the custom fixture ids are distinct");
		assert.ok(
			customIds.every((id) => id.length <= 40),
			"every custom fixture id stays within the 40-char producer cap",
		);
		const customArm = await observedValidate(
			mutateCorpus((root) => {
				mutateFirstEntry(root, (entry) => {
					entry.flavor_tags = customIds;
				});
			}),
		);
		assert.equal(
			customArm.decision.ok,
			true,
			"500 distinct app-produced custom ids validate (no array-count cap)",
		);
		if (!customArm.decision.ok) assert.fail("the 500-custom-ids arm must validate");
		assert.deepEqual(
			customArm.decision.snapshot.entries[0]?.flavor_tags,
			customIds,
			"all 500 custom ids round-trip verbatim",
		);
		// 3. The KEPT per-ID length cap still binds: the exact boundary
		// validates, one character beyond lands the generic invalid arm.
		const atTagLengthCap = "t".repeat(RESTORE_MAX_FLAVOR_TAG_LENGTH);
		const atCapArm = await observedValidate(
			mutateCorpus((root) => {
				mutateFirstEntry(root, (entry) => {
					entry.flavor_tags = [atTagLengthCap];
				});
			}),
		);
		assert.equal(
			atCapArm.decision.ok,
			true,
			"an id exactly at the per-ID length cap validates (boundary control)",
		);
		const overLongTagArm = await observedValidate(
			mutateCorpus((root) => {
				mutateFirstEntry(root, (entry) => {
					entry.flavor_tags = ["t".repeat(RESTORE_MAX_FLAVOR_TAG_LENGTH + 1)];
				});
			}),
		);
		assert.deepEqual(
			overLongTagArm.decision,
			{ ok: false, reasonKey: "settingsRestoreFailureReason" },
			"a tag id longer than the per-ID cap lands the generic invalid arm without writes",
		);
		// 4. A non-string tag element still rejects (the string-element
		// shape, unchanged by the count-cap removal).
		const nonStringTagArm = await observedValidate(
			mutateCorpus((root) => {
				mutateFirstEntry(root, (entry) => {
					entry.flavor_tags = [...bundledIds.slice(0, 2), 42];
				});
			}),
		);
		assert.deepEqual(
			nonStringTagArm.decision,
			{ ok: false, reasonKey: "settingsRestoreFailureReason" },
			"a non-string tag element lands the generic invalid arm without writes",
		);
	});
});

// Purity census over the PLANNED module's absence is the guard's job; once DEV
// lands the module, the D45-10/V45 arms ride it directly. The strings-table
// byte pins (the 13 additive cells + the consumed seeded cells) live in the
// static census (structure.test.ts ST45-1/ST45-2, the CPIN-7.5a/b class) — the
// decisions module stays copy-free and carries only reasonKey CELL REFERENCES.
