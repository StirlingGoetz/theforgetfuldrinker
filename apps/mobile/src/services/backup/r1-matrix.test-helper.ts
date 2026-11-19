// Acceptance driver, not a replacement implementation: every operation goes
// through the current production adapter, ownership guard, queue and pipeline.
import assert from "node:assert/strict";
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

function nativeSite(site: string): { op: R1NativeEvent["op"]; name: string } | null {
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
	const first = /first/.test(row.fixture) || row.bi === "BI-B06";
	const saf = makeR1MatrixSaf(first ? [] : [{ name: R1_F, bytes: r1Bytes("A") }]);
	const meta = new Map<string, string>();
	const trace: Trace[] = [];
	const foreign: R1Document[] = [];
	let production = loadR1Production(saf);
	let generation: Generation = "B";
	let expectedPrior: string | null = first ? null : r1Bytes("A");
	let injectionCount = 0;
	let siteObserved = false;
	let offline = false;
	let active = false;
	const site = row.site ?? "";
	const native = nativeSite(site);
	const journalRows = () =>
		[...meta.entries()].filter(([key]) => key.startsWith("backup_replacement_journal:"));
	const error = () => new Error(`R1-matrix/${row.id}`);
	const metadataMatch = (key: string, value: string | null, read: boolean) => {
		if (!active) return false;
		if (/^(setup|change|auto)-/.test(site)) {
			const suffix = site.split("-").at(-1);
			const keys: Record<string, string> = {
				ref: "backup_folder_reference",
				flag: "backup_auto_configured",
				time: "backup_last_timestamp",
			};
			return !read && key === keys[suffix ?? ""];
		}
		if (!key.startsWith("backup_replacement_journal:")) return false;
		if (site === "journal-read" || site === "reopen-ledger-read") return read;
		const phase = journalPhase(site);
		const wantsRead = /readback/.test(site);
		return phase !== null && phaseOf(value) === phase && wantsRead === read;
	};
	const mutateMetadata = (
		key: string,
		value: string | null,
		read: boolean,
		stage: "before" | "after",
	) => {
		if (offline) throw new Error("R1-matrix/discarded-runtime");
		if (!metadataMatch(key, value, read)) return;
		siteObserved = true;
		if (row.variant === "normal" || injectionCount !== 0) return;
		if (
			(stage === "before" && /(?:reject|cut)-before/.test(row.variant)) ||
			(stage === "after" && /effect-then-throw|cut-after/.test(row.variant))
		) {
			injectionCount++;
			if (/cut-/.test(row.variant)) offline = true;
			throw error();
		}
	};
	const bookkeeping = {
		async get(key: string) {
			const value = meta.get(key) ?? null;
			mutateMetadata(key, value, true, "before");
			mutateMetadata(key, value, true, "after");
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
	const fresh = () => {
		offline = false;
		saf.reopen();
		production = loadR1Production(saf);
	};
	const rememberForeign = (name: string, bytes = `synthetic foreign original: ${name}`) => {
		const doc = saf.seed({ name, bytes });
		foreign.push({ ...doc });
	};
	return {
		async arrange() {
			if (
				row.bi === "BI-B21" ||
				row.bi === "BI-B03" ||
				/completed|carried|owned-A/.test(row.fixture)
			) {
				saf.documents.clear();
				generation = "A";
				await write();
				fresh();
				if (row.bi === "BI-B21" || row.bi === "BI-B03") {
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
			if (/foreign|unowned|same-name-new-uri|changed-bytes/.test(row.fixture)) {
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
				meta.set(
					"backup_replacement_journal:invalid-fixture",
					JSON.stringify({
						version: -1,
						phase: "completed",
						uri: "content://foreign.synthetic/never-follow",
					}),
				);
			}
			if (/missing-ledger|lost-ledger/.test(row.fixture))
				for (const [key] of journalRows()) meta.delete(key);
			trace.length = 0;
			saf.events.length = 0;
			saf.createdBytes.length = 0;
			saf.observe((event, documents) => {
				trace.push({ event, documents, journal: journalRows().map(([, value]) => value) });
				if (native && event.op === native.op && event.name === native.name) siteObserved = true;
			});
			if (native && row.variant !== "normal")
				saf.arm({ ...native, variant: row.variant as R1FaultVariant });
			active = true;
		},
		async exercise() {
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
			if (expectedPrior === null && saf.createdBytes.includes(r1Bytes(generation)))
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
			const finalDeletes = trace.filter(
				({ event }) => event.op === "delete" && event.name === R1_F && event.stage === "before",
			);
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
			if (resultStatus === "committed") {
				assert.equal(
					complete(r1Bytes(generation)),
					true,
					`${row.id}: committed exact compatible final bytes`,
				);
				assert.equal(journalRows().length, 1, `${row.id}: completed F/P ownership ledger retained`);
			} else if (!/cancel|refus/.test(resultStatus ?? "")) {
				assert.notEqual(
					meta.get("backup_last_timestamp"),
					R1_TIMES[generation],
					`${row.id}: no false success timestamp`,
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
			fresh();
			const before = meta.get("backup_last_timestamp");
			await production.ownership.verifySnapshotTargetOwnership(ports().filePort);
			assert.equal(
				meta.get("backup_last_timestamp"),
				before,
				`${row.id}: classification/recovery alone cannot refresh time`,
			);
		},
		destroy() {
			production.writer.setSnapshotWriterRuntime(null);
			saf.destroy();
			meta.clear();
			trace.length = 0;
		},
	};
}
