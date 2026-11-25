// Composed R3 Settings + real flow + migrated SQLite. Only OS selection and
// driver fault/observation boundaries are controlled. No native navigation claim.
import { afterEach, beforeAll, beforeEach, describe, expect, jest, test } from "@jest/globals";

declare const R3_JEST_INITIALIZATION_BARRIER: unique symbol;

import { colors, platformConstants, spacing } from "@forgetfuldrinker/design-tokens";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo, ActivityIndicator, Platform, StyleSheet } from "react-native";
import { __control } from "../src/__mocks__/expo-router.ts";
import type { StoreRuntime } from "../src/data/connection.ts";
import { setStoreRuntime } from "../src/data/runtime-access.ts";
import type { RestoreFlow, RestoreFlowOptions } from "../src/services/backup/restore-flow.ts";
import {
	createR3Fixture,
	R3_COPY,
	R3_DATE,
	R3_FLAG,
	R3_NEW_ROWS,
	type R3Deferred,
	type R3Fixture,
	type R3FixtureOptions,
	r3Deferred,
	r3ExpectedRows,
} from "../src/services/backup/restore-outcomes-sqlite.test.helpers.ts";
import { serializeSnapshot } from "../src/services/backup/serializer.ts";
import { strings } from "../src/strings/en.ts";

// Bridge Jest's separate dynamic-import registry to the SAME existing real
// data module. No replacement implementation or final-outcome stub is supplied.
jest.unstable_mockModule("../src/data/restore-replace.ts", () =>
	jest.requireActual("../src/data/restore-replace.ts"),
);
jest.mock("../src/services/backup/restore-flow.ts", () => {
	const actual = jest.requireActual<typeof import("../src/services/backup/restore-flow.ts")>(
		"../src/services/backup/restore-flow.ts",
	);
	return {
		...actual,
		createRestoreFlow: (options: RestoreFlowOptions) =>
			mockBindFlow(actual.createRestoreFlow, options),
	};
});
jest.mock("../src/services/backup/platform.ts", () => ({
	createFolderPickerPort: () => ({ pickFolder: () => mockSetupPick() }),
	createFolderFilePort: jest.fn(),
}));
jest.mock("../src/services/backup/manual-export.ts", () => ({
	createManualExporter: () => ({ exportNow: () => mockExport() }),
	createAppCacheTemp: jest.fn(),
	shareSnapshotFileViaOS: jest.fn(),
}));

let mockBinding = false;
let mockFixture: R3Fixture | undefined;
let mockEscape = false;
let mockThrowAfterCommit = false;
let mockKnownCommitOutcome: string | undefined;
let mockSetterThrows = 0;
let mockStateAtSetterThrow: string | undefined;
let mockPickCount = 0;
let mockFileReads = 0;
let mockConfirmCount = 0;
const mockRuns = new Set<Promise<unknown>>();
const mockPageTokens = new Map<object, R3Deferred<void>>();
const mockTerminals: Promise<void>[] = [];
let mockTrackedSets = new WeakSet<Set<object>>();
let mockMount = 0;
const mockDeadMounts = new Set<number>();
const mockLateSets: unknown[] = [];
const mockExport = jest.fn(async () => "stay-calm" as const);
let mockSetupPick = async (): Promise<{ granted: false }> => ({ granted: false });

function mockTrack<T>(promise: Promise<T>): Promise<T> {
	mockRuns.add(promise);
	void promise.then(
		() => mockRuns.delete(promise),
		() => mockRuns.delete(promise),
	);
	return mockFixture!.joined(promise);
}

function mockBindFlow(
	factory: (options: RestoreFlowOptions) => RestoreFlow,
	options: RestoreFlowOptions,
): RestoreFlow {
	if (!mockBinding) return factory(options); // fixture's unused standalone flow
	const actual = factory({
		...options,
		pickFile: async () => {
			mockPickCount++;
			return await mockFixture!.options.pickFile!();
		},
		cleanupPickedCopy: async (uri) => {
			await mockFixture!.options.cleanupPickedCopy!(uri);
		},
		readFile: async (uri) => {
			mockFileReads++;
			const read = mockFixture!.options.readFile;
			if (!read) throw new Error("R3-READ-FIXTURE-NOT-BOUND");
			return await read(uri);
		},
	});
	return {
		...actual,
		pickAndValidate: () => mockTrack(actual.pickAndValidate()),
		confirmRestore: () =>
			mockTrack(
				(async () => {
					mockConfirmCount++;
					if (mockEscape) throw new Error("R3-UNCLASSIFIED-CALLER-ESCAPE");
					const result = await actual.confirmRestore();
					if (mockThrowAfterCommit) mockKnownCommitOutcome = result.outcome;
					return result;
				})(),
			),
	};
}

beforeAll(async () => {
	const dynamic = await import("../src/data/restore-replace.ts");
	const actual = jest.requireActual<typeof import("../src/data/restore-replace.ts")>(
		"../src/data/restore-replace.ts",
	);
	expect(dynamic.runRestoreReplace).toBe(actual.runRestoreReplace);
});

function resetOwnedState() {
	mockFixture = undefined;
	mockBinding = false;
	mockEscape = false;
	mockThrowAfterCommit = false;
	mockKnownCommitOutcome = undefined;
	mockSetterThrows = 0;
	mockStateAtSetterThrow = undefined;
	mockPickCount = 0;
	mockFileReads = 0;
	mockConfirmCount = 0;
	mockMount = 0;
	mockRuns.clear();
	mockPageTokens.clear();
	mockTerminals.length = 0;
	mockTrackedSets = new WeakSet();
	mockDeadMounts.clear();
	mockLateSets.length = 0;
	mockExport.mockClear();
	mockSetupPick = async () => ({ granted: false });
}

beforeEach(() => {
	resetOwnedState();
	__control.reset();
	// The RN preset supplies jest.fn(); spyOn reuses it and restoreAllMocks
	// does not clear its history. Each case owns only its own utterances.
	jest
		.spyOn(AccessibilityInfo, "announceForAccessibility")
		.mockClear()
		.mockImplementation(() => undefined);
	const React = require("react") as typeof import("react");
	const useState = React.useState;
	jest.spyOn(React, "useState").mockImplementation(((initial: unknown) => {
		const [value, set] = useState(initial);
		const owner = mockMount;
		return [
			value,
			(next: unknown) => {
				if (mockDeadMounts.has(owner)) mockLateSets.push(next);
				// The real confirm result has returned. Settings sets its committed
				// latch before this first setRestoreBusy(false); throw only ONCE,
				// allowing the catch's fallback setters and ownership release to run.
				if (mockThrowAfterCommit && mockKnownCommitOutcome !== undefined && next === false) {
					mockThrowAfterCommit = false;
					mockSetterThrows++;
					mockStateAtSetterThrow = mockFixture!.state();
					throw new Error("R3-KNOWN-COMMIT-STATE-SETTER-ESCAPE");
				}
				set(next);
			},
		];
	}) as typeof React.useState);
	const useRef = React.useRef;
	jest.spyOn(React, "useRef").mockImplementation(((initial: unknown) => {
		const ref = useRef(initial);
		if (initial instanceof Set && ref.current instanceof Set && !mockTrackedSets.has(ref.current)) {
			const owners = ref.current as Set<object>;
			mockTrackedSets.add(owners);
			const add = owners.add.bind(owners);
			const remove = owners.delete.bind(owners);
			owners.add = (token) => {
				const terminal = r3Deferred();
				mockPageTokens.set(token, terminal);
				mockTerminals.push(terminal.promise);
				return add(token);
			};
			owners.delete = (token) => {
				const removed = remove(token);
				mockPageTokens.get(token)?.resolve(undefined);
				mockPageTokens.delete(token);
				return removed;
			};
		}
		return ref;
	}) as typeof React.useRef);
});

afterEach(async () => {
	const errors: unknown[] = [];
	try {
		cleanup();
	} catch (error) {
		errors.push(error);
	}
	if (mockFixture) {
		for (const release of mockFixture.releases) {
			try {
				release();
			} catch (error) {
				errors.push(error);
			}
		}
		try {
			await Promise.allSettled([...mockRuns]);
			await Promise.all(mockTerminals);
			expect(mockPageTokens.size).toBe(0);
		} catch (error) {
			errors.push(error);
		}
		try {
			await mockFixture.cleanup();
			expect(mockFixture.cleanupState()).toEqual({
				closed: true,
				destroyed: true,
				pending: 0,
				intListener: false,
				termListener: false,
			});
		} catch (error) {
			errors.push(error);
		}
	}
	// Attempt every restoration even after a test assertion or cleanup fails.
	// Reset observations only after the pending work and cleanup assertions settle.
	for (const restore of [
		() => setStoreRuntime(null),
		() => jest.mocked(AccessibilityInfo.announceForAccessibility).mockReset(),
		() => jest.restoreAllMocks(),
		() => __control.reset(),
		() => resetOwnedState(),
	]) {
		try {
			restore();
		} catch (error) {
			errors.push(error);
		}
	}
	if (errors.length) throw new AggregateError(errors, "R3-SETTINGS-CLEANUP-FAILED");
});

function provision(options: R3FixtureOptions = {}) {
	mockFixture = createR3Fixture({ ...options, installSignals: false });
	mockBinding = true;
	setStoreRuntime({
		database: mockFixture.database,
		meta: mockFixture.meta,
		writeQueue: mockFixture.writeQueue,
		draft: mockFixture.options.draft,
	} as unknown as StoreRuntime);
	return mockFixture;
}

async function mount() {
	const owner = ++mockMount;
	const Settings = (require("./settings.tsx") as typeof import("./settings.tsx")).default;
	const view = render(<Settings />);
	await act(async () => {});
	return {
		...view,
		leave() {
			mockDeadMounts.add(owner);
			view.unmount();
		},
	};
}

async function press(label: string) {
	await act(async () => {
		fireEvent.press(screen.getByRole("button", { name: label }));
	});
}

async function settlePage() {
	await act(async () => {
		while (mockRuns.size || mockPageTokens.size) {
			await Promise.allSettled([...mockRuns]);
			await Promise.all(mockTerminals);
		}
	});
}

async function gate() {
	await press(strings.settingsRestoreCtaLabel);
	await settlePage();
	expect(screen.getByText(strings.settingsRestoreGateTitle)).toBeTruthy();
}

async function confirmed() {
	await gate();
	await press(strings.settingsRestoreGateConfirmLabel);
	await settlePage();
}

function utterances() {
	return jest.mocked(AccessibilityInfo.announceForAccessibility).mock.calls.map(([text]) => text);
}

function alwaysRestore() {
	const controls = screen.getAllByRole("button", { name: strings.settingsRestoreCtaLabel });
	expect(controls).toHaveLength(1);
	expect(controls[0]!.props.disabled).not.toBe(true);
	expect(controls[0]!.props.accessibilityState?.disabled).not.toBe(true);
	const style = StyleSheet.flatten(controls[0]!.props.style);
	expect(style.minHeight).toBeGreaterThanOrEqual(
		Platform.OS === "ios" ? platformConstants.tapTarget.minPt : platformConstants.tapTarget.minDp,
	);
	// Fixed slot holds space-sm and stays immediately before the About block.
	let ancestor = controls[0]!.parent;
	while (ancestor && StyleSheet.flatten(ancestor.props.style)?.marginTop !== spacing["space-sm"])
		ancestor = ancestor.parent;
	expect(ancestor).not.toBeNull();
	expect(screen.getByText(strings.settingsAboutPrivacyStatement)).toBeTruthy();
}

function unchanged(reason = strings.settingsRestoreFailureReason) {
	expect(screen.queryByText(strings.settingsRestoreFailureTitle)).not.toBeNull();
	expect(screen.getByText(reason)).toBeTruthy();
	expect(screen.getByText(strings.errorRestoreInvalidSentence)).toBeTruthy();
	expect(utterances()).toEqual([
		[strings.settingsRestoreFailureTitle, reason, strings.errorRestoreInvalidSentence].join(". "),
	]);
	expect(screen.queryByText(R3_COPY.settingsRestoreUnverifiedTitle)).toBeNull();
	expect(screen.queryByText(R3_COPY.settingsRestoreUnknownTitle)).toBeNull();
}

function uncertain(kind: "unverified" | "unknown") {
	const title =
		kind === "unverified"
			? R3_COPY.settingsRestoreUnverifiedTitle
			: R3_COPY.settingsRestoreUnknownTitle;
	const body =
		kind === "unverified"
			? R3_COPY.settingsRestoreUnverifiedBody
			: R3_COPY.settingsRestoreUnknownBody;
	expect(screen.queryByText(title)).not.toBeNull(); // first criterion-defining behavioral RED
	expect(screen.getByRole("header", { name: title })).toBeTruthy();
	expect(screen.getByText(body)).toBeTruthy();
	expect(
		screen.getAllByRole("button", { name: strings.settingsRestoreViewCatalogLabel }),
	).toHaveLength(1);
	expect(
		screen.getAllByRole("button", { name: strings.settingsRestoreTryAnotherLabel }),
	).toHaveLength(1);
	const catalog = screen.getByRole("button", { name: strings.settingsRestoreViewCatalogLabel });
	const retry = screen.getByRole("button", { name: strings.settingsRestoreTryAnotherLabel });
	expect(StyleSheet.flatten(catalog.props.style).backgroundColor).toBe(colors.accent);
	expect(StyleSheet.flatten(retry.props.style).backgroundColor).toBe(colors.bgSurface);
	for (const control of [catalog, retry]) {
		expect(control.props.accessibilityState?.disabled).not.toBe(true);
		expect(StyleSheet.flatten(control.props.style).minHeight).toBeGreaterThanOrEqual(
			Platform.OS === "ios" ? platformConstants.tapTarget.minPt : platformConstants.tapTarget.minDp,
		);
	}
	expect(utterances()).toEqual([`${title}. ${body}`]);
	for (const forbidden of [
		strings.errorRestoreInvalidSentence,
		strings.settingsRestoreFailureTitle,
		strings.settingsRestoreFailureReason,
		strings.settingsRestoreSuccessTitle,
		"2 entries restored",
		"Backup from 10 Sep 2026 at 09:00 UTC",
	]) {
		expect(screen.queryByText(forbidden)).toBeNull();
		expect(
			screen.queryAllByLabelText(new RegExp(forbidden.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))),
		).toHaveLength(0);
		expect(utterances().some((text) => text.includes(forbidden))).toBe(false);
	}
	expect(JSON.stringify(screen.toJSON())).not.toMatch(/ERR_[A-Z_]+/);
	expect(JSON.stringify(screen.toJSON())).not.toMatch(/\d+ entries restored|Backup from /);
	expect(screen.queryByText(strings.settingsBackupHeadline)).toBeNull();
	expect(screen.queryByRole("button", { name: strings.settingsExportCtaLabel })).toBeNull();
	alwaysRestore();
}

describe("R3-R01 picker/admission arms retain consent and bytes / R3-AC1 AC2", () => {
	for (const variant of [
		"invalid",
		"version",
		"canceled",
		"rejected",
		"pregate-count-fails",
	] as const) {
		test(`R3-R01/${variant}`, async () => {
			const f = provision();
			if (variant === "invalid") f.setText("{}");
			if (variant === "version")
				f.setText(
					JSON.stringify({ ...JSON.parse(serializeSnapshot(R3_NEW_ROWS, R3_DATE)), version: 999 }),
				);
			if (variant === "canceled") f.setPicker(async () => ({ canceled: true }));
			if (variant === "rejected")
				f.setPicker(async () => {
					throw new Error("R3-PICKER-REJECTED");
				});
			if (variant === "pregate-count-fails")
				jest.spyOn(f.database, "getAllAsync").mockRejectedValue(new Error("R3-PREGATE-COUNT"));
			await mount();
			expect(utterances()).toEqual([]);
			f.metaEvents.length = 0;
			await press(strings.settingsRestoreCtaLabel);
			await settlePage();
			if (variant === "canceled" || variant === "rejected") {
				expect(mockFileReads).toBe(0);
				expect(utterances()).toEqual([]);
				expect(screen.queryByText(strings.settingsRestoreFailureTitle)).toBeNull();
			} else
				unchanged(
					variant === "version"
						? strings.settingsRestoreFailureVersionReason
						: strings.settingsRestoreFailureReason,
				);
			expect(f.trace).toEqual([]);
			expect(f.writerRequests).toEqual([]);
			expect(f.metaEvents).toEqual([]);
			expect(f.state()).toBe(f.before);
			expect(mockConfirmCount).toBe(0);
			alwaysRestore();
		});
	}
});

describe("R3-R02 frozen gate/success/cancel / R3-AC2 AC5", () => {
	for (const count of [0, 2]) {
		test(`R3-R02/verified-n${count}`, async () => {
			const f = provision({ rows: count ? R3_NEW_ROWS : [] });
			await mount();
			await gate();
			expect(f.trace).toEqual([]);
			expect(f.writerRequests).toEqual([]);
			expect(
				screen.getByText(
					`This will replace your current record (2 entries) with ${count} entries from 10 Sep 2026 at 09:00 UTC. Any unsaved log draft will be discarded.`,
				),
			).toBeTruthy();
			expect(screen.getByRole("button", { name: "Cancel" })).toBeTruthy();
			expect(utterances()).toEqual([]);
			alwaysRestore();
			await press(strings.settingsRestoreGateConfirmLabel);
			await settlePage();
			expect(screen.getByText("✓ Record restored")).toBeTruthy();
			expect(screen.getByText(`${count} entries restored`)).toBeTruthy();
			expect(screen.getByText("Backup from 10 Sep 2026 at 09:00 UTC")).toBeTruthy();
			expect(utterances()).toEqual([
				`✓ Record restored. ${count} entries restored. Backup from 10 Sep 2026 at 09:00 UTC`,
			]);
			expect(JSON.parse(JSON.stringify(f.rows()))).toEqual(
				r3ExpectedRows(count ? R3_NEW_ROWS : []),
			);
			alwaysRestore();
			await press(strings.settingsRestoreViewCatalogLabel);
			expect(__control.calls).toEqual([{ method: "push", args: ["/(tabs)/catalog"] }]);
		});
	}
	test("R3-R02/gate-Cancel-is-silent-zero-write", async () => {
		const f = provision();
		await mount();
		await gate();
		await press(strings.settingsRestoreGateCancelLabel);
		expect(screen.queryByText(strings.settingsRestoreGateTitle)).toBeNull();
		expect(f.state()).toBe(f.before);
		expect(f.trace).toEqual([]);
		expect(f.writerRequests).toEqual([]);
		expect(mockConfirmCount).toBe(0);
		expect(utterances()).toEqual([]);
		alwaysRestore();
	});
});

describe("R3-R03 proved precommit failure / R3-AC1", () => {
	for (const fault of [
		{ point: "begin", when: "before" },
		{ point: "entries-delete", when: "after" },
	] as const) {
		test(`R3-R03/${fault.point}-${fault.when}`, async () => {
			const f = provision({ fault });
			await mount();
			await confirmed();
			unchanged();
			expect(f.state()).toBe(f.before);
			expect(f.counts().faultFired).toBe(1);
			expect(f.trace.filter((row) => row.point === "rollback")).toHaveLength(
				fault.point === "begin" ? 0 : 1,
			);
			if (fault.point === "begin") expect(f.statusObservations).toEqual([false]);
		});
	}
});

describe("R3-R04 resolved COMMIT gets applied-but-unverified copy / R3-AC1 AC5", () => {
	for (const variant of ["throws", "larger", "smaller", "discard"] as const) {
		test(`R3-R04/${variant}`, async () => {
			const f = provision(variant === "discard" ? { discardThrows: true } : { proof: variant });
			await mount();
			await confirmed();
			uncertain("unverified");
			expect(JSON.parse(JSON.stringify(f.rows()))).toEqual(r3ExpectedRows(R3_NEW_ROWS));
			expect(f.trace.find((row) => row.point === "commit")?.applied).toBe(true);
			expect(f.trace.some((row) => row.point === "rollback")).toBe(false);
			expect(f.writerRequests).toHaveLength(1);
		});
	}
});

describe("R3-R05 uncertain COMMIT/rollback/caller escape / R3-AC1 AC5", () => {
	for (const variant of [
		"commit-before",
		"commit-after",
		"rollback-before",
		"rollback-after",
		"escape",
	] as const) {
		test(`R3-R05/${variant}`, async () => {
			const options: R3FixtureOptions = variant.startsWith("commit")
				? { fault: { point: "commit", when: variant === "commit-before" ? "before" : "after" } }
				: variant.startsWith("rollback")
					? {
							fault: { point: "insert-last", when: "after" },
							rollbackFault: variant === "rollback-before" ? "before" : "after",
						}
					: {};
			const f = provision(options);
			mockEscape = variant === "escape";
			await mount();
			await confirmed();
			uncertain("unknown");
			if (variant === "commit-after")
				expect(JSON.parse(JSON.stringify(f.rows()))).toEqual(r3ExpectedRows(R3_NEW_ROWS));
			if (variant === "commit-before" || variant === "rollback-after")
				expect(f.state()).toBe(f.before);
			if (variant === "rollback-before") expect(f.db.isTransaction).toBe(true);
			if (variant === "escape") expect(f.trace).toEqual([]);
		});
	}
});

describe("R3-R08 known COMMIT survives post-latch setter escape / R3-AC1 AC5", () => {
	for (const outcome of ["committed-verified", "committed-unverified"] as const) {
		const caseName = `R3-R08/${outcome}-post-latch-setter-throw-keeps-committed-record-and-actions`;
		for (const action of ["retry", "catalog"] as const) {
			test(`${caseName}${action === "catalog" ? "-catalog" : ""}`, async () => {
				const f = provision(outcome === "committed-unverified" ? { proof: "throws" } : {});
				await mount();
				await gate();
				expect(f.trace).toEqual([]);
				mockThrowAfterCommit = true;
				await press(strings.settingsRestoreGateConfirmLabel);
				await settlePage();
				expect(mockKnownCommitOutcome).toBe(outcome);
				expect(mockSetterThrows).toBe(1);
				expect(mockThrowAfterCommit).toBe(false);
				expect(f.trace.filter((row) => row.point === "commit" && row.applied)).toHaveLength(1);
				expect(f.trace.some((row) => row.point === "rollback")).toBe(false);
				expect(f.db.isTransaction).toBe(false);
				expect(f.state()).toBe(mockStateAtSetterThrow);
				expect(JSON.parse(JSON.stringify(f.rows()))).toEqual(r3ExpectedRows(R3_NEW_ROWS));
				expect(f.db.prepare("SELECT COUNT(*) AS n FROM draft").get()?.n).toBe(0);
				expect(f.metaRows().some((row) => row.key === R3_FLAG)).toBe(false);
				// Pins title AND body, exactly one composed polite-channel utterance,
				// no unchanged reassurance, unknown outcome, success or invented count.
				uncertain("unverified");
				expect(screen.queryByText(R3_COPY.settingsRestoreUnknownTitle)).toBeNull();
				expect(utterances()).toHaveLength(1);
				expect(mockPageTokens.size).toBe(0);
				expect(f.writerRequests).toHaveLength(1);
				const committedState = f.state();
				const sqlCount = f.trace.length;
				// Catalog clears the panel before routing. Exercise each mutually
				// exclusive recovery action from its own real post-latch outcome.
				if (action === "catalog") {
					await press(strings.settingsRestoreViewCatalogLabel);
					expect(__control.calls).toEqual([{ method: "push", args: ["/(tabs)/catalog"] }]);
					expect(f.state()).toBe(committedState);
					expect(f.trace).toHaveLength(sqlCount);
					expect(mockPickCount).toBe(1);
					expect(mockConfirmCount).toBe(1);
					expect(utterances()).toHaveLength(1);
					expect(
						screen.queryByRole("button", { name: strings.settingsRestoreTryAnotherLabel }),
					).toBeNull();
					return;
				}
				expect(__control.calls).toEqual([]);
				// Retry must reopen the picker and gate before a second real replace.
				f.setProof("actual");
				f.setText(serializeSnapshot([], R3_DATE, { [R3_FLAG]: "1" }));
				await press(strings.settingsRestoreTryAnotherLabel);
				await settlePage();
				expect(mockPickCount).toBe(2);
				expect(mockConfirmCount).toBe(1);
				expect(f.trace).toHaveLength(sqlCount);
				expect(f.state()).toBe(committedState);
				expect(screen.getByText(strings.settingsRestoreGateTitle)).toBeTruthy();
				expect(utterances()).toEqual([
					`${R3_COPY.settingsRestoreUnverifiedTitle}. ${R3_COPY.settingsRestoreUnverifiedBody}`,
				]);
				await press(strings.settingsRestoreGateConfirmLabel);
				await settlePage();
				expect(mockConfirmCount).toBe(2);
				expect(mockSetterThrows).toBe(1);
				expect(f.rows()).toEqual([]);
				expect(f.db.prepare("SELECT value FROM meta WHERE key = ?").get(R3_FLAG)?.value).toBe("1");
				expect(f.trace.filter((row) => row.point === "commit" && row.applied)).toHaveLength(2);
				expect(screen.getByText(strings.settingsRestoreSuccessTitle)).toBeTruthy();
				expect(screen.getByText("0 entries restored")).toBeTruthy();
				expect(mockPageTokens.size).toBe(0);
			});
		}
	}
});

describe("R3-R06 entry/lock/lifetime preservation / R3-AC2 AC5", () => {
	for (const state of [
		"A",
		"B",
		"E",
		"gate",
		"success",
		"invalid",
		"unverified",
		"unknown",
	] as const) {
		test(`R3-R06/always-enabled-${state}`, async () => {
			const f = provision(
				state === "unverified"
					? { proof: "throws" }
					: state === "unknown"
						? { fault: { point: "commit", when: "after" } }
						: {},
			);
			if (state === "B") {
				await f.meta.set(
					"backup_folder_reference",
					JSON.stringify({
						platform: "android-saf",
						uri: "content://r3.synthetic/tree/backup",
						displayName: "R3 synthetic",
					}),
				);
				await f.meta.set("backup_last_timestamp", R3_DATE);
			}
			const held = r3Deferred<{ granted: false }>();
			f.releases.add(() => held.resolve({ granted: false }));
			if (state === "E") mockSetupPick = () => held.promise;
			await mount();
			if (state === "E") await press(strings.settingsBackupChooseFolderCta);
			if (state === "gate") await gate();
			if (state === "invalid") {
				f.setText("{}");
				await press(strings.settingsRestoreCtaLabel);
				await settlePage();
			}
			if (state === "success" || state === "unverified" || state === "unknown") await confirmed();
			if (state === "B") expect(screen.getByText(strings.settingsBackupStatusTitle)).toBeTruthy();
			if (state === "unverified" || state === "unknown") uncertain(state);
			alwaysRestore();
		});
	}
	for (const outcome of ["unverified", "unknown"] as const) {
		for (const variant of ["unmount", "superseded-mount"] as const) {
			test(`R3-R06/${outcome}-${variant}-no-obsolete-display-announcement-or-picker`, async () => {
				const f = provision(
					outcome === "unverified"
						? { proof: "throws" }
						: { fault: { point: "commit", when: "after" } },
				);
				const view = await mount();
				await gate();
				const held = f.hold(outcome === "unverified" ? "proof" : "commit");
				await press(strings.settingsRestoreGateConfirmLabel);
				await held.entered;
				await press(strings.settingsRestoreCtaLabel); // queue exactly one pending re-pick
				expect(mockPickCount).toBe(1);
				view.leave();
				if (variant === "superseded-mount") await mount();
				held.release();
				await settlePage();
				expect(mockLateSets).toEqual([]);
				expect(utterances()).toEqual([]);
				expect(mockPickCount).toBe(1);
				expect(mockPageTokens.size).toBe(0);
				expect(f.trace.find((row) => row.point === "commit")?.applied).toBe(
					true,
					"authorized work still settles",
				);
			});
		}
	}
	test("R3-R06/busy-restore-queues-one-picker-keeps-spinner-and-owner-lock", async () => {
		const f = provision();
		await mount();
		await gate();
		const held = f.hold("commit");
		await press(strings.settingsRestoreGateConfirmLabel);
		await held.entered;
		const setup = jest.fn(mockSetupPick);
		mockSetupPick = setup;
		await press(strings.settingsExportCtaLabel);
		await press(strings.settingsBackupChooseFolderCta);
		expect(mockExport).not.toHaveBeenCalled();
		expect(setup).not.toHaveBeenCalled();
		await press(strings.settingsRestoreCtaLabel);
		await press(strings.settingsRestoreCtaLabel);
		alwaysRestore();
		expect(screen.UNSAFE_getAllByType(ActivityIndicator)).toHaveLength(1);
		expect(mockPickCount).toBe(1);
		expect(mockPageTokens.size).toBe(1);
		held.release();
		await settlePage();
		expect(mockPickCount).toBe(2);
		expect(mockConfirmCount).toBe(1);
		expect(screen.getByText(strings.settingsRestoreGateTitle)).toBeTruthy();
		expect(mockPageTokens.size).toBe(0);
	});
	test("R3-R06/queued-change-before-restore-releases-only-current-owner", async () => {
		const f = provision();
		await f.meta.set(
			"backup_folder_reference",
			JSON.stringify({
				platform: "android-saf",
				uri: "content://r3.synthetic/tree/backup",
				displayName: "R3 synthetic",
			}),
		);
		await f.meta.set("backup_last_timestamp", R3_DATE);
		await mount();
		await gate();
		const held = f.hold("commit");
		await press(strings.settingsRestoreGateConfirmLabel);
		await held.entered;
		const order: string[] = [];
		mockSetupPick = async () => {
			order.push("change");
			return { granted: false };
		};
		f.setPicker(async () => {
			order.push("restore");
			return { canceled: true };
		});
		await press(strings.settingsBackupChangeFolderLabel);
		await press(strings.settingsRestoreCtaLabel);
		expect(order).toEqual([]);
		expect(mockPageTokens.size).toBe(1);
		held.release();
		await settlePage();
		expect(order).toEqual(["change", "restore"]);
		expect(mockConfirmCount).toBe(1);
		expect(mockPickCount).toBe(2);
		expect(mockPageTokens.size).toBe(0);
	});
});

describe("R3-R07 existing recovery actions, consent and About / R3-AC2 AC5", () => {
	for (const kind of ["unverified", "unknown"] as const) {
		for (const action of ["catalog", "retry", "back"] as const) {
			test(`R3-R07/${kind}-${action}`, async () => {
				const f = provision(
					kind === "unverified"
						? { proof: "throws" }
						: { fault: { point: "commit", when: "after" } },
				);
				const view = await mount();
				await confirmed();
				uncertain(kind);
				const oldAnnouncements = [...utterances()];
				const oldSql = f.trace.length;
				if (action === "catalog") {
					await press(strings.settingsRestoreViewCatalogLabel);
					expect(__control.calls).toEqual([{ method: "push", args: ["/(tabs)/catalog"] }]);
				} else if (action === "retry") {
					// End the first attempt's proof fault before the fresh gate count read.
					f.setProof("actual");
					f.setText(serializeSnapshot([], R3_DATE, { [R3_FLAG]: "1" }));
					await press(strings.settingsRestoreTryAnotherLabel);
					await settlePage();
					expect(mockPickCount).toBe(2);
					expect(mockConfirmCount).toBe(1);
					expect(screen.getByText(strings.settingsRestoreGateTitle)).toBeTruthy();
					expect(f.trace.length).toBe(oldSql, "fresh gate has not replayed replacement");
					await press(strings.settingsRestoreGateCancelLabel);
				} else {
					fireEvent.press(screen.getByTestId("drill-in-header-exit"));
					expect(__control.calls).toEqual([{ method: "back", args: [] }]);
				}
				const Settings = (require("./settings.tsx") as typeof import("./settings.tsx")).default;
				view.rerender(<Settings />);
				expect(utterances()).toEqual(oldAnnouncements);
				expect(f.trace.length).toBe(oldSql);
			});
		}
		test(`R3-R07/${kind}-retry-picker-cancel-is-silent-no-replay`, async () => {
			const f = provision(
				kind === "unverified" ? { proof: "throws" } : { fault: { point: "commit", when: "after" } },
			);
			await mount();
			await confirmed();
			uncertain(kind);
			const old = [...utterances()];
			const sql = f.trace.length;
			f.setPicker(async () => ({ canceled: true }));
			await press(strings.settingsRestoreTryAnotherLabel);
			await settlePage();
			expect(mockPickCount).toBe(2);
			expect(mockConfirmCount).toBe(1);
			expect(f.trace.length).toBe(sql);
			expect(utterances()).toEqual(old);
			alwaysRestore();
		});
	}
});
