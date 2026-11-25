// R4 test-owned resources only. No native files, devices, timers or shared runtime.
import assert from "node:assert/strict";
import { SNAPSHOT_FINAL_FILE_NAME } from "./atomicity.ts";
import type { ManualExporterOptions } from "./manual-export.ts";
import { validateSnapshotFile } from "./restore-decisions.ts";
import type { RestoreFlowOptions } from "./restore-flow.ts";
import { serializeSnapshot } from "./serializer.ts";

export const R4_DATE = "2026-11-19T12:00:00.000Z";
export const R4_COPY = "file:///app-cache/DocumentPicker/r4%20picked.json";
export const R4_ORIGINAL = "content://provider/documents/forgetful-drinker.json";
export const R4_USER = "file:///user/forgetful-drinker.json";
export const R4_OTHER = "file:///app-cache/other.json";
export const R4_TEXT = serializeSnapshot([], R4_DATE);
export const R4_EXPORT = `file:///app-cache/${SNAPSHOT_FINAL_FILE_NAME}`;

export function deferred<T>() {
	let resolve!: (value: T | PromiseLike<T>) => void;
	let reject!: (reason: unknown) => void;
	const promise = new Promise<T>((yes, no) => {
		resolve = yes;
		reject = no;
	});
	return { promise, resolve, reject };
}

export async function flushR4(): Promise<void> {
	for (let i = 0; i < 20; i++) await Promise.resolve();
}

export const r4Teardown = { created: 0, destroyed: 0 };

function resources() {
	r4Teardown.created++;
	const files = new Map([
		[R4_COPY, R4_TEXT],
		[R4_ORIGINAL, "provider-original"],
		[R4_USER, "user-destination"],
		[R4_OTHER, "foreign-cache"],
	]);
	const pending = new Set<Promise<unknown>>();
	const releases: (() => void)[] = [];
	const events: string[] = [];
	let destroyed = false;
	return {
		files,
		pending,
		releases,
		events,
		track<T>(promise: Promise<T>): Promise<T> {
			pending.add(promise);
			void promise.then(
				() => pending.delete(promise),
				() => pending.delete(promise),
			);
			return promise;
		},
		foreignIntact() {
			assert.deepEqual(
				[files.get(R4_ORIGINAL), files.get(R4_USER), files.get(R4_OTHER)],
				["provider-original", "user-destination", "foreign-cache"],
				"R4-FOREIGN-UNCHANGED",
			);
		},
		async destroy() {
			if (destroyed) return;
			for (const release of releases.splice(0)) release();
			await Promise.allSettled([...pending]);
			files.clear();
			events.length = 0;
			assert.equal(pending.size, 0, "R4-TEARDOWN-PENDING-WORK");
			assert.equal(files.size, 0, "R4-TEARDOWN-RETAINED-FIXTURE");
			destroyed = true;
			r4Teardown.destroyed++;
		},
	};
}

// An intersection makes the intended additive seam executable against the old
// adapter. RED comes from observed behavior, never a missing type/export.
export type R4RestoreOptions = RestoreFlowOptions & {
	cleanupPickedCopy?: (uri: string) => Promise<void>;
};

export function restoreFixture() {
	const owned = resources();
	const mutations: string[] = [];
	const failMutation = async () => {
		mutations.push("unexpected");
		throw new Error("R4-NO-WRITES");
	};
	const options: R4RestoreOptions = {
		pickFile: async () => ({ canceled: false, uri: R4_COPY }),
		readFile: async (uri) => {
			owned.events.push(`read:${uri}`);
			const text = owned.files.get(uri);
			if (text === undefined) throw new Error("R4-MISSING-COPY");
			return text;
		},
		cleanupPickedCopy: async (uri) => {
			owned.events.push(`delete:${uri}`);
			if (!owned.files.delete(uri)) throw new Error("R4-MISSING-COPY");
		},
		validate: validateSnapshotFile,
		readCurrentCount: async () => {
			owned.events.push("count");
			return 2;
		},
		readEntries: async () => {
			await failMutation();
			return [];
		},
		createFilePort: () => ({
			write: failMutation,
			read: async () => "",
			delete: failMutation,
			exists: async () => false,
			rename: failMutation,
		}),
		writeQueue: { enqueue: async (job) => await job() },
		database: { runAsync: failMutation },
		meta: { get: async () => null, set: failMutation, delete: failMutation },
		draft: {
			discardDraft: () => {
				mutations.push("discard");
			},
		},
		readFolderConfigured: async () => false,
		clock: () => R4_DATE,
	};
	return { ...owned, options, mutations };
}

export function exportFixture() {
	const owned = resources();
	let shares = 0;
	const failures: unknown[] = [];
	const options: ManualExporterOptions = {
		readEntries: async () => [],
		readRecordMeta: async () => ({}),
		serialize: serializeSnapshot,
		writeQueue: { enqueue: async (job) => await job() },
		clock: () => R4_DATE,
		cacheTemp: {
			write: async (name, bytes) => {
				owned.events.push(`write:${name}`);
				owned.files.set(R4_EXPORT, bytes);
				return R4_EXPORT;
			},
			delete: async (name) => {
				owned.events.push(`delete:${name}`);
				assert.equal(name, SNAPSHOT_FINAL_FILE_NAME, "R4-EXACT-EXPORT-NAME");
				owned.files.delete(R4_EXPORT);
			},
		},
		share: async () => {
			shares++;
			return "sharedAction";
		},
		onExportFailure: (error) => {
			failures.push(error);
		},
	};
	return { ...owned, options, failures, shares: () => shares };
}
