import { afterEach, beforeAll, beforeEach, expect, jest, test } from "@jest/globals";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Platform } from "react-native";
import { __control } from "../src/__mocks__/expo-router.ts";
import { setStoreRuntime } from "../src/data/runtime-access.ts";
import { SNAPSHOT_FINAL_FILE_NAME } from "../src/services/backup/atomicity.ts";
import { strings } from "../src/strings/en.ts";
import Settings from "./settings.tsx";

// Keep the real exporter, serializer and deferred share binding; inject the runtime
// FIFO, store and OS/cache boundaries. Void settlement carries no save receipt.
jest.mock("../src/services/backup/platform.ts", () => ({
	createFolderPickerPort: () => ({ pickFolder: async () => ({ granted: false }) }),
	createFolderFilePort: jest.fn(),
}));
jest.mock("../src/services/backup/manual-export.ts", () => ({
	...jest.requireActual<typeof import("../src/services/backup/manual-export.ts")>(
		"../src/services/backup/manual-export.ts",
	),
	createAppCacheTemp: () => ({
		write: async (name: string, text: string) => {
			mockCache.set(name, text);
			return `file:///cache/${name}`;
		},
		delete: async (name: string) => {
			mockDeletes.push(name);
			mockCache.delete(name);
		},
	}),
}));
const mockShare = jest.fn<() => Promise<void>>();
jest.unstable_mockModule("expo-sharing", () => ({ shareAsync: mockShare }));
const mockCache = new Map<string, string>();
const mockDeletes: string[] = [];
let settle: (() => void) | undefined;
let reject: ((error: Error) => void) | undefined;
const metaSet = jest.fn();
const read = jest.fn(async () => []);
const enqueue = jest.fn(async (job: () => Promise<unknown>) => job());

beforeAll(async () => {
	const sharing = await import("expo-sharing");
	expect(sharing.shareAsync).toBe(mockShare);
});
beforeEach(() => {
	jest.clearAllMocks();
	jest.replaceProperty(Platform, "OS", "android");
	__control.reset();
	mockCache.clear();
	mockDeletes.length = 0;
	const pending = new Promise<void>((resolve, fail) => {
		settle = resolve;
		reject = fail;
	});
	mockShare.mockImplementation(() => pending);
	setStoreRuntime({
		database: { getAllAsync: read },
		meta: { get: async () => null, set: metaSet },
		writeQueue: { enqueue },
		draft: {},
	} as never);
	jest.spyOn(AccessibilityInfo, "announceForAccessibility").mockImplementation(() => undefined);
});
afterEach(async () => {
	const errors: unknown[] = [];
	const attempt = async (step: () => unknown) => {
		try {
			await step();
		} catch (error) {
			errors.push(error);
		}
	};
	await attempt(cleanup);
	await attempt(() =>
		act(async () => {
			settle?.();
		}),
	);
	await attempt(() => expect(mockCache.size).toBe(0));
	settle = undefined;
	reject = undefined;
	await attempt(() => setStoreRuntime(null));
	await attempt(() => __control.reset());
	await attempt(() => jest.restoreAllMocks());
	if (errors.length) throw new AggregateError(errors, "EXPORT-TEST-CLEANUP-FAILED");
});
function expectSilent() {
	expect(screen.queryByText(strings.settingsExportSavedLabel)).toBeNull();
	expect(screen.queryByTestId("settings-export-transient")).toBeNull();
	expect(AccessibilityInfo.announceForAccessibility).not.toHaveBeenCalled();
}
test.each(["resolved", "dismissed", "rejected"] as const)(
	"8.6-export %s expo-sharing sheet stays silent pending and after settlement; real export and cleanup survive",
	async (outcome) => {
		render(<Settings />);
		await act(async () => {});
		const button = screen.getByRole("button", { name: strings.settingsExportCtaLabel });
		await act(async () => {
			fireEvent.press(button);
		});
		expect(mockShare).toHaveBeenCalledTimes(1);
		expect(mockShare).toHaveBeenCalledWith(`file:///cache/${SNAPSHOT_FINAL_FILE_NAME}`, {
			mimeType: "application/json",
		});
		expect(enqueue).toHaveBeenCalledTimes(1);
		expect(read).toHaveBeenCalledTimes(1);
		const bytes = mockCache.get(SNAPSHOT_FINAL_FILE_NAME);
		expect(JSON.parse(bytes ?? "")).toMatchObject({
			version: 1,
			entryCount: 0,
			entries: [],
			meta: {},
		});
		expect(mockDeletes).toEqual([]);
		expectSilent();
		await act(async () => {
			fireEvent.press(button);
		});
		expect(mockShare).toHaveBeenCalledTimes(1);
		// Native dismissal also resolves void; neither label implies a destination save.
		await act(async () => {
			if (outcome === "rejected") reject?.(new Error("sheet rejected"));
			else settle?.();
		});
		expectSilent();
		expect(mockDeletes).toEqual([SNAPSHOT_FINAL_FILE_NAME]);
		expect(metaSet).not.toHaveBeenCalled();
		await act(async () => {
			fireEvent.press(button);
		});
		expect(mockShare).toHaveBeenCalledTimes(2);
		expectSilent();
	},
);

test("8.6-export unmount preserves pending handoff cleanup and suppresses late speech", async () => {
	const view = render(<Settings />);
	await act(async () => {});
	await act(async () => {
		fireEvent.press(screen.getByRole("button", { name: strings.settingsExportCtaLabel }));
	});
	expect(mockShare).toHaveBeenCalledTimes(1);
	expect(mockCache.size).toBe(1);
	view.unmount();
	expect(mockDeletes).toEqual([]);
	await act(async () => {
		settle?.();
	});
	expect(mockDeletes).toEqual([SNAPSHOT_FINAL_FILE_NAME]);
	expect(AccessibilityInfo.announceForAccessibility).not.toHaveBeenCalled();
});
