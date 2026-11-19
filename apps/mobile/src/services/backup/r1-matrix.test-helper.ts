// Acceptance driver, not a replacement implementation: every operation goes
// through the current production adapter, ownership guard, queue and pipeline.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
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
import { makeR1MatrixSaf } from "./r1-matrix-native.test-helper.ts";
import {
	loadR1Production,
	type R1Document,
	type R1FaultVariant,
	type R1NativeEvent,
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

function assertRecoveryGeneration(
	id: string,
	documents: R1Document[],
	expected: { retained: string[]; selected: string | null },
) {
	for (const bytes of expected.retained)
		assert.ok(
			documents.some((doc) => doc.bytes === bytes && validateSnapshotFile(doc.bytes).ok),
			`${id}: post-reopen exact complete recoverable generation must survive`,
		);
	if (expected.selected !== null)
		assert.ok(
			documents.some(
				(doc) =>
					doc.name === R1_F &&
					doc.bytes === expected.selected &&
					validateSnapshotFile(doc.bytes).ok,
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
	let recoveryExpectation: { retained: string[]; selected: string | null } | null = null;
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
			return value;
		},
		async set(key: string, value: string) {
			mutateMetadata(key, value, false, "before");
			meta.set(key, value);
			mutateMetadata(key, value, false, "after");
		},
	};
	const ports = () => ({
		filePort: production.platform.createFolderFilePort(R1_REFERENCE),
		meta: bookkeeping,
		readEntries: async () => r1Entries(generation),
		readRecordMeta: async () => ({ milestone_backup_suggestion_dismissed: "1" }),
		serialize: production.serializer.serializeSnapshot,
		clock: () => R1_TIMES[generation],
	});
	const write = () =>
		production.writer
			.getSnapshotWriterRuntime()
			.enqueue(ports(), { folderReference: R1_REFERENCE });
	const recoverOnly = async () => {
		const context = await production.context.resolveReplacementContext(ports());
		const replacement = new production.replacement.SnapshotReplacement(
			ports().filePort.snapshotDocuments!,
			context,
		);
		await replacement.recover();
	};
	const fresh = () => {
		nativeCutBase = saf.durableCuts.length;
		offline = false;
		saf.setUnavailable(false);
		saf.onPrimitiveFailure(null);
		saf.reopen();
		production = loadR1Production(saf);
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
		async reopenAndRetry() {
			active = false;
			const retained = new Set<string>();
			if (expectedPrior !== null) retained.add(expectedPrior);
			if (
				expectedPrior === null &&
				(firstStagedKnown || saf.createdBytes.includes(r1Bytes(generation)))
			)
				retained.add(r1Bytes(generation));
			const beforeRecovery = saf.snapshot();
			const completeFinal = beforeRecovery.find(
				(doc) =>
					doc.name === R1_F &&
					validateSnapshotFile(doc.bytes).ok &&
					!foreign.some((f) => f.uri === doc.uri),
			);
			if (completeFinal) retained.add(completeFinal.bytes);
			const orphans = [
				...new Set(
					beforeRecovery
						.filter((doc) => [R1_P, R1_T].includes(doc.name) && validateSnapshotFile(doc.bytes).ok)
						.map((doc) => doc.bytes),
				),
			];
			const selected =
				completeFinal?.bytes ??
				expectedPrior ??
				(retained.has(r1Bytes(generation))
					? r1Bytes(generation)
					: journalRows().length === 0 && orphans.length === 1
						? orphans[0]!
						: null);
			// Persisted cut evidence is retained by inspect(); the new runtime can use metadata again.
			const cutCount = saf.durableCuts.length;
			fresh();
			const before = meta.get("backup_last_timestamp");
			const configuration = [
				meta.get("backup_folder_reference"),
				meta.get("backup_auto_configured"),
			];
			await production.ownership.verifySnapshotTargetOwnership(ports().filePort);
			let recovered = false;
			try {
				await recoverOnly();
				recovered = true;
			} catch {
				/* Refusal/uncertainty is retained, never relabeled success. */
			}
			recoveryExpectation = { retained: [...retained], selected: recovered ? selected : null };
			assertRecoveryGeneration(row.id, saf.snapshot(), recoveryExpectation);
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
				if (!persisted) {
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
					!!(finalBefore || empty || (sourceBefore && ledger?.phase !== "completed"));
				const survivor = finalBefore?.bytes ?? sourceBefore?.bytes ?? null;
				const result = await write();
				assert.equal(
					result.status,
					eligible ? "committed" : "failed",
					`${row.id}: explicit later retry result from independent durable-state classification`,
				);
				assertRecoveryGeneration(row.id, saf.snapshot(), {
					retained: survivor === null ? [] : [survivor],
					selected: eligible ? r1Bytes(generation) : null,
				});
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
			}
		},
		proveRecoveryOraclePlant(variant: "delete" | "corrupt") {
			assert.ok(
				recoveryExpectation && recoveryExpectation.retained.length > 0,
				"plant needs an actual recovered generation",
			);
			const before = saf.snapshot();
			const metadata = [...meta];
			const target = recoveryExpectation.retained[0]!;
			try {
				for (const [uri, doc] of saf.documents) {
					if (doc.bytes !== target) continue;
					if (variant === "delete") saf.documents.delete(uri);
					else doc.bytes = "{synthetic corrupted recovery generation";
				}
				assert.throws(
					() => assertRecoveryGeneration(row.id, saf.snapshot(), recoveryExpectation!),
					/post-reopen exact complete recoverable generation/,
				);
			} finally {
				saf.documents.clear();
				for (const doc of before) saf.documents.set(doc.uri, { ...doc });
				assert.deepEqual(
					saf.snapshot(),
					before,
					"negative plant restores exact provider bytes on every exit",
				);
				assert.deepEqual([...meta], metadata, "negative plant never mutates metadata");
			}
		},
		inspect() {
			return {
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
			production.writer.setSnapshotWriterRuntime(null);
			saf.destroy();
			meta.clear();
			trace.length = 0;
			fixtureTrace.length = 0;
			staleTemp = null;
		},
	};
}
