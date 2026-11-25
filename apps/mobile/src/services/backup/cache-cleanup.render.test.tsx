import {
	afterAll,
	afterEach,
	beforeAll,
	beforeEach,
	describe,
	expect,
	jest,
	test,
} from "@jest/globals";

declare const R4_JEST_INITIALIZATION_BARRIER: unique symbol;

import { TextDecoder as ExpoTextDecoder } from "expo/src/winter/TextDecoder";
import { CacheBoundaryFile, copiedAsset, sdk, sdkModule } from "./cache-cleanup.test.helpers.ts";
import {
	createAppCacheTemp,
	createManualExporter,
	type ExportSheetAction,
} from "./manual-export.ts";
import {
	deferred,
	exportFixture,
	flushR4,
	R4_COPY,
	R4_DATE,
	R4_EXPORT,
	r4Teardown,
	restoreFixture,
} from "./restore-cache-cleanup.test.helpers.ts";
import { createRestoreFlow } from "./restore-flow.ts";

jest.mock("expo-file-system", () =>
	jest
		.requireActual<typeof import("./cache-cleanup.test.helpers.ts")>(
			"./cache-cleanup.test.helpers.ts",
		)
		.sdkModule(),
);
jest.mock("expo-document-picker", () => ({
	getDocumentAsync: jest.fn(async () =>
		jest
			.requireActual<typeof import("./cache-cleanup.test.helpers.ts")>(
				"./cache-cleanup.test.helpers.ts",
			)
			.copiedAsset(),
	),
}));
jest.unstable_mockModule("expo-file-system", () => sdkModule());
const mockPicker = jest.fn<() => Promise<unknown>>(async () => copiedAsset());
jest.unstable_mockModule("expo-document-picker", () => ({ getDocumentAsync: mockPicker }));

// These proofs run before any product call: a swallowed dynamic import failure
// cannot count as an invalid-file/cleanup pass.
beforeAll(async () => {
	const fs = await import("expo-file-system");
	const picker = await import("expo-document-picker");
	expect(fs.File).toBe(CacheBoundaryFile);
	expect(picker.getDocumentAsync).toBe(mockPicker);
});
const originalDecoder = Object.getOwnPropertyDescriptor(globalThis, "TextDecoder");
let owned: ReturnType<typeof restoreFixture> | ReturnType<typeof exportFixture>;
beforeEach(() => {
	mockPicker.mockReset().mockImplementation(async () => copiedAsset());
	owned = restoreFixture();
	sdk.reset(owned);
	Object.defineProperty(globalThis, "TextDecoder", {
		configurable: true,
		writable: true,
		value: ExpoTextDecoder,
	});
});
afterEach(async () => {
	try {
		await owned.destroy();
	} finally {
		sdk.destroy();
		jest.restoreAllMocks();
		if (originalDecoder) Object.defineProperty(globalThis, "TextDecoder", originalDecoder);
		else Reflect.deleteProperty(globalThis, "TextDecoder");
	}
	expect(owned.pending.size).toBe(0);
	expect(owned.files.size).toBe(0);
	expect(sdk.live).toBe(0);
});
afterAll(() => {
	expect(r4Teardown.destroyed).toBe(r4Teardown.created);
	console.log(
		`R4-SDK-TEARDOWN clean fixtures=${r4Teardown.destroyed} pending=0 retained=0 handles=0`,
	);
});
function actualRestore() {
	const f = owned as ReturnType<typeof restoreFixture>;
	delete f.options.pickFile;
	delete f.options.readFile;
	delete f.options.cleanupPickedCopy;
	return createRestoreFlow(f.options);
}
const gate = { outcome: "gate", currentCount: 2, fileCount: 0, backupDate: R4_DATE };

describe("R4 deferred SDK production bindings", () => {
	test("T01: explicit copied selection, exact URI, read-only consumption and deletion", async () => {
		const flow = actualRestore();
		expect(await owned.track(flow.pickAndValidate())).toEqual(gate);
		owned.foreignIntact();
		expect(owned.events).toContain("open:r");
		expect(mockPicker).toHaveBeenCalledTimes(1);
		expect(mockPicker).toHaveBeenCalledWith(
			expect.objectContaining({ copyToCacheDirectory: true }),
		);
		expect(owned.events.filter((event) => event.startsWith("delete:"))).toEqual([
			`delete:${R4_COPY}`,
		]);
		expect(owned.files.has(R4_COPY)).toBe(false);
		expect(flow.restoreFailureCount()).toBe(0);
	});
	for (const point of ["valid", "invalid", "read", "close", "size", "open"] as const) {
		test(`T02/${point}: actual bounded reader closes before cleanup, no phantom close`, async () => {
			if (point === "invalid") owned.files.set(R4_COPY, "not json");
			sdk.readFault = point === "read";
			sdk.closeFault = point === "close";
			sdk.sizeFault = point === "size";
			sdk.openFault = point === "open";
			const flow = actualRestore();
			const result = await owned.track(flow.pickAndValidate());
			expect(result.outcome).toBe(point === "valid" ? "gate" : "invalid");
			owned.foreignIntact();
			expect(mockPicker).toHaveBeenCalledTimes(1);
			expect(owned.events).toContain(`construct:${R4_COPY}`);
			expect(sdk.closes).toBe(point === "size" || point === "open" ? 0 : 1);
			const deletes = owned.events.filter((event) => event.startsWith("delete:"));
			expect(deletes).toEqual([`delete:${R4_COPY}`]);
			if (sdk.closes)
				expect(owned.events.indexOf("close")).toBeLessThan(
					owned.events.indexOf(`delete:${R4_COPY}`),
				);
		});
	}
	for (const point of ["canceled", "rejected", "missing", "empty", "blank"] as const) {
		test(`T01/${point}: no returned usable copied URI grants no deletion`, async () => {
			mockPicker.mockImplementation(async () => {
				if (point === "rejected") throw new Error("R4-PICKER");
				if (point === "canceled") return { canceled: true, assets: null };
				return {
					canceled: false,
					assets: point === "missing" ? [] : [{ uri: point === "blank" ? " \t " : "" }],
				};
			});
			const flow = actualRestore();
			const outcome = await owned.track(flow.pickAndValidate());
			owned.foreignIntact();
			expect(outcome).toEqual({ outcome: "canceled" });
			expect(owned.events).toEqual([]);
			expect(flow.restoreFailureCount()).toBe(0);
		});
	}
	for (const point of ["valid", "invalid", "missing-copy"] as const) {
		test(`T04/${point}: native delete failure is counted once without masking outcome`, async () => {
			const f = owned as ReturnType<typeof restoreFixture>;
			if (point === "invalid") f.files.set(R4_COPY, "not json");
			sdk.deleteFault = true;
			if (point === "missing-copy")
				f.options.readCurrentCount = async () => {
					f.files.delete(R4_COPY);
					sdk.deleteFault = false;
					return 2;
				};
			const flow = actualRestore();
			expect((await owned.track(flow.pickAndValidate())).outcome).toBe(
				point === "invalid" ? "invalid" : "gate",
			);
			owned.foreignIntact();
			expect({
				attempts: owned.events.filter((e) => e.startsWith("delete:")),
				count: flow.restoreFailureCount(),
			}).toEqual({ attempts: [`delete:${R4_COPY}`], count: 1 });
		});
	}
	test("T03: actual app cache File.write creates partial bytes then throws", async () => {
		await owned.destroy();
		owned = exportFixture();
		sdk.reset(owned);
		sdk.writeFault = true;
		const f = owned as ReturnType<typeof exportFixture>;
		f.options.cacheTemp = createAppCacheTemp();
		const exporter = createManualExporter(f.options);
		expect(await owned.track(exporter.exportNow())).toBe("stay-calm");
		owned.foreignIntact();
		expect(f.shares()).toBe(0);
		expect(owned.events.filter((e) => e.startsWith("delete:"))).toEqual([`delete:${R4_EXPORT}`]);
		expect(owned.files.has(R4_EXPORT)).toBe(false);
		expect(exporter.exportFailureCount()).toBe(1);
	});
	for (const action of ["sharedAction", "dismissedAction", "rejected", "unknown"] as const) {
		test(`T05/${action}: share settlement precedes native cleanup fault; original outcome`, async () => {
			await owned.destroy();
			owned = exportFixture();
			sdk.reset(owned);
			sdk.deleteFault = true;
			const f = owned as ReturnType<typeof exportFixture>;
			f.options.cacheTemp = createAppCacheTemp();
			const sheet = deferred<ExportSheetAction>();
			const entered = deferred<void>();
			owned.releases.push(() => sheet.resolve("dismissedAction"));
			f.options.share = async () => {
				entered.resolve();
				try {
					return await sheet.promise;
				} finally {
					owned.events.push("sheet:settled");
				}
			};
			const exporter = createManualExporter(f.options);
			const run = owned.track(exporter.exportNow());
			await entered.promise;
			await flushR4();
			expect(owned.events.filter((e) => e.startsWith("delete:"))).toEqual([]);
			if (action === "rejected") sheet.reject(new Error("R4-SHEET"));
			else sheet.resolve(action as ExportSheetAction);
			expect(await run).toBe(action === "sharedAction" ? "show-transient" : "stay-calm");
			owned.foreignIntact();
			expect(owned.events.indexOf(`delete:${R4_EXPORT}`)).toBeGreaterThan(
				owned.events.indexOf("sheet:settled"),
			);
			expect(exporter.exportFailureCount()).toBe(action === "sharedAction" ? 1 : 2);
		});
	}
	test("T04/import: known deferred filesystem import rejection preserves gate and counts cleanup", async () => {
		const f = owned as ReturnType<typeof restoreFixture>;
		delete f.options.cleanupPickedCopy; // injected reader; only cleanup loads this SDK
		jest.resetModules();
		jest.unstable_mockModule("expo-file-system", () => {
			throw new Error("R4-EXPECTED-CLEANUP-IMPORT");
		});
		try {
			// Prove the deliberate fault itself; an accidental loader failure cannot pass.
			await expect(import("expo-file-system")).rejects.toThrow("R4-EXPECTED-CLEANUP-IMPORT");
			const flow = createRestoreFlow(f.options);
			expect(await owned.track(flow.pickAndValidate())).toEqual(gate);
			owned.foreignIntact();
			expect(flow.restoreFailureCount()).toBe(1);
		} finally {
			jest.unstable_mockModule("expo-file-system", () => sdkModule());
			jest.resetModules();
		}
	});
});
