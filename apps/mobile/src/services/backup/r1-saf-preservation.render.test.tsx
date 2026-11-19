import assert from "node:assert/strict";
import { afterEach, describe, jest, test } from "@jest/globals";
import {
	R1_F,
	R1_P,
	R1_REFERENCE,
	R1_T,
	R1_TIMES,
	r1Bytes,
	r1Entries,
} from "./r1-atdd-fixtures.ts";
import {
	loadR1Production,
	makeR1Saf,
	type R1Fault,
	type R1FaultVariant,
} from "./r1-saf-native.test-helper.ts";
import { validateSnapshotFile } from "./restore-decisions.ts";

const live: Array<ReturnType<typeof makeR1Saf>> = [];
afterEach(() => {
	for (const saf of live.splice(0)) saf.destroy();
	jest.resetModules();
	jest.dontMock("expo-file-system");
	jest.dontMock("expo-file-system/legacy");
	jest.dontMock("react-native");
	jest.restoreAllMocks();
});

function scenario(prior: boolean) {
	const saf = makeR1Saf(prior ? [{ name: R1_F, bytes: r1Bytes("A") }] : []);
	live.push(saf);
	const production = loadR1Production(saf);
	const meta = new Map<string, string>();
	const ports = {
		filePort: production.platform.createFolderFilePort(R1_REFERENCE),
		readEntries: async () => r1Entries("B"),
		readRecordMeta: async () => ({ milestone_backup_suggestion_dismissed: "1" }),
		serialize: production.serializer.serializeSnapshot,
		clock: () => R1_TIMES.B,
		meta: {
			get: async (key: string) => meta.get(key) ?? null,
			set: async (key: string, value: string) => {
				meta.set(key, value);
			},
		},
	};
	return { saf, production, ports, meta };
}

async function completeSurvivors(s: ReturnType<typeof scenario>, expected: string) {
	// Fresh production module/adapter; only native documents and meta survive.
	s.saf.reopen();
	const fresh = loadR1Production(s.saf);
	const port = fresh.platform.createFolderFilePort(R1_REFERENCE);
	const census = s.saf.snapshot();
	const candidates = census.filter(
		(doc) => doc.bytes === expected && validateSnapshotFile(doc.bytes).ok,
	);
	for (const doc of candidates) {
		// Name+URI inventory is separate: duplicate names are never evidence of
		// two independent generations. Exact native identity/bytes also checked.
		assert.equal(s.saf.documents.get(doc.uri)?.bytes, expected);
		if (census.filter((other) => other.name === doc.name).length === 1) {
			assert.equal(await port.read(doc.name), expected);
		}
	}
	return {
		count: candidates.length,
		census: census.map((doc) => ({
			name: doc.name,
			uri: doc.uri,
			bytes: Buffer.byteLength(doc.bytes, "utf8"),
			valid: validateSnapshotFile(doc.bytes).ok,
			equalsExpected: doc.bytes === expected,
		})),
	};
}

async function preservation(prior: boolean, fault: R1Fault, id: string) {
	const s = scenario(prior);
	s.saf.arm(fault);
	const result = await s.production.atomicity.runSnapshotWrite(s.ports, {
		folderReference: R1_REFERENCE,
	});
	const hits = s.saf.faultHits();
	const expected = r1Bytes(prior ? "A" : "B");
	const retained = await completeSurvivors(s, expected);
	assert.equal(
		retained.count > 0,
		true,
		`${id}: expected complete provider-resident ${prior ? "A" : "first staged B"}; received ${JSON.stringify(retained.census)}`,
	);
	assert.equal(hits, 1, `${id}: native fault must execute exactly once`);
	assert.equal(result.status, "failed", `${id}: ordinary rejection cannot report committed`);
	assert.equal(s.meta.has("backup_last_timestamp"), false, `${id}: no success timestamp`);
	if (result.status === "failed")
		assert.match(result.cause, /R1-native\//, `${id}: original native failure retained`);
}

describe("R1 actual Android SAF + production runSnapshotWrite original RED", () => {
	test("R1-RED-01 / BI-B10,B15 / R1-AC1,AC3: final create rejects after deleting A", async () => {
		await preservation(true, { op: "create", name: R1_F, variant: "reject-before" }, "R1-RED-01");
	});
	test("R1-RED-02 / BI-B11,B15 / R1-AC1,AC3: partial final write cannot erase A", async () => {
		await preservation(
			true,
			{ op: "write", name: R1_F, variant: "partial-then-throw" },
			"R1-RED-02",
		);
	});
	test("R1-RED-03 / BI-B06,B11,B15 / R1-AC1,AC3,AC5: first complete T survives partial final", async () => {
		await preservation(
			false,
			{ op: "write", name: R1_F, variant: "partial-then-throw" },
			"R1-RED-03",
		);
	});
});

const primitiveVariants: R1FaultVariant[] = [
	"reject-before",
	"effect-then-throw",
	"cut-before",
	"cut-after",
];
const faultSites = [
	{ bi: "B09", op: "delete" as const, name: R1_F },
	{ bi: "B10", op: "create" as const, name: R1_F },
	{ bi: "B11", op: "write" as const, name: R1_F },
] as const;
describe("R1 final-mutation faults inspect actual complete generations after fresh runtime", () => {
	for (const site of faultSites) {
		const special: R1FaultVariant[] =
			site.op === "write"
				? ["partial-then-throw", "close-then-throw"]
				: site.op === "create"
					? ["empty-then-throw"]
					: [];
		for (const variant of [...primitiveVariants, ...special]) {
			const id = `R1-${site.bi}/${site.op}-F/${variant}/prior-A`;
			test(`${id} / R1-AC1,AC3`, async () => {
				await preservation(true, { ...site, variant }, id);
			});
		}
	}
});

describe("R1 source/staging faults leave original A intact and preserve primary cause", () => {
	for (const site of [
		{ bi: "B07", op: "create" as const, name: R1_T },
		{ bi: "B08", op: "write" as const, name: R1_T },
		{ bi: "B15", op: "read" as const, name: R1_T },
	]) {
		const specials: R1FaultVariant[] =
			site.op === "write"
				? ["partial-then-throw", "close-then-throw"]
				: site.op === "create"
					? ["empty-then-throw"]
					: [];
		for (const variant of [...primitiveVariants, ...specials]) {
			const id = `R1-${site.bi}/${site.op}-T/${variant}/prior-A`;
			test(`${id} / R1-AC1,AC3`, async () => {
				await preservation(true, { ...site, variant }, id);
			});
		}
	}
});

describe("R1 retained-generation ledger acceptance at existing production seams", () => {
	test("R1-B21/A-B-C/normal / R1-AC1,AC2,AC3,AC4: fresh runtime retains P=B after C", async () => {
		const s = scenario(false);
		for (const generation of ["A", "B", "C"] as const) {
			const fresh = loadR1Production(s.saf);
			await fresh.atomicity.runSnapshotWrite(
				{
					...s.ports,
					filePort: fresh.platform.createFolderFilePort(R1_REFERENCE),
					readEntries: async () => r1Entries(generation),
					clock: () => R1_TIMES[generation],
				},
				{ folderReference: R1_REFERENCE },
			);
		}
		const previous = s.saf.snapshot().filter((doc) => doc.name === R1_P);
		assert.equal(
			previous.some((doc) => doc.bytes === r1Bytes("B") && validateSnapshotFile(doc.bytes).ok),
			true,
			"expected independent complete previous B after A→B→fresh-runtime C; received no matching P=B",
		);
		assert.equal(s.saf.snapshot().find((doc) => doc.name === R1_F)?.bytes, r1Bytes("C"));
		const rows = [...s.meta.entries()].filter(([key]) =>
			key.startsWith("backup_replacement_journal:"),
		);
		assert.equal(rows.length, 1, "completed ownership ledger must survive runtime loss");
	});
	test("R1-B12/verify-final/normal / R1-AC1,AC3: final readback is observed before timestamp", async () => {
		const s = scenario(true);
		await s.production.atomicity.runSnapshotWrite(s.ports, { folderReference: R1_REFERENCE });
		assert.equal(
			s.saf.events.some((event) => event.op === "read" && event.name === R1_F),
			true,
			"expected fresh complete final readback before established success; received zero final reads",
		);
	});
});
