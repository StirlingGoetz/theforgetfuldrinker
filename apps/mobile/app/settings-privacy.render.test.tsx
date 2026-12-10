import { existsSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, jest, test } from "@jest/globals";

declare const R5_JEST_INITIALIZATION_BARRIER: unique symbol;

import { platformConstants, spacing, typeScale } from "@forgetfuldrinker/design-tokens";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react-native";
import type { ComponentType } from "react";
import {
	AccessibilityInfo,
	ActivityIndicator,
	Linking,
	Platform,
	StyleSheet,
	Text,
	View,
} from "react-native";
import { __control } from "../src/__mocks__/expo-router.ts";
import { getStoreRuntime, setStoreRuntime } from "../src/data/runtime-access.ts";
import {
	createR3Fixture,
	type R3Fixture,
	r3Deferred,
} from "../src/services/backup/restore-outcomes-sqlite.test.helpers.ts";
import { strings } from "../src/strings/en.ts";
import { ABOUT, CONTACT, PRIVACY_LINK } from "../src/strings/privacy-policy.test.helpers.ts";
import { backupFolderReference } from "../src/test-fixtures/backup-folder-reference.ts";
import Settings from "./settings.tsx";

// Control only outward OS/service invocations. Entries/draft/meta use actual migrated SQLite.
jest.mock("../src/services/backup/platform.ts", () => ({
	createFolderPickerPort: () => ({ pickFolder: () => mockPicker() }),
	createFolderFilePort: jest.fn(),
}));
jest.mock("../src/services/backup/manual-export.ts", () => ({
	createManualExporter: () => ({ exportNow: mockExport }),
	createAppCacheTemp: jest.fn(),
	shareSnapshotFileViaOS: jest.fn(),
}));
jest.mock("../src/services/backup/restore-flow.ts", () => ({
	createRestoreFlow: () => ({
		pickAndValidate: mockRestorePick,
		confirmRestore: mockRestoreConfirm,
		releaseHeld: jest.fn(),
		restoreFailureCount: () => 0,
	}),
}));

let fixture: R3Fixture | undefined;
let mockPicker = async (): Promise<{ granted: false }> => ({ granted: false });
const mockExport = jest.fn(async () => "stay-calm" as const);
const mockRestorePick = jest.fn(async (): Promise<unknown> => ({ outcome: "canceled" }));
const mockRestoreConfirm = jest.fn(
	async (): Promise<unknown> => ({ outcome: "committed-verified", restoredCount: 2 }),
);
const releases: Array<() => void> = [];

beforeEach(() => {
	jest.clearAllMocks();
	__control.reset();
	mockPicker = async () => ({ granted: false });
	mockRestorePick.mockResolvedValue({ outcome: "canceled" });
	jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
	jest.spyOn(Linking, "canOpenURL").mockResolvedValue(true);
	jest.spyOn(AccessibilityInfo, "announceForAccessibility").mockImplementation(() => undefined);
});
async function cleanupSettingsPrivacy(rendererCleanup = cleanup) {
	const errors: unknown[] = [];
	const attempt = async (step: () => unknown) => {
		try {
			await step();
		} catch (error) {
			errors.push(error);
		}
	};
	await attempt(rendererCleanup);
	// Clear ownership before invoking callbacks; one throwing release cannot skip another.
	const pendingReleases = releases.splice(0);
	for (const release of pendingReleases) await attempt(release);
	await attempt(() => act(async () => {}));
	const owned = fixture;
	if (owned) {
		await attempt(() => owned.cleanup());
		await attempt(() =>
			expect(owned.cleanupState()).toEqual({
				closed: true,
				destroyed: true,
				pending: 0,
				intListener: false,
				termListener: false,
			}),
		);
	}
	fixture = undefined;
	await attempt(() => setStoreRuntime(null));
	await attempt(() => __control.reset());
	await attempt(() => jest.restoreAllMocks());
	if (errors.length) throw new AggregateError(errors, "R5-SQLITE/MOCK-CLEANUP-FAILED");
}
afterEach(() => cleanupSettingsPrivacy());

async function mount(state = "A") {
	fixture = createR3Fixture({ installSignals: true });
	if (state === "B") {
		await fixture.meta.set(
			"backup_folder_reference",
			JSON.stringify(backupFolderReference({ displayName: "Synthetic folder" })),
		);
		await fixture.meta.set("backup_last_timestamp", "2026-09-20T12:00:00.000Z");
	}
	setStoreRuntime({
		database: fixture.database,
		meta: fixture.meta,
		writeQueue: fixture.writeQueue,
		draft: fixture.options.draft,
	} as never);
	const view = render(
		<View testID="r5-settings-stack">
			<Settings key="settings" />
		</View>,
	);
	await act(async () => {});
	if (state === "E") {
		const held = r3Deferred<{ granted: false }>();
		mockPicker = () => held.promise;
		releases.push(() => held.resolve({ granted: false }));
		await press("button", strings.settingsBackupChooseFolderCta);
		expect(screen.UNSAFE_queryAllByType(ActivityIndicator).length).toBeGreaterThan(0);
	} else if (!["A", "B"].includes(state)) {
		mockRestorePick.mockResolvedValue(
			state === "invalid"
				? { outcome: "invalid", reasonKey: "settingsRestoreFailureReason" }
				: {
						outcome: "gate",
						currentCount: 2,
						fileCount: 2,
						backupDate: "2026-09-20T12:00:00.000Z",
					},
		);
		await press("button", strings.settingsRestoreCtaLabel);
		if (!["gate", "invalid"].includes(state)) {
			mockRestoreConfirm.mockResolvedValue(
				state === "verified"
					? { outcome: "committed-verified", restoredCount: 2 }
					: { outcome: state === "unverified" ? "committed-unverified" : "outcome-unknown" },
			);
			await press("button", strings.settingsRestoreGateConfirmLabel);
		}
	}
	const expectedPanel = (
		{
			gate: strings.settingsRestoreGateTitle,
			verified: strings.settingsRestoreSuccessTitle,
			invalid: strings.settingsRestoreFailureTitle,
			unverified: strings.settingsRestoreUnverifiedTitle,
			unknown: strings.settingsRestoreUnknownTitle,
		} as Record<string, string>
	)[state];
	if (expectedPanel) expect(screen.getByText(expectedPanel)).toBeTruthy();
	return view;
}
async function press(role: "button" | "link", name: string) {
	await act(async () => {
		fireEvent.press(screen.getByRole(role, { name }));
	});
}
function exactMail(count: number) {
	const calls = jest.mocked(Linking.openURL).mock.calls;
	expect(calls.length).toBe(count);
	// Literal equality, symbolic failure: no address bytes in Jest diagnostics.
	expect(calls.every((args) => args.length === 1 && args[0] === `mailto:${CONTACT}`)).toBe(true);
	expect(jest.mocked(Linking.canOpenURL).mock.calls.length).toBe(0);
}

describe("R5 Settings privacy access and stateless feedback", () => {
	test("R5-P06 cleanup fault: throwing renderer still releases every held deferred and reports named RED", async () => {
		await mount("E");
		const owned = fixture!;
		const marker = { cleanupProof: () => true };
		const originalMarker = marker.cleanupProof;
		jest.spyOn(marker, "cleanupProof");
		const held = r3Deferred<void>();
		let settled = false;
		const settlement = held.promise.then(() => {
			settled = true;
		});
		let laterRelease = false;
		releases.push(() => {
			held.resolve();
			throw new Error("R5-RELEASE-FAULT");
		});
		releases.push(() => {
			laterRelease = true;
		});
		try {
			let failure: unknown;
			try {
				await cleanupSettingsPrivacy(() => {
					cleanup();
					throw new Error("R5-RENDERER-CLEANUP-FAULT");
				});
			} catch (error) {
				failure = error;
			}
			expect(failure).toBeInstanceOf(AggregateError);
			expect((failure as AggregateError).message).toBe("R5-SQLITE/MOCK-CLEANUP-FAILED");
			expect((failure as AggregateError).errors.map((e: Error) => e.message)).toEqual([
				"R5-RENDERER-CLEANUP-FAULT",
				"R5-RELEASE-FAULT",
			]);
			expect(settled).toBe(true);
			expect(laterRelease).toBe(true);
			expect(releases).toHaveLength(0);
			expect(fixture).toBeUndefined();
			expect(owned.cleanupState()).toEqual({
				closed: true,
				destroyed: true,
				pending: 0,
				intListener: false,
				termListener: false,
			});
			expect(__control.calls).toEqual([]);
			expect(marker.cleanupProof).toBe(originalMarker);
			expect(getStoreRuntime()).toBeNull();
		} finally {
			// The deliberate RED probe must restore even the pre-fix leaking path.
			held.resolve();
			const remaining = releases.splice(0);
			const cleanupErrors: unknown[] = [];
			for (const release of remaining) {
				try {
					release();
				} catch (error) {
					// Only the deliberate release fault is expected on a pre-fix replay.
					if (!(error instanceof Error) || error.message !== "R5-RELEASE-FAULT")
						cleanupErrors.push(error);
				}
			}
			await settlement;
			try {
				await cleanupSettingsPrivacy();
			} catch (error) {
				cleanupErrors.push(error);
			}
			expect(cleanupErrors.length ? "R5-FAULT-PROBE-CLEANUP-FAILED" : "clean").toBe("clean");
		}
	});

	test("R5-P05 exact CONTACT-1 recipient-only single handoff (placeholder RED)", async () => {
		await mount();
		await press("link", "Send feedback →");
		exactMail(1);
	});
	for (const state of ["A", "B", "E", "gate", "verified", "invalid", "unverified", "unknown"]) {
		test(`R5-P01/P05/P11/P12 ${state}: one summary, merged live policy link and exact feedback`, async () => {
			await mount(state);
			expect(screen.queryAllByText(ABOUT)).toHaveLength(1);
			const link = screen.getByRole("link", { name: PRIVACY_LINK });
			expect(link.props.testID).toBe("settings-about-privacy-link");
			expect(link.props.accessible).toBe(true);
			expect(link.props.accessibilityState?.disabled ?? false).toBe(false);
			const minimum =
				Platform.OS === "ios"
					? platformConstants.tapTarget.minPt
					: platformConstants.tapTarget.minDp;
			const style = StyleSheet.flatten(link.props.style);
			expect(style.minHeight).toBeGreaterThanOrEqual(minimum);
			expect(style.minWidth).toBeGreaterThanOrEqual(minimum);
			const text = link.findByType(Text);
			expect(text.props.accessible).toBe(false);
			expect(StyleSheet.flatten(text.props.style)).toEqual(
				expect.objectContaining({ fontSize: typeScale["text-sm"], fontWeight: "500" }),
			);
			expect(__control.calls).toEqual([]);
			await press("link", PRIVACY_LINK);
			expect(__control.calls).toEqual([{ method: "push", args: ["/privacy"] }]);
			const notices = screen.getByRole("link", { name: strings.settingsAboutNoticesLink });
			expect(notices.props.testID).toBe("settings-about-notices-link");
			await press("link", strings.settingsAboutNoticesLink);
			expect(__control.calls).toEqual([
				{ method: "push", args: ["/privacy"] },
				{ method: "push", args: ["/notices"] },
			]);
			await press("link", "Send feedback →");
			exactMail(1);
		});
	}
	for (const outcome of ["pending", "resolved", "rejected", "no-handler", "OS-return"]) {
		test(`R5-P06 ${outcome}: actual record/draft intact, silent and next distinct tap live`, async () => {
			const view = await mount();
			const before = fixture!.state();
			const counts = fixture!.counts();
			const requests = fixture!.writerRequests.length;
			const events = fixture!.metaEvents.length;
			const tree = view.toJSON();
			const databaseReads = jest.spyOn(fixture!.database, "getAllAsync");
			const held = r3Deferred();
			releases.push(() => held.resolve());
			const open = jest.mocked(Linking.openURL);
			if (outcome === "pending") open.mockReturnValue(held.promise);
			else if (outcome === "rejected" || outcome === "no-handler")
				open.mockRejectedValue(new Error("R5 synthetic unavailable composer"));
			jest.mocked(AccessibilityInfo.announceForAccessibility).mockClear();
			await press("link", "Send feedback →");
			if (outcome === "OS-return") {
				await act(async () => {
					__control.focus(null);
				});
				await act(async () => {
					__control.focus("root");
				});
			}
			expect(open).toHaveBeenCalledTimes(1);
			expect(fixture!.state()).toBe(before);
			expect(fixture!.counts()).toEqual(counts);
			expect(fixture!.metaEvents).toHaveLength(events);
			expect(fixture!.writerRequests).toHaveLength(requests);
			expect(view.toJSON()).toEqual(tree);
			expect(__control.calls).toEqual([]);
			expect(AccessibilityInfo.announceForAccessibility).not.toHaveBeenCalled();
			expect(mockExport).not.toHaveBeenCalled();
			expect(mockRestorePick).not.toHaveBeenCalled();
			await press("link", "Send feedback →");
			expect(open.mock.calls.length).toBe(2);
			expect(fixture!.state()).toBe(before);
			expect(fixture!.counts()).toEqual(counts);
			expect(fixture!.metaEvents).toHaveLength(events);
			expect(fixture!.writerRequests).toHaveLength(requests);
			expect(databaseReads).not.toHaveBeenCalled();
			expect(view.toJSON()).toEqual(tree);
			expect(__control.calls).toEqual([]);
			expect(AccessibilityInfo.announceForAccessibility).not.toHaveBeenCalled();
			exactMail(2);
		});
	}
	test("R5-P11 preserves heading roles, State B omitted heading and two-sided rhythm", async () => {
		await mount("B");
		expect(screen.queryByRole("header", { name: strings.settingsBackupSectionLabel })).toBeNull();
		for (const name of [strings.settingsExportSectionLabel, "ABOUT"]) {
			const heading = screen.getByRole("header", { name });
			expect(StyleSheet.flatten(heading.props.style)).toEqual(
				expect.objectContaining({
					marginTop: spacing["space-sm"],
					marginBottom: spacing["space-xs"],
				}),
			);
		}
		expect(StyleSheet.flatten(screen.getByTestId("settings-about-separator").props.style)).toEqual(
			expect.objectContaining({
				marginTop: spacing["space-2xl"],
				marginBottom: spacing["space-md"],
			}),
		);
	});
	test("R5-P12 policy back returns once to held Settings with actual record/draft and no operations", async () => {
		const view = await mount("B");
		const tree = view.toJSON();
		const before = fixture!.state();
		await press("link", PRIVACY_LINK);
		expect(__control.calls).toEqual([{ method: "push", args: ["/privacy"] }]);
		let Privacy: ComponentType | undefined;
		if (existsSync(join(__dirname, "privacy.tsx")))
			Privacy = jest.requireActual<{ default: ComponentType }>("./privacy.tsx").default;
		expect(typeof Privacy).toBe("function");
		const Policy = Privacy!;
		// Keep one mounted stack root: RNTL queries retain their initial root instance.
		await view.updateAsync(
			<View testID="r5-settings-stack">
				<Settings key="settings" />
				<View key="privacy" testID="r5-policy-frame">
					<Policy />
				</View>
			</View>,
		);
		const frames = screen.queryAllByTestId("r5-policy-frame");
		expect(frames.length).toBe(1);
		const backs = within(frames[0]!).queryAllByRole("button", { name: strings.backActionLabel });
		expect(backs.length).toBe(1);
		await act(async () => {
			fireEvent.press(backs[0]!);
		});
		expect(__control.calls).toEqual([
			{ method: "push", args: ["/privacy"] },
			{ method: "back", args: [] },
		]);
		// Keep one mounted stack root: RNTL queries retain their initial root instance.
		await view.updateAsync(
			<View testID="r5-settings-stack">
				<Settings key="settings" />
			</View>,
		);
		await act(async () => {});
		expect(view.toJSON()).toEqual(tree);
		expect(fixture!.state()).toBe(before);
		expect(fixture!.writerRequests).toHaveLength(0);
		expect(mockExport).not.toHaveBeenCalled();
		expect(mockRestorePick).not.toHaveBeenCalled();
		expect(jest.mocked(Linking.openURL).mock.calls.length).toBe(0);
		expect(AccessibilityInfo.announceForAccessibility).not.toHaveBeenCalled();
	});
});
