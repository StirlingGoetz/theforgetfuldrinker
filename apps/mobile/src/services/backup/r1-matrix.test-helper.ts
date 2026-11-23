// Acceptance driver, not a replacement implementation: every operation goes
// through the current production adapter, ownership guard, queue and pipeline.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { jest } from "@jest/globals";
import {
	acceptedObservation,
	actualAck,
	assertArmedRemoval,
	assertRetainedPair,
	saveAcceptedEvidence,
} from "./r1-accepted-amendment.test-helper.ts";
import {
	assertBound16Cut,
	captureBound16Sdk,
	takeBound16Custody,
} from "./r1-accepted16.test-helper.ts";
import { auditBound16, proveBound16Commit } from "./r1-accepted16-audit.test-helper.ts";
import { ACCEPTED16 } from "./r1-accepted16-bindings.test-helper.ts";
import {
	R1_F,
	R1_P,
	R1_PROOF,
	R1_REFERENCE,
	R1_T,
	R1_TIMES,
	r1Bytes,
	r1Entries,
} from "./r1-atdd-fixtures.ts";
import {
	CASE22_ACCEPTANCE,
	CASE22_ID,
	proveCase22Successor,
	takeCase22Custody,
} from "./r1-case22-custody.test-helper.ts";
import { makeR1MatrixSaf } from "./r1-matrix-native.test-helper.ts";
import {
	loadR1Production,
	type R1Document,
	type R1FaultVariant,
	type R1NativeEvent,
	r1FiniteProviderModule,
} from "./r1-saf-native.test-helper.ts";
import { assertR1CutTimestamp } from "./r1-timestamp-oracle.test-helper.ts";
import { parseReplacementJournal } from "./replacement-journal.ts";
import type { ReplacementJournal, ReplacementRole } from "./replacement-types.ts";
import { validateSnapshotFile } from "./restore-decisions.ts";

export type R1MatrixCase = {
	id: string;
	bi: string;
	site?: string;
	variant: string;
	fixture: string;
	recovery?: string;
	ac: string[];
};
type Generation = keyof typeof R1_TIMES;
type Trace = { event: R1NativeEvent; documents: R1Document[]; journal: string[] };

export type R1GenerationExpectation = Readonly<{
	retained: readonly string[];
	selected: string | null;
}>;
const expectation = (
	retained: Iterable<string>,
	selected: string | null,
): R1GenerationExpectation =>
	Object.freeze({ retained: Object.freeze([...new Set(retained)]), selected });

export function assertRecoveryGeneration(
	id: string,
	documents: R1Document[],
	expected: R1GenerationExpectation,
) {
	for (const bytes of expected.retained)
		assert.ok(
			documents.some(
				(doc) =>
					doc.kind === "file" &&
					doc.bytes === bytes &&
					validateSnapshotFile(doc.bytes).ok &&
					(!doc.rawBytes || Buffer.from(doc.rawBytes).equals(Buffer.from(bytes, "utf8"))),
			),
			`${id}: post-reopen exact complete recoverable generation must survive`,
		);
	if (expected.selected !== null)
		assert.ok(
			documents.some(
				(doc) =>
					doc.name === R1_F &&
					doc.kind === "file" &&
					doc.bytes === expected.selected &&
					validateSnapshotFile(doc.bytes).ok &&
					(!doc.rawBytes ||
						Buffer.from(doc.rawBytes).equals(Buffer.from(expected.selected!, "utf8"))),
			),
			`${id}: fresh recovery must select the expected exact complete final generation`,
		);
}

function nativeSite(
	site: string,
	first: boolean,
): { op: R1NativeEvent["op"]; name: string } | null {
	if (journalPhase(site) !== null) return null;
	if (site === "recovery-pass" || site === "repair-source-read")
		return { op: "read", name: first ? R1_T : R1_P };
	if (site === "reconcile-T" || site === "repair-cleanup") return { op: "delete", name: R1_T };
	if (
		/receipt|upsert|checkpoint|compaction|handoff|journal|ledger|setup-|change-|auto-time/.test(
			site,
		)
	)
		return null;
	if (/list|absence|resolve-final/.test(site)) return { op: "list", name: "*" };
	const name = /(?:^|-)(P)(?:$|-)/.test(site) ? R1_P : /(?:^|-)(T)(?:$|-)/.test(site) ? R1_T : R1_F;
	if (/create/.test(site)) return { op: "create", name };
	if (/delete|cleanup/.test(site)) return { op: "delete", name };
	if (/write/.test(site)) return { op: "write", name };
	if (/read|validate|verify|reprove/.test(site)) return { op: "read", name };
	return null;
}

function journalPhase(site: string): string | null {
	if (
		[
			"repair-source-read",
			"repair-create-F",
			"repair-write-F",
			"repair-readback",
			"repair-cleanup",
		].includes(site)
	)
		return null;
	if (site === "create-to-receipt-cut") return "promoting";
	if (/completed|compaction/.test(site)) return "completed";
	if (/handoff|prepared/.test(site)) return "prepared";
	if (/protected/.test(site)) return "protected";
	if (/protecting|P-receipt|removed-receipt/.test(site)) return "protecting";
	if (/T-receipt/.test(site)) return "staging";
	if (/staged/.test(site)) return "staged";
	if (/promoting|F-receipt/.test(site)) return "promoting";
	if (/established/.test(site)) return "established";
	if (/repair/.test(site)) return "repairing";
	return null;
}

function phaseOf(raw: string | null | undefined): string | null {
	try {
		return JSON.parse(raw ?? "null")?.phase ?? null;
	} catch {
		return null;
	}
}

export function createR1MatrixScenario(row: R1MatrixCase) {
	// B15 quantifies every preservation primitive. P exists only with prior A;
	// keep the frozen row ID and report its effective fixture instead of skipping it.
	const remappedFirstP =
		row.bi === "BI-B15" && /^(create|write)-P$/.test(row.site ?? "") && /first/.test(row.fixture);
	const first = !remappedFirstP && (/first/.test(row.fixture) || row.bi === "BI-B06");
	const saf = makeR1MatrixSaf(first ? [] : [{ name: R1_F, bytes: r1Bytes("A") }]);
	const meta = new Map<string, string>();
	const trace: Trace[] = [];
	const case22 = row.id === CASE22_ID;
	const accepted16 = ACCEPTED16.find((binding) => binding.id === row.id);
	let custody: ReturnType<typeof takeCase22Custody> | null = null;
	const case22Proof: unknown[] = [];
	let pendingCase22Calls = 0;
	const acceptedId = new Set([
		"R1-B10/create-to-receipt-cut/reject-before/prior-A/ordinary",
		"R1-B10/create-to-receipt-cut/reject-before/prior-A/recovery-fails-then-next-event",
		"R1-B10/create-to-receipt-cut/cut-before/prior-A/ordinary",
		"R1-B10/create-to-receipt-cut/cut-before/prior-A/recovery-fails-then-next-event",
		"R1-B10/create-to-receipt-cut/reject-before/first-setup/ordinary",
		"R1-B10/create-to-receipt-cut/reject-before/first-setup/recovery-fails-then-next-event",
		"R1-B10/create-to-receipt-cut/cut-before/first-setup/ordinary",
		"R1-B10/create-to-receipt-cut/cut-before/first-setup/recovery-fails-then-next-event",
		"R1-B10/create-to-receipt-cut/effect-then-throw/prior-A/ordinary",
		"R1-B10/create-to-receipt-cut/effect-then-throw/first-setup/ordinary",
		"R1-B08/write-T/cut-before/first-setup/recovery-fails-then-next-event",
		"R1-B15/write-T/cut-before/first-setup/recovery-fails-then-next-event",
	]).has(row.id);
	const observation = acceptedObservation(() => ({
		documents: saf.snapshot(),
		metadata: [...meta],
	}));
	const sdk16 = accepted16 ? captureBound16Sdk(saf, () => observation.events.length) : null;
	async function observedCall<T>(api: string, invoke: () => Promise<T>): Promise<T> {
		if (!case22 && !accepted16) return invoke();
		pendingCase22Calls++;
		case22Proof.push({ api, phase: "CALL", ordinal: observation.events.length });
		try {
			const value = await invoke();
			case22Proof.push({ api, phase: "RETURN", value, ordinal: observation.events.length });
			return value;
		} catch (error) {
			case22Proof.push({
				api,
				phase: "THROW",
				error: String(error),
				ordinal: observation.events.length,
			});
			throw error;
		} finally {
			pendingCase22Calls--;
		}
	}

	const fixtureTrace: Trace[] = [];
	let staleTemp: { uri: string; operationId: string; phase: ReplacementJournal["phase"] } | null =
		null;
	const foreign: R1Document[] = [];
	let production = loadR1Production(saf);
	let generation: Generation = "B";
	let expectedPrior: string | null = first ? null : r1Bytes("A");
	let injectionCount = 0;
	let siteObserved = false;
	let offline = false;
	let nativeCutBase = 0;
	let active = false;
	let firstStagedKnown = false;
	let priorTimestamp: string | undefined;
	let foreignBoundary = 0;
	let substituted = false;
	let armed = false;
	const written = new Set<string>();
	const removed = new Set<string>();
	const witnesses: Array<{
		kind: "metadata" | "native";
		stage: "before" | "after";
		phase: string | null;
		uri: string | null;
		operation: string;
		traceIndex: number;
	}> = [];
	let faultState: { documents: R1Document[]; journal: string[]; stage: string } | null = null;
	let recoveryExpectation: R1GenerationExpectation | null = null;
	let boundaryExpectation: R1GenerationExpectation | null = null;
	const boundaries: Array<{
		boundary: string;
		expectation: R1GenerationExpectation;
		outcome: string;
	}> = [];
	const checkpoints: Array<{
		raw: string;
		documents: R1Document[];
		traceIndex: number;
		stage: string;
	}> = [];
	let witnessStage = "operation";
	let recoveryTraceStart = 0;
	let pendingJournalPut: string | null = null;
	const handoffProofs: Array<{ source: string; operationId: string; retiredPrior: boolean }> = [];
	const generationDescriptors = Object.freeze(
		Object.fromEntries(
			(Object.keys(R1_TIMES) as Generation[]).map((generation) => {
				const bytes = r1Bytes(generation);
				assert.ok(
					validateSnapshotFile(bytes).ok,
					"fixed fixture must be a supported complete envelope",
				);
				return [
					generation,
					Object.freeze({
						generation,
						bytes,
						byteLength: Buffer.byteLength(bytes, "utf8"),
						sha256: createHash("sha256").update(bytes).digest("hex"),
						envelope: Object.freeze({
							format: "forgetfuldrinker-backup",
							version: 1,
							exportedAt: R1_TIMES[generation],
							entryCount: 1,
						}),
					}),
				];
			}),
		) as Record<
			Generation,
			Readonly<{
				generation: Generation;
				bytes: string;
				byteLength: number;
				sha256: string;
				envelope: Readonly<{
					format: string;
					version: number;
					exportedAt: string;
					entryCount: number;
				}>;
			}>
		>,
	);
	const generationBytes = Object.freeze(
		Object.fromEntries(
			(Object.keys(R1_TIMES) as Generation[]).map((key) => [key, generationDescriptors[key].bytes]),
		) as Record<Generation, string>,
	);
	const site = row.site ?? "";
	const native = nativeSite(site, first);
	if (native?.op === "read" && row.variant === "invalid-utf8") native.op = "bytes";
	const journalRows = () =>
		[...meta.entries()].filter(([key]) => key.startsWith("backup_replacement_journal:"));
	const journalKey = `backup_replacement_journal:${createHash("sha256").update(R1_REFERENCE.uri).digest("hex")}`;
	const error = () => new Error(`R1-matrix/${row.id}`);
	const currentJournal = (): ReplacementJournal | null => {
		try {
			return JSON.parse(journalRows()[0]?.[1] ?? "null");
		} catch {
			return null;
		}
	};
	const roleFor = (name: string): ReplacementRole =>
		name === R1_P ? "P" : name === R1_T ? "T" : "F";
	const exactRole = (journal: ReplacementJournal, role: ReplacementRole) => {
		const receipt = journal.roles[role];
		const doc = receipt && saf.documents.get(receipt.uri);
		return receipt && doc?.name === receipt.name && doc.uri === receipt.uri ? receipt : null;
	};
	const receiptRole = /P-receipt/.test(site)
		? "P"
		: /T-receipt/.test(site)
			? "T"
			: /F-receipt|repair-receipt|create-to-receipt-cut/.test(site)
				? "F"
				: null;
	const metadataMatch = (key: string, value: string | null, read: boolean) => {
		if (!active || native !== null) return false;
		if (/^(setup|change|auto)-/.test(site)) {
			const suffix = site.split("-").at(-1);
			const keys: Record<string, string> = {
				ref: "backup_folder_reference",
				flag: "backup_auto_configured",
				time: "backup_last_timestamp",
			};
			return !read && key === keys[suffix ?? ""];
		}
		if (key !== journalKey) return false;
		if (site === "journal-read" || site === "reopen-ledger-read") return read;
		const phase = journalPhase(site);
		const wantsRead = /readback/.test(site);
		if (phase === null || phaseOf(value) !== phase || wantsRead !== read) return false;
		const journal = JSON.parse(value!) as ReplacementJournal;
		if (receiptRole) {
			const receipt = exactRole(journal, receiptRole);
			const expected = site.startsWith("repair-receipt")
				? (journal.roles.P ?? (journal.source === null ? journal.roles.T : journal.source))
				: receiptRole === "P"
					? journal.source
					: journal.candidate;
			return (
				receipt?.creatorOperationId === journal.operationId &&
				receipt?.sha256 === expected?.sha256 &&
				receipt?.byteLength === expected?.byteLength &&
				!written.has(receipt.uri)
			);
		}
		if (/removed-receipt/.test(site)) return journal.roles.P === null && removed.has(R1_P);
		if (/protecting/.test(site)) return journal.roles.P?.creatorOperationId !== journal.operationId;
		if (/promoting/.test(site))
			return journal.roles.F?.uri === journal.source?.uri && journal.roles.T !== null;
		if (/repair-checkpoint/.test(site))
			return (
				journal.roles.F?.creatorOperationId !== journal.operationId ||
				!written.has(journal.roles.F.uri)
			);
		return true;
	};
	const mutateMetadata = (
		key: string,
		value: string | null,
		read: boolean,
		stage: "before" | "after",
	) => {
		if (offline || saf.durableCuts.length > nativeCutBase)
			throw new Error("R1-matrix/discarded-runtime");
		if (!metadataMatch(key, value, read)) return;
		siteObserved = true;
		const journal = key.startsWith("backup_replacement_journal:")
			? (JSON.parse(value ?? "null") as ReplacementJournal | null)
			: null;
		witnesses.push({
			kind: "metadata",
			stage,
			phase: journal?.phase ?? null,
			uri: receiptRole ? (journal?.roles[receiptRole]?.uri ?? null) : null,
			operation: read ? "get" : "set",
			traceIndex: trace.length,
		});
		if (row.variant === "normal" || injectionCount !== 0) return;
		if (
			(stage === "before" && /(?:reject|cut)-before/.test(row.variant)) ||
			(stage === "after" && /effect-then-throw|cut-after/.test(row.variant))
		) {
			injectionCount++;
			faultState = {
				documents: saf.snapshot(),
				journal: journalRows().map(([, raw]) => raw),
				stage,
			};
			if (/cut-/.test(row.variant)) offline = true;
			throw error();
		}
	};
	const bookkeeping = {
		async get(key: string) {
			const value = meta.get(key) ?? null;
			mutateMetadata(key, value, true, "before");
			mutateMetadata(key, value, true, "after");
			// BI-B09 takeover occurs only after P=A and staged T exist. The
			// acknowledged promoting boundary precedes every destructive F action.
			if (
				active &&
				row.bi === "BI-B09" &&
				row.fixture === "substitute-foreign-F" &&
				!substituted &&
				phaseOf(value) === "promoting"
			) {
				const journal = currentJournal();
				assert.equal(
					journal?.roles.P && saf.documents.get(journal.roles.P.uri)?.bytes,
					expectedPrior,
				);
				for (const [uri, doc] of saf.documents) if (doc.name === R1_F) saf.documents.delete(uri);
				rememberForeign(R1_F);
				substituted = true;
				foreignBoundary = trace.length;
			}
			if (
				metadataMatch(key, value, true) &&
				injectionCount === 0 &&
				[
					"short",
					"same-length-wrong-bytes",
					"invalid-envelope",
					"invalid-utf8",
					"trailing-garbage",
				].includes(row.variant)
			) {
				injectionCount++;
				return row.variant === "short" ? (value?.slice(0, -1) ?? "") : `${value}!`;
			}
			if (key === journalKey && value !== null && pendingJournalPut === value) {
				checkpoints.push({
					raw: value,
					documents: saf.snapshot(),
					traceIndex: trace.length,
					stage: witnessStage,
				});
				pendingJournalPut = null;
			}
			return value;
		},
		async set(key: string, value: string) {
			mutateMetadata(key, value, false, "before");
			meta.set(key, value);
			mutateMetadata(key, value, false, "after");
			if (key === journalKey) pendingJournalPut = value;
		},
	};
	const ports = () => ({
		filePort: production.platform.createFolderFilePort(R1_REFERENCE),
		meta: acceptedId || case22 || accepted16 ? observation.wrap(bookkeeping) : bookkeeping,
		readEntries: async () => r1Entries(generation),
		readRecordMeta: async () => ({ milestone_backup_suggestion_dismissed: "1" }),
		serialize: production.serializer.serializeSnapshot,
		clock: () => R1_TIMES[generation],
	});
	const write = () => {
		const actualPorts = ports();
		const request = { folderReference: R1_REFERENCE };
		if (case22 || accepted16)
			case22Proof.push({
				api: "enqueue-input",
				request,
				generation,
				reference: actualPorts.filePort.snapshotDocuments?.reference,
			});
		return observedCall("writer.enqueue", () =>
			production.writer.getSnapshotWriterRuntime().enqueue(actualPorts, request),
		);
	};
	const recoverOnly = async () => {
		const context = await production.context.resolveReplacementContext(ports());
		const replacement = new production.replacement.SnapshotReplacement(
			ports().filePort.snapshotDocuments!,
			context,
		);
		await observedCall("replacement.recover", () => replacement.recover());
	};
	const fresh = () => {
		pendingJournalPut = null;
		nativeCutBase = saf.durableCuts.length;
		offline = false;
		saf.setUnavailable(false);
		saf.onPrimitiveFailure(null);
		saf.reopen();
		production = loadR1Production(saf);
	};
	// Exact identities are fixture inputs. Observations can prove transitions only;
	// they never invent a replacement generation when an expected one disappears.
	const descriptorMatches = (bytes: string, identity: { byteLength: number; sha256: string }) => {
		const intended = Object.values(generationDescriptors).find(
			(descriptor) => descriptor.bytes === bytes,
		);
		return (
			intended !== undefined &&
			identity.byteLength === intended.byteLength &&
			identity.sha256 === intended.sha256
		);
	};
	const completeDocument = (doc: R1Document, bytes: string) =>
		doc.kind === "file" &&
		doc.bytes === bytes &&
		validateSnapshotFile(bytes).ok &&
		(!doc.rawBytes || Buffer.from(doc.rawBytes).equals(Buffer.from(bytes, "utf8")));
	const boundLedger = () => {
		const raw = meta.get(journalKey);
		return raw ? parseReplacementJournal(raw, journalKey.split(":")[1]!, R1_REFERENCE) : null;
	};
	const selectionPlan = (): string | null => {
		const docs = saf.snapshot();
		let ledger: ReplacementJournal | null;
		try {
			ledger = boundLedger();
		} catch {
			return null;
		}
		const names = [R1_F, R1_P, R1_T];
		if (
			docs.some(
				(doc) =>
					doc.kind !== "file" ||
					doc.name === R1_PROOF ||
					(names.includes(doc.name) && docs.filter((d) => d.name === doc.name).length !== 1),
			)
		)
			return null;
		if (ledger && ledger.source === null && Object.values(ledger.roles).every((v) => v === null))
			return null; // only a truly empty inventory can restart; occupants never select.
		if (
			ledger &&
			docs.some(
				(doc) =>
					names.includes(doc.name) &&
					ledger.roles[roleFor(doc.name)]?.uri !== doc.uri &&
					!(
						doc.name !== R1_F &&
						ledger.source?.uri === doc.uri &&
						ledger.source.creatorOperationId === null
					),
			)
		)
			return null;
		const final = docs.find((doc) => doc.name === R1_F);
		// Match only the predetermined prior/intended identities, with separate URI authority.
		const identities = [expectedPrior, generationBytes[generation]].filter(
			(v): v is string => v !== null,
		);
		if (final) {
			for (const bytes of identities) {
				if (!completeDocument(final, bytes)) continue;
				if (!ledger) return docs.some((d) => [R1_P, R1_T].includes(d.name)) ? null : bytes;
				const receipt = ledger.roles.F;
				return receipt?.uri === final.uri && descriptorMatches(bytes, receipt) ? bytes : null;
			}
			if (
				!ledger?.roles.F ||
				ledger.roles.F.creatorOperationId !== ledger.operationId ||
				ledger.phase === "completed"
			)
				return null;
			// A differing complete final is never rebound to a recognizable but unintended file.
			if (validateSnapshotFile(final.bytes).ok) return null;
		}
		if (ledger) {
			if (ledger.phase === "completed") return null;
			const source = ledger.roles.P ?? (ledger.source === null ? ledger.roles.T : ledger.source);
			if (!source || source.name === R1_F) return null;
			const doc = docs.find((d) => d.uri === source.uri && d.name === source.name);
			return doc
				? (identities.find(
						(bytes) => completeDocument(doc, bytes) && descriptorMatches(bytes, source),
					) ?? null)
				: null;
		}
		// Known orphan fixtures carry independently fixed bytes; equal orphan identity
		// permits copying only to absent F, never confers deletion ownership.
		const orphan = docs.filter((d) => [R1_P, R1_T].includes(d.name));
		if (!orphan.length) return null;
		const bytes = generationBytes.A;
		return orphan.every((d) => completeDocument(d, bytes)) ? bytes : null;
	};
	const establishedCandidate = () => {
		const bytes = generationBytes[generation];
		return checkpoints.some((point) => {
			let ledger: ReplacementJournal;
			try {
				ledger = parseReplacementJournal(point.raw, journalKey.split(":")[1]!, R1_REFERENCE);
			} catch {
				return false;
			}
			const receipt = ledger.roles.F;
			if (
				!["established", "completed"].includes(ledger.phase) ||
				!receipt ||
				receipt.creatorOperationId !== ledger.operationId ||
				!descriptorMatches(bytes, receipt) ||
				!point.documents.some(
					(d) => d.uri === receipt.uri && d.name === R1_F && completeDocument(d, bytes),
				)
			)
				return false;
			const events = trace.slice(0, point.traceIndex);
			const closed = events.findIndex(
				(p) => p.event.op === "write" && p.event.stage === "after" && p.event.uri === receipt.uri,
			);
			// Recovery may freshly establish the known candidate after an earlier
			// missing write acknowledgement. Its own full read/bytes/ack is mandatory.
			if (closed < 0 && point.stage !== "recovery") return false;
			const verifiedAfter = closed < 0 ? recoveryTraceStart : closed + 1;
			return (
				["read", "bytes"].every((op) =>
					events
						.slice(verifiedAfter)
						.some(
							(p) =>
								p.event.op === op &&
								p.event.stage === "after" &&
								p.event.uri === receipt.uri &&
								p.documents.some((d) => d.uri === receipt.uri && completeDocument(d, bytes)),
						),
				) &&
				(point.stage === "recovery" ||
					events.slice(0, closed).some(
						(p) =>
							p.event.op === "write" &&
							p.event.stage === "before" &&
							p.event.uri === receipt.uri &&
							p.journal.some((raw) => {
								try {
									const j = JSON.parse(raw);
									return (
										j.operationId === ledger.operationId &&
										j.roles.F?.uri === receipt.uri &&
										descriptorMatches(bytes, j.roles.F)
									);
								} catch {
									return false;
								}
							}),
					))
			);
		});
	};
	const rememberForeign = (name: string, bytes = `synthetic foreign original: ${name}`) => {
		const doc = saf.seed({ name, bytes });
		foreign.push({ ...doc });
	};
	const matchesNative = (event: R1NativeEvent) => {
		if (!active || !native || event.op !== native.op || event.name !== native.name) return false;
		const journal = currentJournal();
		if (event.op === "list") {
			if (event.uri !== R1_REFERENCE.uri) return false;
			if (/absence/.test(site))
				return removed.has(row.bi === "BI-B03" ? R1_P : site === "cleanup-absence" ? R1_T : R1_F);
			if (site === "resolve-final")
				return (
					journal?.phase === "promoting" && !!journal.roles.F && written.has(journal.roles.F.uri)
				);
			return true;
		}
		if (!journal)
			return (
				/^(source-read|source-validate|reopen-final-read|held-read)$/.test(site) &&
				event.uri === saf.snapshot().find((doc) => doc.name === native.name)?.uri
			);
		const role = roleFor(native.name);
		const receipt = exactRole(journal, role);
		if (event.op === "create") {
			const phase =
				site === "repair-create-F"
					? "repairing"
					: role === "P"
						? "protecting"
						: role === "T"
							? "staging"
							: "promoting";
			return (
				journal.phase === phase &&
				!journal.roles[role] &&
				event.stage === "before" &&
				event.uri === R1_REFERENCE.uri
			);
		}
		if (!receipt || event.uri !== receipt.uri) return false;
		if (site === "stale-T-reprove" || site === "stale-T-delete")
			return (
				role === "T" &&
				receipt.uri === staleTemp?.uri &&
				receipt.creatorOperationId === staleTemp.operationId &&
				journal.operationId === staleTemp.operationId &&
				journal.phase === staleTemp.phase
			);
		if (site === "repair-source-read" || site === "recovery-pass")
			return (
				["needs-recovery", "promoting"].includes(journal.phase) && role === (first ? "T" : "P")
			);
		if (site === "repair-readback")
			return (
				journal.phase === "repairing" &&
				written.has(event.uri) &&
				receipt.creatorOperationId === journal.operationId
			);
		if (site === "repair-write-F")
			return journal.phase === "repairing" && receipt.creatorOperationId === journal.operationId;
		if (site === "repair-cleanup" || site === "reconcile-T")
			return (
				journal.phase === "established" && !!journal.roles.F && written.has(journal.roles.F.uri)
			);
		if (/^(readback-P|validate-P)$/.test(site))
			return journal.phase === "protecting" && written.has(event.uri);
		if (/^(readback-T|validate-T)$/.test(site))
			return journal.phase === "staging" && written.has(event.uri);
		if (/^(readback-after-close|verify-final)$/.test(site))
			return journal.phase === "promoting" && written.has(event.uri);
		if (/^write-/.test(site))
			return (
				journal.phase === (role === "P" ? "protecting" : role === "T" ? "staging" : "promoting") &&
				receipt.creatorOperationId === journal.operationId
			);
		if (site === "delete-F") return journal.phase === "promoting" && journal.roles.T !== null;
		if (site === "delete-old-P")
			return journal.phase === "protecting" && receipt.creatorOperationId !== journal.operationId;
		if (site === "cleanup-T-delete" || site === "T-cleanup-fault")
			return journal.phase === "established" && journal.bookkeeping === false;
		if (/reprove/.test(site))
			return journal.phase === (row.bi === "BI-B09" ? "promoting" : "protecting");
		return true;
	};
	const provePlant = (
		variant: "delete" | "corrupt",
		target = boundaryExpectation?.retained[0],
	): string => {
		assert.ok(
			boundaryExpectation && target && boundaryExpectation.retained.includes(target),
			"plant needs an independently required nonempty generation",
		);
		const before = saf.snapshot();
		const metadata = [...meta];
		let hits = 0;
		let diagnostic = "";
		try {
			for (const [uri, doc] of saf.documents) {
				if (doc.bytes !== target) continue;
				hits++;
				if (variant === "delete") saf.documents.delete(uri);
				else doc.bytes = "{synthetic corrupted recovery generation";
			}
			assert.ok(hits > 0, "plant must mutate every existing exact target copy");
			assert.throws(
				() => assertRecoveryGeneration(row.id, saf.snapshot(), boundaryExpectation!),
				(error: unknown) => {
					assert.ok(error instanceof assert.AssertionError);
					assert.match(
						error.message,
						/post-reopen exact complete recoverable generation must survive/,
					);
					diagnostic = error.message;
					return true;
				},
			);
			return diagnostic;
		} finally {
			saf.documents.clear();
			for (const doc of before)
				saf.documents.set(doc.uri, {
					...doc,
					...(doc.rawBytes ? { rawBytes: [...doc.rawBytes] } : {}),
				});
			meta.clear();
			for (const [key, value] of metadata) meta.set(key, value);
			assert.deepEqual(
				saf.snapshot(),
				before,
				"negative plant restores exact provider bytes on every exit",
			);
			assert.deepEqual(
				[...meta],
				metadata,
				"negative plant restores exact J/configuration/time on every exit",
			);
		}
	};
	return {
		async arrange() {
			if (row.bi === "BI-B07" && /^(stale-T-reprove|stale-T-delete)$/.test(site)) {
				// Produce the stale role through the real pipeline, retaining its
				// acknowledged creator receipt and F=A across a fresh runtime.
				saf.observe((event, documents) => {
					fixtureTrace.push({ event, documents, journal: journalRows().map(([, raw]) => raw) });
				});
				saf.arm({ op: "write", name: R1_T, variant: "close-then-throw" });
				saf.onWriteFailure(() => saf.setUnavailable(true));
				try {
					const result = await write();
					assert.equal(result.status, "failed", "stale T producer must fail before promotion");
				} finally {
					saf.observe(null);
					saf.setUnavailable(false);
					saf.onWriteFailure(null);
				}
				const journal = currentJournal();
				assert.ok(journal?.roles.T && journal.roles.F, "stale T requires retained real receipts");
				assert.equal(journal.roles.T.creatorOperationId, journal.operationId);
				assert.equal(saf.documents.get(journal.roles.T.uri)?.bytes, r1Bytes("B"));
				assert.equal(saf.documents.get(journal.roles.F.uri)?.bytes, r1Bytes("A"));
				assert.equal(meta.get("backup_last_timestamp"), undefined);
				staleTemp = {
					uri: journal.roles.T.uri,
					operationId: journal.operationId,
					phase: journal.phase,
				};
				fresh();
			}
			if (
				row.bi === "BI-B21" ||
				row.bi === "BI-B03" ||
				/completed|carried|owned-A|lost-ledger-after-B|missing-ledger|invalid-journal|malicious-journal/.test(
					row.fixture,
				)
			) {
				saf.documents.clear();
				generation = "A";
				await write();
				fresh();
				if (
					row.bi === "BI-B21" ||
					row.bi === "BI-B03" ||
					/lost-ledger-after-B|missing-ledger/.test(row.fixture)
				) {
					generation = "B";
					await write();
					fresh();
					generation = "C";
					expectedPrior = r1Bytes("B");
				} else {
					generation = "B";
					expectedPrior = r1Bytes("A");
				}
			}
			if (
				row.bi !== "BI-B17" &&
				row.fixture !== "substitute-foreign-F" &&
				/foreign|unowned|same-name-new-uri|changed-bytes/.test(row.fixture)
			) {
				const name = /proof/.test(row.fixture)
					? R1_PROOF
					: /(?:^|-)T(?:$|-)/.test(row.fixture)
						? R1_T
						: /(?:^|-)F(?:$|-)/.test(row.fixture)
							? R1_F
							: R1_P;
				for (const [uri, doc] of saf.documents) if (doc.name === name) saf.documents.delete(uri);
				rememberForeign(
					name,
					/valid|unowned|changed-bytes/.test(row.fixture) ? r1Bytes("C") : undefined,
				);
				if (row.bi === "BI-B01" && name === R1_F) expectedPrior = null;
			}
			if (/duplicate-/.test(row.fixture))
				saf.seed({
					name: /-P/.test(row.fixture) ? R1_P : /-T/.test(row.fixture) ? R1_T : R1_F,
					bytes: r1Bytes("A"),
				});
			if (/directory-/.test(row.fixture))
				saf.seed({
					name: /-P/.test(row.fixture) ? R1_P : /-T/.test(row.fixture) ? R1_T : R1_F,
					bytes: "",
					kind: "directory",
				});
			if (/no-F|equal-P-T|different-P-T|orphan/.test(row.fixture)) {
				saf.documents.clear();
				expectedPrior = null;
				if (/one-P|P-T|orphan/.test(row.fixture))
					rememberForeign(R1_P, /partial|unreadable/.test(row.fixture) ? "{partial" : r1Bytes("A"));
				if (/one-T|P-T/.test(row.fixture))
					rememberForeign(R1_T, /different/.test(row.fixture) ? r1Bytes("B") : r1Bytes("A"));
			}
			if (/missing-final/.test(row.fixture)) {
				saf.documents.clear();
				expectedPrior = null;
			}
			if (/invalid-journal|malicious-journal/.test(row.fixture)) {
				const [key, raw] = journalRows()[0] ?? [
					`backup_replacement_journal:${createHash("sha256").update(R1_REFERENCE.uri).digest("hex")}`,
					"{}",
				];
				let value = raw;
				if (/shape/.test(row.fixture))
					value = JSON.stringify({ ...JSON.parse(raw), unexpectedR1Field: true });
				else if (/folder/.test(row.fixture))
					value = raw.replaceAll(R1_REFERENCE.uri, "content://foreign.synthetic/wrong-folder");
				else if (/uri/.test(row.fixture))
					value = raw.replace(
						saf.snapshot()[0]?.uri ?? "{}",
						"content://foreign.synthetic/never-follow",
					);
				else value = raw.replace(/("[^"]*version"\s*:\s*)1/i, "$1-1");
				meta.set(key, value === raw ? "[]" : value);
			}
			if (/missing-ledger|lost-ledger/.test(row.fixture))
				for (const [key] of journalRows()) meta.delete(key);
			if (row.bi === "BI-B17" || site === "recovery-pass") {
				// Establish the actual interrupted production state. Keep provider
				// access unavailable until its immediate recovery has stopped.
				saf.arm({ op: "write", name: R1_F, variant: "partial-then-throw" });
				saf.onWriteFailure(() => saf.setUnavailable(true));
				try {
					await write();
				} finally {
					saf.setUnavailable(false);
					saf.onWriteFailure(null);
				}
				firstStagedKnown = expectedPrior === null && saf.createdBytes.includes(r1Bytes(generation));
				fresh();
			}
			if (site === "reconcile-T") {
				saf.arm({ op: "delete", name: R1_T, variant: "reject-before" });
				const result = await write();
				assert.equal(result.status, "committed", "pending cleanup fixture must establish F first");
				const journal = currentJournal();
				assert.ok(
					journal?.roles.T && journal.roles.F,
					"actual cleanup rejection retains both receipts",
				);
				assert.equal(saf.documents.get(journal.roles.F.uri)?.bytes, r1Bytes(generation));
				fresh();
				expectedPrior = r1Bytes(generation);
				generation = "C";
			}
			if (row.bi === "BI-B17" && /^(foreign-F|unknown-F)$/.test(row.fixture)) {
				assert.ok(
					saf.snapshot().some((doc) => doc.name === R1_P && doc.bytes === expectedPrior),
					"protected A must precede foreign takeover",
				);
				for (const [uri, doc] of saf.documents) if (doc.name === R1_F) saf.documents.delete(uri);
				rememberForeign(R1_F);
			}
			priorTimestamp = meta.get("backup_last_timestamp");
			// Only a returned/closed write qualifies a readback barrier, including
			// the independently verified F retained across the cleanup restart.
			for (const doc of saf.snapshot())
				if (validateSnapshotFile(doc.bytes).ok) written.add(doc.uri);
			trace.length = 0;
			saf.events.length = 0;
			saf.createdBytes.length = 0;
			saf.observe((event, documents) => {
				if (acceptedId || case22 || accepted16) observation.provider(event);
				trace.push({ event, documents, journal: journalRows().map(([, value]) => value) });
				if (matchesNative(event)) {
					siteObserved = true;
					witnesses.push({
						kind: "native",
						stage: event.stage,
						phase: currentJournal()?.phase ?? null,
						uri: event.uri,
						operation: event.op,
						traceIndex: trace.length - 1,
					});
					if (event.stage === "before" && row.variant !== "normal" && !armed && native) {
						saf.arm({ ...native, uri: event.uri, variant: row.variant as R1FaultVariant });
						armed = true;
					}
				}
				if (event.op === "write" && event.stage === "after") written.add(event.uri);
				if (event.op === "delete" && event.stage === "after") removed.add(event.name);
			});
			if (row.recovery === "recovery-fails-then-next-event")
				saf.onPrimitiveFailure(() => saf.setUnavailable(true));
			if (/denied-list/.test(row.fixture))
				saf.arm({ op: "list", name: "*", variant: "reject-before" });
			if (/permission-revoked/.test(row.fixture))
				saf.arm({ op: "list", name: "*", variant: "reject-before", occurrence: 2 });
			active = true;
		},
		async exercise() {
			const execute = async () => {
				if (site === "reconcile-T") {
					try {
						await recoverOnly();
						return { status: "recovered" };
					} catch (error) {
						return { status: "failed", cause: String(error) };
					}
				}
				if (/picker-cancel|permission-denied|malformed-grant/.test(row.fixture)) {
					const flow = production.change.createChangeFolderFlow({
						picker: {
							pickFolder: async () =>
								/malformed-grant/.test(row.fixture)
									? { granted: true, reference: null }
									: { granted: false },
						},
						buildFilePort: production.platform.createFolderFilePort,
						writer: production.writer.getSnapshotWriterRuntime(),
						...ports(),
					});
					return await flow.beginChange();
				}
				// Existing setup ordering, actual exports only; no mocked replacement.
				const guard = await production.ownership.verifySnapshotTargetOwnership(ports().filePort);
				if (guard.status !== "clear") return { status: "refused" };
				return await write();
			};
			try {
				const result = await execute();
				// A killed process cannot return its caught synthetic offline error to a caller.
				return offline || saf.durableCuts.length > nativeCutBase ? undefined : result;
			} catch (error) {
				if (offline || saf.durableCuts.length > nativeCutBase) return undefined;
				throw error;
			}
		},
		async assertOutcome(result: unknown, thrown: unknown) {
			const resultStatus = (result as { status?: string } | null)?.status;
			const snapshot = saf.snapshot();
			const complete = (bytes: string) =>
				snapshot.some((doc) => doc.bytes === bytes && validateSnapshotFile(doc.bytes).ok);
			// The criterion-bearing assertions precede fixture/injection diagnostics.
			if (expectedPrior !== null)
				assert.equal(
					complete(expectedPrior),
					true,
					`${row.id}: last-good full generation must remain provider-resident`,
				);
			if (
				expectedPrior === null &&
				(firstStagedKnown || saf.createdBytes.includes(r1Bytes(generation)))
			)
				assert.equal(
					complete(r1Bytes(generation)),
					true,
					`${row.id}: first complete staged generation must survive`,
				);
			for (const doc of foreign)
				assert.deepEqual(
					saf.documents.get(doc.uri),
					doc,
					`${row.id}: foreign URI/name/bytes must remain unchanged`,
				);
			if (
				/duplicate|directory|foreign|unknown-F|unowned|invalid-journal|denied-list|partial-orphan|unreadable-orphan|different-P-T/.test(
					row.fixture,
				)
			) {
				assert.notEqual(
					resultStatus,
					"committed",
					`${row.id}: ambiguous classification cannot claim commit`,
				);
				assert.equal(
					trace
						.slice(foreignBoundary)
						.some(({ event }) => ["create", "write", "delete"].includes(event.op)),
					false,
					`${row.id}: ambiguous classification must refuse before every provider mutation`,
				);
			}
			const finalDeletes = trace.filter(
				({ event }) => event.op === "delete" && event.name === R1_F && event.stage === "before",
			);
			for (const name of [R1_F, R1_P, R1_T]) {
				assert.equal(
					trace.filter(
						({ event }) => event.op === "create" && event.name === name && event.stage === "before",
					).length <= 2,
					true,
					`${row.id}: at most initial create plus one immediate recovery create per role`,
				);
			}
			for (const point of finalDeletes) {
				if (expectedPrior !== null)
					assert.equal(
						point.documents.some(
							(doc) =>
								doc.name === R1_P &&
								doc.bytes === expectedPrior &&
								validateSnapshotFile(doc.bytes).ok,
						),
						true,
						`${row.id}: deletion requires independently complete P`,
					);
				assert.equal(
					point.journal.some((value) => phaseOf(value) === "promoting"),
					true,
					`${row.id}: final deletion requires acknowledged promoting checkpoint`,
				);
			}
			for (const point of trace.filter(
				({ event }) =>
					event.op === "write" &&
					[R1_F, R1_P, R1_T].includes(event.name) &&
					event.stage === "before",
			)) {
				assert.equal(
					point.journal.some((raw) => raw.includes(point.event.uri)),
					true,
					`${row.id}: actual created URI must be checkpointed before write`,
				);
			}
			if (offline || saf.durableCuts.length > nativeCutBase) {
				assert.equal(result, undefined, `${row.id}: process cut has no observable result`);
				assertR1CutTimestamp({
					timestamp: meta.get("backup_last_timestamp"),
					priorTimestamp,
					operationTimestamp: R1_TIMES[generation],
					expectedNew: r1Bytes(generation),
					expectedPrior,
					documents: snapshot,
					journal: journalRows(),
				});
			} else if (resultStatus === "committed") {
				assert.equal(
					snapshot.some(
						(doc) =>
							doc.name === R1_F &&
							doc.bytes === r1Bytes(generation) &&
							validateSnapshotFile(doc.bytes).ok,
					),
					true,
					`${row.id}: committed exact compatible final bytes`,
				);
				assert.equal(journalRows().length, 1, `${row.id}: completed F/P ownership ledger retained`);
			} else if (!/cancel|refus/.test(resultStatus ?? "")) {
				assert.equal(
					meta.get("backup_last_timestamp"),
					priorTimestamp,
					`${row.id}: failed bookkeeping must preserve exact prior timestamp or absence`,
				);
			}
			if (row.site && row.variant !== "normal")
				assert.equal(
					native ? saf.faultHits() : injectionCount,
					1,
					`${row.id}: concrete fault site must actually execute`,
				);
			if (row.site && row.variant === "normal")
				assert.equal(
					siteObserved,
					true,
					`${row.id}: required normal transition must actually execute`,
				);
			if (thrown && !/cut-/.test(row.variant)) throw thrown;
		},
		async reconcileAccepted16(
			mode:
				| "custody"
				| "retained-occupant"
				| "unknown-inventory"
				| "custody-unknown-inventory"
				| "alias"
				| "duplicate"
				| "wrong-identity"
				| "partial-list"
				| "changed-known-copy",
		) {
			assert.ok(accepted16, "only exact independently accepted16 bindings dispatch");
			assert.equal(saf.faultHits(), 1);
			const cut = { documents: saf.snapshot(), metadata: [...meta] };
			assertBound16Cut(accepted16, cut.documents, meta);
			assert.equal(currentJournal()?.phase, accepted16.phase);
			assert.equal(
				remappedFirstP ? "prior-A (B15 P preservation primitive; frozen ID retained)" : row.fixture,
				accepted16.effectiveFixture,
			);
			active = false;
			fresh();
			assert.deepEqual({ documents: saf.snapshot(), metadata: [...meta] }, cut);
			const hasCustody = !["retained-occupant", "unknown-inventory"].includes(mode);
			const sdkStart = sdk16!.calls.length;
			if (hasCustody) {
				const j = currentJournal()!;
				assert.ok(!Object.values(j.roles).some((r) => r?.uri === accepted16.unknown.uri));
				const k = JSON.parse(meta.get(journalKey.replace("journal:", "authority:"))!);
				assert.ok(
					!k.receipts.some(
						(r: { document: { uri: string } }) => r.document.uri === accepted16.unknown.uri,
					),
				);
				custody = takeBound16Custody(accepted16, saf.documents, meta);
				await assert.rejects(async () => new saf.NativeFile(accepted16.unknown.uri).text());
			}
			const inventory = ports().filePort.snapshotDocuments!;
			const listed = await observedCall("accepted16.fresh-list", () => inventory.list());
			assert.deepEqual(listed.map((d) => d.uri).sort(), [...saf.documents.keys()].sort());
			for (const d of saf.snapshot()) {
				assert.equal(await inventory.read(d), d.bytes);
				assert.deepEqual([...(await new saf.NativeFile(d.uri).bytes())], [...Buffer.from(d.bytes)]);
			}
			assert.deepEqual([...meta], cut.metadata);
			const before = { documents: saf.snapshot(), metadata: [...meta] };
			const eventStart = observation.events.length;
			let restoreObservation = () => {};
			const responses: unknown[] = [];
			if (mode === "unknown-inventory" || mode === "custody-unknown-inventory")
				saf.setUnavailable(true);
			if (["alias", "duplicate", "wrong-identity", "partial-list"].includes(mode)) {
				const transport = r1FiniteProviderModule(saf, "Project015BackupTree");
				jest.doMock("expo", () => ({
					requireNativeModule: () => ({
						listChildrenStrict: async (grant: string) => {
							const actual = await transport.listChildrenStrict(grant);
							const returned = structuredClone(actual);
							const first = returned.children[0]!;
							assert.ok(first);
							if (mode === "alias") returned.children.push({ ...first, name: "alias-observation" });
							if (mode === "duplicate") returned.children.push({ ...first });
							if (mode === "wrong-identity") first.uri += "-wrong-identity";
							if (mode === "partial-list") returned.children = returned.children.slice(1);
							responses.push({ actual, returned: structuredClone(returned) });
							return returned;
						},
					}),
				}));
				jest.resetModules();
				fresh();
				restoreObservation = () =>
					jest.doMock("expo", () => ({
						__r1FiniteProviderDefault: true,
						requireNativeModule: (name: string) => r1FiniteProviderModule(saf, name),
					}));
			}
			if (mode === "changed-known-copy") {
				const original = saf.NativeFile.prototype.text;
				const target = before.documents[0]!;
				saf.NativeFile.prototype.text = async function () {
					const actual = await original.call(this);
					const returned = this.uri === target.uri ? `${actual}!` : actual;
					responses.push({ uri: this.uri, actual, returned });
					return returned;
				};
				restoreObservation = () => {
					saf.NativeFile.prototype.text = original;
				};
			}
			try {
				if (mode === "changed-known-copy")
					await assert.rejects(ports().filePort.snapshotDocuments!.read(before.documents[0]!));
				if (mode !== "custody") {
					await assert.rejects(recoverOnly());
					assert.deepEqual({ documents: saf.snapshot(), metadata: [...meta] }, before);
					if (accepted16.later) assert.equal((await write()).status, "failed");
					assert.deepEqual({ documents: saf.snapshot(), metadata: [...meta] }, before);
					assert.equal(
						observation.events
							.slice(eventStart)
							.some((e) => e.op === "set" || ["create", "write", "delete"].includes(e.op)),
						false,
					);
					if (
						["alias", "duplicate", "wrong-identity", "partial-list", "changed-known-copy"].includes(
							mode,
						)
					)
						assert.ok(responses.length > 0);
					for (const bytes of new Set(
						cut.documents.filter((d) => validateSnapshotFile(d.bytes).ok).map((d) => d.bytes),
					))
						assert.ok(saf.snapshot().some((d) => d.bytes === bytes));
				} else {
					await recoverOnly();
					const recovered = saf.snapshot();
					const expected = r1Bytes(accepted16.selected);
					const final = (await ports().filePort.snapshotDocuments!.list()).find(
						(d) => d.name === R1_F,
					);
					assert.ok(final);
					assert.equal(await ports().filePort.snapshotDocuments!.read(final), expected);
					assert.deepEqual(
						[...(await new saf.NativeFile(final.uri).bytes())],
						[...Buffer.from(expected)],
					);
					assertRecoveryGeneration(row.id, recovered, expectation([expected], expected));
					const statusRows = (rows: [string, string][]) =>
						rows.filter(([key]) =>
							[
								"backup_folder_reference",
								"backup_auto_configured",
								"backup_last_timestamp",
								"backup_last_confirmed",
							].includes(key),
						);
					assert.deepEqual(statusRows([...meta]), statusRows(cut.metadata));
					if (accepted16.later) {
						const result = await write();
						assert.deepEqual(result, { status: "committed", timestamp: R1_TIMES.B });
						proveBound16Commit(observation.events, meta, saf.snapshot(), accepted16.selected);
					}
					const audit = auditBound16(observation.events, eventStart, sdk16!.calls);
					case22Proof.push({ boundary: "accepted16-all-event-audit", audit });
					const settled = { documents: saf.snapshot(), metadata: [...meta] };
					fresh();
					const reopened = ports().filePort.snapshotDocuments!;
					assert.deepEqual(
						(await reopened.list()).map((d) => d.uri).sort(),
						settled.documents.map((d) => d.uri).sort(),
					);
					for (const d of settled.documents) {
						assert.equal(await reopened.read(d), d.bytes);
						assert.deepEqual(
							[...(await new saf.NativeFile(d.uri).bytes())],
							[...Buffer.from(d.bytes)],
						);
					}
					for (const [key, raw] of settled.metadata) assert.equal(await ports().meta.get(key), raw);
					assert.deepEqual({ documents: saf.snapshot(), metadata: [...meta] }, settled);
				}
				custody?.prove();
				case22Proof.push({
					boundary: "accepted16-exact-trial",
					binding: accepted16,
					mode,
					cut,
					before,
					eventStart,
					sdkStart,
					responses,
					after: { documents: saf.snapshot(), metadata: [...meta] },
				});
			} finally {
				saf.setUnavailable(false);
				restoreObservation();
			}
		},
		async probeCase22Observation(
			permutation: "alias" | "duplicate" | "wrong-identity" | "partial-list" | "changed-known-copy",
			withCustody: boolean,
		) {
			assert.equal(row.id, CASE22_ID);
			assert.equal(saf.faultHits(), 1);
			active = false;
			fresh();
			const original = { documents: saf.snapshot(), metadata: [...meta] };
			if (withCustody) {
				const misplaced = original.documents.filter((d) => d.name === `${R1_P}.json`);
				assert.equal(misplaced.length, 1);
				custody = takeCase22Custody(saf.documents, meta, misplaced[0]!.uri);
				await assert.rejects(async () => new saf.NativeFile(misplaced[0]!.uri).text());
			}
			const before = { documents: saf.snapshot(), metadata: [...meta] };
			const start = observation.events.length;
			const responses: unknown[] = [];
			const transport = r1FiniteProviderModule(saf, "Project015BackupTree");
			const native = async (grant: string) => {
				const actual = await transport.listChildrenStrict(grant);
				const result = structuredClone(actual);
				const known = result.children.find((d) => d.name === R1_F)!;
				assert.ok(known);
				if (permutation === "alias") result.children.push({ ...known, name: R1_T });
				if (permutation === "duplicate") result.children.push({ ...known });
				if (permutation === "wrong-identity") known.uri += "-wrong-identity";
				if (permutation === "partial-list")
					result.children = result.children.filter((d) => d.name !== R1_F);
				responses.push({ grant, actual, returned: structuredClone(result) });
				return result;
			};
			jest.doMock("expo", () => ({
				requireNativeModule: (name: string) => {
					assert.equal(name, "Project015BackupTree");
					return { listChildrenStrict: native };
				},
			}));
			const read = saf.NativeFile.prototype.text;
			const changedReads: unknown[] = [];
			const textSpy =
				permutation === "changed-known-copy"
					? jest.spyOn(saf.NativeFile.prototype, "text").mockImplementation(async function (
							this: InstanceType<typeof saf.NativeFile>,
						) {
							const actual = await read.call(this);
							const returned = this.name === R1_F ? `${actual}!` : actual;
							changedReads.push({ uri: this.uri, actual, returned });
							return returned;
						})
					: null;
			try {
				fresh();
				if (textSpy) {
					const known = before.documents.find((d) => d.name === R1_F);
					assert.ok(known);
					await assert.rejects(
						ports().filePort.snapshotDocuments!.read({
							uri: known.uri,
							name: known.name,
							kind: known.kind,
						}),
						"changed text with unchanged independent raw bytes must refuse",
					);
				}
				await assert.rejects(recoverOnly(), "invalid observation must refuse actual recovery");
				assert.deepEqual({ documents: saf.snapshot(), metadata: [...meta] }, before);
				const result = await write();
				assert.equal(result.status, "failed");
				assert.deepEqual({ documents: saf.snapshot(), metadata: [...meta] }, before);
				assert.ok(responses.length > 0, "permutation must reach actual native transport");
				if (textSpy) assert.ok(changedReads.length > 0, "changed-copy observation must execute");
				assert.equal(
					observation.events
						.slice(start)
						.some((e) => e.op === "set" || ["create", "write", "delete"].includes(e.op)),
					false,
				);
				custody?.prove();
				case22Proof.push({
					boundary: "N03-actual-observation-refusal",
					permutation,
					withCustody,
					original,
					before,
					after: { documents: saf.snapshot(), metadata: [...meta] },
					responses,
					changedReads,
					result,
				});
			} finally {
				textSpy?.mockRestore();
				jest.doMock("expo", () => ({
					__r1FiniteProviderDefault: true,
					requireNativeModule: (name: string) => r1FiniteProviderModule(saf, name),
				}));
			}
		},
		async reopenAndRetry(
			options: {
				case22Mode?: "custody" | "unknown-inventory" | "custody-unknown-inventory";
				failRecovery?: boolean;
				displaceBeforeRetry?: "missing" | "unrecognized" | "unrelated-final";
				onBoundary?: (
					boundary: "recovery" | "retry",
					scenario: {
						expectation: R1GenerationExpectation;
						provePlant: (variant: "delete" | "corrupt", target?: string) => string;
					},
				) => void;
			} = {},
		) {
			if (accepted16) {
				await this.reconcileAccepted16("retained-occupant");
				return;
			}
			active = false;
			let case22AuditStart = 0;
			if (options.case22Mode) assert.equal(row.id, CASE22_ID, "case-specific acceptance only");
			const case22Cut = case22 ? { documents: saf.snapshot(), metadata: [...meta] } : null;
			if (case22) {
				assert.equal(saf.faultHits(), 1, "original case22 wrong-suffix cut executes once");
				assert.equal(currentJournal()?.phase, "protecting");
				assert.equal(currentJournal()?.roles.P, null);
				assert.equal(currentJournal()?.roles.T, null);
				assert.equal(currentJournal()?.bookkeeping, false);
				assert.equal(saf.snapshot().find((d) => d.name === R1_F)?.bytes, r1Bytes("A"));
				case22Proof.push({
					boundary: "original-cut",
					state: case22Cut,
					faultCount: saf.faultHits(),
					acceptance: CASE22_ACCEPTANCE,
				});
			}
			const retained = new Set<string>();
			if (expectedPrior !== null) retained.add(expectedPrior);
			if (
				expectedPrior === null &&
				(firstStagedKnown || saf.createdBytes.includes(r1Bytes(generation)))
			)
				retained.add(r1Bytes(generation));
			if (establishedCandidate()) retained.add(generationBytes[generation]);
			const selected = options.failRecovery ? null : selectionPlan();
			// Freeze BEFORE recovery. Neither a caught failure nor the eventual F can
			// erase the independently specified generation obligation.
			recoveryExpectation = expectation(retained, selected);
			// Persisted cut evidence is retained by inspect(); the new runtime can use metadata again.
			const cutCount = saf.durableCuts.length;
			fresh();
			if (case22) {
				assert.deepEqual({ documents: saf.snapshot(), metadata: [...meta] }, case22Cut);
				if (
					options.case22Mode === "custody" ||
					options.case22Mode === "custody-unknown-inventory"
				) {
					const misplaced = saf.snapshot().filter((d) => d.name === `${R1_P}.json`);
					assert.equal(misplaced.length, 1);
					const unknown = misplaced[0]!;
					assert.equal((await new saf.NativeFile(unknown.uri).bytes()).length, 0);
					const j = currentJournal()!;
					assert.ok(!Object.values(j.roles).some((r) => r?.uri === unknown.uri));
					const authority = JSON.parse(meta.get(journalKey.replace("journal:", "authority:"))!);
					assert.ok(
						!authority.receipts.some(
							(r: { document: { uri: string } }) => r.document.uri === unknown.uri,
						),
					);
					custody = takeCase22Custody(saf.documents, meta, unknown.uri);
					await assert.rejects(
						async () => new saf.NativeFile(unknown.uri).text(),
						/missing-real-document-uri/,
					);
					const documents = ports().filePort.snapshotDocuments!;
					if (options.case22Mode === "custody-unknown-inventory") saf.setUnavailable(true);
					const listed = await observedCall("snapshotDocuments.list", () => documents.list());
					assert.equal(documents.reference.uri, R1_REFERENCE.uri);
					assert.deepEqual(listed.map((d) => d.uri).sort(), [...saf.documents.keys()].sort());
					assert.equal(
						listed.some((d) => d.uri === unknown.uri),
						false,
					);
					assert.equal(listed.length, 1, "nonempty root retains exact F=A");
					for (const copy of custody.knownCopies) {
						const actual = listed.find((d) => d.uri === copy.uri)!;
						assert.ok(actual);
						assert.deepEqual(actual, { uri: copy.uri, name: copy.name, kind: copy.kind });
						assert.equal(await documents.read(actual), copy.bytes);
						assert.deepEqual(
							[...(await new saf.NativeFile(actual.uri).bytes())],
							[...Buffer.from(copy.bytes, "utf8")],
						);
					}
					assert.deepEqual([...meta], case22Cut!.metadata);
					case22Proof.push({
						boundary: "custody-and-fresh-complete-inventory",
						held: custody.original,
						documents: saf.snapshot(),
						listed,
						metadata: [...meta],
					});
				} else if (options.case22Mode === "unknown-inventory") {
					saf.setUnavailable(true);
					await observedCall("snapshotDocuments.list", () =>
						ports().filePort.snapshotDocuments!.list(),
					);
					assert.fail("unknown inventory must not become an empty successful list");
				}
			}
			case22AuditStart = observation.events.length;
			const before = meta.get("backup_last_timestamp");
			const configuration = [
				meta.get("backup_folder_reference"),
				meta.get("backup_auto_configured"),
			];
			await production.ownership.verifySnapshotTargetOwnership(ports().filePort);
			let recovered = false;
			witnessStage = "recovery";
			recoveryTraceStart = trace.length;
			const recoveryState = { documents: saf.snapshot(), meta: [...meta] };
			if (options.failRecovery) saf.setUnavailable(true);
			try {
				await recoverOnly();
				recovered = true;
			} catch {
				/* Refusal/uncertainty is retained, never relabeled success. */
			} finally {
				if (options.failRecovery) saf.setUnavailable(false);
			}
			if (case22) {
				if (custody)
					assert.equal(recovered, true, "strict progress requires actual recovery RETURN");
				else
					assert.deepEqual(
						{ documents: saf.snapshot(), metadata: [...meta] },
						case22Cut,
						"unchanged original case22 recovery refuses without mutation",
					);
				const rawStatus = (rows: [string, string][]) =>
					rows.filter(
						([key]) =>
							!key.startsWith("backup_replacement_journal:") &&
							!key.startsWith("backup_replacement_authority:"),
					);
				assert.deepEqual(
					rawStatus([...meta]),
					rawStatus(case22Cut!.metadata),
					"recovery alone cannot create/change C, raw success, L/S or other metadata",
				);
				case22Proof.push({
					boundary: "recovery",
					recovered,
					documents: saf.snapshot(),
					metadata: [...meta],
				});
			}
			if (options.failRecovery) {
				assert.equal(recovered, false, "scheduled unavailable recovery must really fail");
				assert.deepEqual({ documents: saf.snapshot(), meta: [...meta] }, recoveryState);
			}
			boundaryExpectation = recoveryExpectation;
			boundaries.push({
				boundary: "recovery",
				expectation: boundaryExpectation,
				outcome: recovered ? "recovered" : "failed/refused",
			});
			options.onBoundary?.("recovery", { expectation: boundaryExpectation, provePlant });
			assertRecoveryGeneration(row.id, saf.snapshot(), boundaryExpectation);
			// Re-read the selected document through a fresh actual adapter, not a map-only oracle.
			if (recovered && selected !== null) {
				const documents = ports().filePort.snapshotDocuments!;
				const final = (await documents.list()).find((doc) => doc.name === R1_F);
				assert.ok(final, `${row.id}: selected final must resolve through fresh adapter`);
				assert.equal(
					await documents.read(final),
					selected,
					`${row.id}: adapter-selected exact bytes`,
				);
			}
			assert.equal(
				meta.get("backup_last_timestamp"),
				before,
				`${row.id}: classification/recovery alone cannot refresh time`,
			);
			assert.deepEqual(
				[meta.get("backup_folder_reference"), meta.get("backup_auto_configured")],
				configuration,
				`${row.id}: recovery cannot refresh configuration (${cutCount} prior provider cuts)`,
			);
			if (site === "reconcile-T") {
				fresh();
				await recoverOnly();
				assert.equal(
					meta.get("backup_last_timestamp"),
					before,
					"repeated cleanup recovery never replays bookkeeping",
				);
				const result = await write();
				assert.equal(
					result.status,
					"committed",
					"next real event rolls over after cleanup reconciliation",
				);
				assert.ok(saf.snapshot().some((doc) => doc.name === R1_P && doc.bytes === expectedPrior));
			}
			if (site === "create-to-receipt-cut" && faultState) {
				const uri = witnesses[0]?.uri;
				const persisted = JSON.parse(faultState.journal[0] ?? "null")?.roles?.F?.uri === uri;
				if (!persisted && acceptedId) {
					// Accepted original5/7/8/10/31–38: ownership came from the
					// acknowledged returned-create event in K at the ORIGINAL J cut.
					assert.equal(injectionCount, 1);
					assert.equal(faultState.documents.find((d) => d.uri === uri)?.bytes, "");
					const jAttempt = observation.events.find(
						(e) =>
							e.op === "set" &&
							e.stage === "enter" &&
							e.key === journalKey &&
							JSON.parse(e.value!).roles.F?.uri === uri,
					)!;
					assert.ok(jAttempt);
					const kKey = journalKey.replace("journal:", "authority:");
					const cutKRaw = new Map(jAttempt.metadata).get(kKey)!;
					const cutK = JSON.parse(cutKRaw);
					assert.equal(cutK.transition.kind, "create");
					assert.ok(cutK.transition.fromRevision < cutK.revision);
					assert.equal(JSON.parse(cutK.transition.acceptedJ).roles.F, null);
					const nextJ = JSON.parse(cutK.transition.nextJ);
					assert.equal(nextJ.roles.F.uri, uri);
					const receipt = cutK.receipts.find(
						(r: { document: { uri: string } }) => r.document.uri === uri,
					);
					assert.ok(receipt);
					assert.deepEqual(receipt.origin, {
						kind: "created",
						role: "F",
						creatorOperationId: nextJ.operationId,
						eventId: cutK.transition.eventId,
					});
					actualAck(observation.events, kKey, cutKRaw, jAttempt.ordinal);
					assert.ok(
						observation.events.some(
							(e) =>
								e.ordinal < jAttempt.ordinal &&
								e.op === "create" &&
								e.stage === "after" &&
								e.uri === uri,
						),
					);
					const removal = observation.events.find(
						(e) => e.op === "delete" && e.stage === "before" && e.uri === uri,
					)!;
					assert.ok(removal);
					const permission = assertArmedRemoval(observation.events, removal);
					assert.deepEqual(permission.target, receipt);
					assert.equal(removal.documents.find((d) => d.uri === uri)?.bytes, "");
					assert.equal(permission.document.bytes, r1Bytes(first ? "B" : "A"));
					if (!first) assertRetainedPair(observation.events, removal, [r1Bytes("A"), r1Bytes("B")]);
					assert.equal(
						saf.snapshot().find((d) => d.uri === uri),
						undefined,
					);
					// Original generation/selection and all later retries remain below.
				} else if (!persisted) {
					assert.deepEqual(
						saf.snapshot().find((doc) => doc.uri === uri),
						faultState.documents.find((doc) => doc.uri === uri),
						"fresh recovery retains exact unrecorded F occupant",
					);
				}
			}
			for (const doc of foreign)
				assert.deepEqual(
					saf.documents.get(doc.uri),
					doc,
					"fresh recovery retains foreign originals",
				);
			if (row.recovery === "recovery-fails-then-next-event") {
				const displacedState = options.displaceBeforeRetry
					? { documents: saf.snapshot(), meta: [...meta] }
					: null;
				try {
					if (options.displaceBeforeRetry) {
						assert.ok(
							expectedPrior !== null,
							"displacement needs independently established prior generation",
						);
						for (const [uri, doc] of saf.documents) {
							if (doc.bytes === expectedPrior) {
								if (options.displaceBeforeRetry === "missing") saf.documents.delete(uri);
								if (options.displaceBeforeRetry === "unrecognized")
									doc.name = "unexpected-prior-copy.bin";
							}
							if (options.displaceBeforeRetry === "unrelated-final" && doc.name === R1_F) {
								doc.bytes = generationBytes.C;
								doc.rawBytes = [...Buffer.from(generationBytes.C, "utf8")];
							}
						}
					}
					const retryBefore = saf.snapshot();
					let ledger: ReplacementJournal | null = null;
					let invalidLedger = false;
					try {
						const raw = journalRows()[0]?.[1];
						if (raw) ledger = parseReplacementJournal(raw, journalKey.split(":")[1]!, R1_REFERENCE);
					} catch {
						invalidLedger = true;
					}
					const names = [R1_F, R1_P, R1_T];
					const ambiguous = retryBefore.some((doc) => {
						if (doc.name === R1_PROOF || doc.kind !== "file") return true;
						if (!names.includes(doc.name)) return false;
						if (retryBefore.filter((d) => d.name === doc.name).length !== 1) return true;
						if (!ledger) return doc.name !== R1_F || !validateSnapshotFile(doc.bytes).ok;
						return ledger.roles[roleFor(doc.name)]?.uri !== doc.uri;
					});
					const finalBefore = retryBefore.find(
						(doc) => doc.name === R1_F && validateSnapshotFile(doc.bytes).ok,
					);
					const empty =
						retryBefore.length === 0 &&
						(!ledger ||
							(["prepared", "staging"].includes(ledger.phase) &&
								!ledger.bookkeeping &&
								ledger.source === null &&
								Object.values(ledger.roles).every((receipt) => receipt === null)));
					const sourceBefore =
						ledger &&
						retryBefore.find(
							(doc) =>
								[R1_P, R1_T].includes(doc.name) &&
								validateSnapshotFile(doc.bytes).ok &&
								ledger.roles[roleFor(doc.name)]?.uri === doc.uri,
						);
					const eligible =
						!invalidLedger &&
						!ambiguous &&
						// Exact accepted22 only: an unowned wrong-suffix occupant
						// remains a refusal, independently of an otherwise complete F.
						!(case22 && retryBefore.some((d) => d.name === `${R1_P}.json`)) &&
						!!(finalBefore || empty || (sourceBefore && ledger?.phase !== "completed"));
					// A later handoff may retire G only after intended N was independently
					// established, before this retry. Otherwise carry the complete G obligation.
					const advance = establishedCandidate();
					const retryRetained =
						advance && eligible
							? [generationBytes[generation]]
							: [
									...recoveryExpectation.retained,
									...(advance ? [generationBytes[generation]] : []),
								];
					const checkpointStart = checkpoints.length;
					const retryTraceStart = trace.length;
					const retryExpectation = expectation(
						retryRetained,
						eligible ? generationBytes[generation] : selectionPlan(),
					);
					const refusedState = { documents: saf.snapshot(), meta: [...meta] };
					// An acknowledged but still EMPTY first T has valid creator authority,
					// but no complete generation to recover. This is failed verification,
					// not authority refusal: the existing immediate repair may stamp only
					// needs-recovery. Freeze that exact transition rather than allowing any J drift.
					const temp = ledger?.roles.T ?? null;
					const emptyOwnedFirstTemp =
						ledger !== null &&
						ledger.source === null &&
						ledger.roles.F === null &&
						ledger.roles.P === null &&
						temp !== null &&
						temp.creatorOperationId === ledger.operationId &&
						descriptorMatches(generationBytes[generation], temp) &&
						["staging", "needs-recovery"].includes(ledger.phase) &&
						retryBefore.length === 1 &&
						retryBefore[0]!.uri === temp.uri &&
						retryBefore[0]!.name === R1_T &&
						retryBefore[0]!.kind === "file" &&
						retryBefore[0]!.bytes === "";
					const expectedMetadata = emptyOwnedFirstTemp
						? refusedState.meta.map(([key, raw]) => [
								key,
								key === journalKey ? JSON.stringify({ ...ledger, phase: "needs-recovery" }) : raw,
							])
						: refusedState.meta;

					witnessStage = "retry";
					const result = await write();
					if (case22 && custody) {
						assert.equal(eligible, true);
						assert.equal(
							result.status,
							"committed",
							"strict case22 successor must actually commit B",
						);
						assert.deepEqual(result, { status: "committed", timestamp: R1_TIMES.B });
						custody.prove();
						for (const key of [
							"backup_folder_reference",
							"backup_auto_configured",
							"backup_last_timestamp",
							"backup_last_confirmed",
							journalKey,
							journalKey.replace("journal:", "authority:"),
						]) {
							const raw = meta.get(key);
							assert.ok(raw, `strict successor requires ${key}`);
							actualAck(observation.events, key, raw);
						}
						case22Proof.push({
							boundary: "committed-successor",
							result,
							documents: saf.snapshot(),
							metadata: [...meta],
						});
						const audit = proveCase22Successor(
							observation.events,
							case22AuditStart,
							meta,
							saf.snapshot(),
						);
						const settled = { documents: saf.snapshot(), metadata: [...meta] };
						fresh();
						const documents = ports().filePort.snapshotDocuments!;
						const reopened = await observedCall("fresh-reopen.snapshotDocuments.list", () =>
							documents.list(),
						);
						assert.deepEqual(
							reopened.map((d) => d.uri).sort(),
							settled.documents.map((d) => d.uri).sort(),
						);
						for (const [name, bytes] of [
							[R1_F, r1Bytes("B")],
							[R1_P, r1Bytes("A")],
						] as const) {
							const document = reopened.find((d) => d.name === name);
							assert.ok(document);
							assert.equal(await documents.read(document), bytes);
							assert.deepEqual(
								[...(await new saf.NativeFile(document.uri).bytes())],
								[...Buffer.from(bytes, "utf8")],
							);
						}
						for (const [key, raw] of settled.metadata)
							assert.equal(await ports().meta.get(key), raw);
						assert.deepEqual(
							{ documents: saf.snapshot(), metadata: [...meta] },
							settled,
							"fresh reopen preserves exact durable bytes and authority",
						);
						custody.prove();
						case22Proof.push({
							boundary: "fresh-reopen-and-all-event-audit",
							audit,
							documents: saf.snapshot(),
							metadata: [...meta],
						});
					}
					assert.equal(
						result.status,
						eligible ? "committed" : "failed",
						`${row.id}: explicit later retry result from independent durable-state classification`,
					);
					if (advance && eligible) {
						// The pre-frozen plan permits G retirement only at an actually acknowledged
						// new handoff, with exact N independently re-proved before obsolete P removal.
						const sourceBytes = generationBytes[generation];
						const handoff = checkpoints.slice(checkpointStart).find((point) => {
							const j = parseReplacementJournal(point.raw, journalKey.split(":")[1]!, R1_REFERENCE);
							return (
								j.phase === "prepared" &&
								j.operationId !== ledger?.operationId &&
								j.source?.uri === finalBefore?.uri &&
								j.roles.F?.uri === j.source?.uri &&
								descriptorMatches(sourceBytes, j.source!) &&
								point.documents.some(
									(d) => d.uri === j.source?.uri && completeDocument(d, sourceBytes),
								)
							);
						});
						assert.ok(
							handoff,
							`${row.id}: supersession requires acknowledged new handoff with exact established source`,
						);
						const next = JSON.parse(handoff.raw) as ReplacementJournal;
						const obsolete = retryBefore.find(
							(d) => d.name === R1_P && d.bytes === expectedPrior && d.bytes !== sourceBytes,
						);
						if (obsolete) {
							const removal = trace.findIndex(
								(point, index) =>
									index >= retryTraceStart &&
									point.event.op === "delete" &&
									point.event.stage === "before" &&
									point.event.uri === obsolete.uri,
							);
							assert.ok(
								removal >= handoff.traceIndex,
								`${row.id}: obsolete P retirement must follow acknowledged handoff`,
							);
							assert.equal(
								next.roles.P?.uri,
								obsolete.uri,
								"handoff carries exact obsolete P receipt",
							);
							assert.ok(
								trace[removal]!.documents.some(
									(d) => d.uri === finalBefore?.uri && completeDocument(d, sourceBytes),
								),
								`${row.id}: exact established source survives before obsolete-P deletion`,
							);
						}
						handoffProofs.push({
							source: sourceBytes,
							operationId: next.operationId,
							retiredPrior: !!obsolete,
						});
					}
					boundaryExpectation = retryExpectation;
					boundaries.push({
						boundary: "retry",
						expectation: boundaryExpectation,
						outcome: result.status,
					});
					options.onBoundary?.("retry", { expectation: boundaryExpectation, provePlant });
					assertRecoveryGeneration(row.id, saf.snapshot(), boundaryExpectation);
					if (
						!eligible &&
						acceptedId &&
						site === "write-T" &&
						row.variant === "cut-before" &&
						emptyOwnedFirstTemp
					) {
						const kKey = journalKey.replace("journal:", "authority:");
						const oldK = JSON.parse(new Map(refusedState.meta).get(kKey)!);
						const currentKRaw = meta.get(kKey)!;
						const currentK = JSON.parse(currentKRaw);
						assert.equal(oldK.revision, 3);
						assert.equal(currentK.revision, 4);
						assert.deepEqual(currentK.receipts, oldK.receipts);
						assert.deepEqual(currentK.operation, oldK.operation);
						assert.equal(currentK.transition.kind, "checkpoint");
						assert.equal(currentK.transition.fromRevision, currentK.revision);
						assert.equal(currentK.transition.acceptedJ, meta.get(journalKey));
						assert.equal(currentK.transition.nextJ, meta.get(journalKey));
						const pending = observation.events
							.slice()
							.reverse()
							.find(
								(e) =>
									e.op === "set" &&
									e.stage === "enter" &&
									e.key === kKey &&
									JSON.parse(e.value!).revision === 4 &&
									JSON.parse(e.value!).transition.fromRevision === 3,
							)!;
						assert.ok(pending);
						const pendingK = JSON.parse(pending.value!);
						assert.equal(pendingK.transition.acceptedJ, new Map(refusedState.meta).get(journalKey));
						assert.equal(pendingK.transition.nextJ, meta.get(journalKey));
						assert.match(
							pendingK.transition.eventId,
							/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
						);
						assert.notEqual(pendingK.transition.eventId, oldK.transition.eventId);
						assert.deepEqual(pendingK, {
							...oldK,
							revision: 4,
							transition: {
								...oldK.transition,
								eventId: pendingK.transition.eventId,
								fromRevision: 3,
								acceptedJ: new Map(refusedState.meta).get(journalKey),
								nextJ: meta.get(journalKey),
							},
						});
						assert.deepEqual(currentK, {
							...pendingK,
							transition: {
								...pendingK.transition,
								fromRevision: 4,
								acceptedJ: meta.get(journalKey),
							},
						});
						const a = actualAck(observation.events, kKey, pending.value!);
						const b = actualAck(observation.events, journalKey, meta.get(journalKey)!);
						const c = actualAck(observation.events, kKey, currentKRaw);
						assert.ok(a.returned.ordinal < b.put.ordinal && b.returned.ordinal < c.put.ordinal);
						assert.deepEqual(
							{ documents: saf.snapshot(), meta: [...meta] },
							{
								documents: refusedState.documents,
								meta: expectedMetadata.map(([key, raw]) => [key, key === kKey ? currentKRaw : raw]),
							},
						);
						const settled = { documents: saf.snapshot(), meta: [...meta] };
						assert.equal((await write()).status, "failed");
						assert.deepEqual(
							{ documents: saf.snapshot(), meta: [...meta] },
							settled,
							"second failed entry never churns acknowledged diagnostic",
						);
					} else if (!eligible)
						assert.deepEqual(
							{ documents: saf.snapshot(), meta: [...meta] },
							{ documents: refusedState.documents, meta: expectedMetadata },
							`${row.id}: refusal preserves exact state; owned-empty-T failure permits only its bound needs-recovery checkpoint`,
						);
					for (const doc of retryBefore.filter(
						(doc) => !names.includes(doc.name) && doc.name !== R1_PROOF,
					))
						assert.deepEqual(
							saf.documents.get(doc.uri),
							doc,
							`${row.id}: retry preserves exact unrelated/unrecorded non-reserved occupants`,
						);
					for (const doc of foreign)
						assert.deepEqual(
							saf.documents.get(doc.uri),
							doc,
							`${row.id}: retry cannot erase foreign originals`,
						);
				} finally {
					if (displacedState) {
						saf.documents.clear();
						for (const doc of displacedState.documents)
							saf.documents.set(doc.uri, {
								...doc,
								...(doc.rawBytes ? { rawBytes: [...doc.rawBytes] } : {}),
							});
						meta.clear();
						for (const [key, value] of displacedState.meta) meta.set(key, value);
						assert.deepEqual(
							{ documents: saf.snapshot(), meta: [...meta] },
							displacedState,
							"before-retry displacement restores exact documents/J/time on every exit",
						);
					}
				}
			}
		},
		proveRecoveryOraclePlant(variant: "delete" | "corrupt") {
			boundaryExpectation = recoveryExpectation;
			return provePlant(variant);
		},
		inspect() {
			return {
				case22Proof,
				acceptedEvents: observation.events,
				handoffProofs,
				boundaries,
				checkpoints,
				fixtureTrace,
				witnesses,
				faultState,
				injectionCount: native ? saf.faultHits() : injectionCount,
				trace,
				documents: saf.snapshot(),
				metadata: new Map(meta),
				expectedPrior,
				priorTimestamp,
				effectiveFixture: remappedFirstP
					? "prior-A (B15 P preservation primitive; frozen ID retained)"
					: row.fixture,
			};
		},
		destroy() {
			try {
				if (acceptedId || case22 || accepted16)
					saveAcceptedEvidence(row.id, {
						sdk16: sdk16?.calls,
						case22Proof,
						row,
						events: observation.events,
						trace,
						checkpoints,
						witnesses,
						faultState,
						injectionCount: native ? saf.faultHits() : injectionCount,
						documents: saf.snapshot(),
						metadata: [...meta],
					});
			} finally {
				const ownedCustody = custody;
				try {
					if (case22 || accepted16)
						assert.equal(pendingCase22Calls, 0, "CLEANUP_CASE22_ACTUAL_CALL_STILL_PENDING");
					sdk16?.restore();
					ownedCustody?.restore();
				} finally {
					production.writer.setSnapshotWriterRuntime(null);
					saf.destroy();
					ownedCustody?.destroyAfterFixture();
					custody = null;
					meta.clear();
				}
				trace.length = 0;
				fixtureTrace.length = 0;
				staleTemp = null;
				if (case22 || accepted16)
					saveAcceptedEvidence(`${row.id}/cleanup`, {
						custodyRestored: ownedCustody !== null,
						custodyDestroyed: true,
						pendingActualCalls: pendingCase22Calls,
						pendingSdkCalls: sdk16?.pending() ?? 0,
						remainingDocuments: saf.documents.size,
						remainingMetadata: meta.size,
						remainingTrace: trace.length,
					});
			}
		},
	};
}
