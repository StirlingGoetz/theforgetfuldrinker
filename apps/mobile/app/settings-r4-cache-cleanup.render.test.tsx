// P01: real Settings -> real flow -> deferred native reader/cleanup boundary.
// No device, native navigation, recipient or process-death qualification.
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

declare const R4_SETTINGS_JEST_INITIALIZATION_BARRIER: unique symbol;

import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { TextDecoder as ExpoTextDecoder } from "expo/src/winter/TextDecoder";
import { AccessibilityInfo } from "react-native";
import { __control } from "../src/__mocks__/expo-router.ts";
import type { StoreRuntime } from "../src/data/connection.ts";
import { setStoreRuntime } from "../src/data/runtime-access.ts";
import {
	CacheBoundaryFile,
	copiedAsset,
	sdk,
	sdkModule,
} from "../src/services/backup/cache-cleanup.test.helpers.ts";
import {
	deferred,
	R4_COPY,
	r4Teardown,
	restoreFixture,
} from "../src/services/backup/restore-cache-cleanup.test.helpers.ts";
import { strings } from "../src/strings/en.ts";

jest.mock("expo-file-system", () =>
	jest
		.requireActual<typeof import("../src/services/backup/cache-cleanup.test.helpers.ts")>(
			"../src/services/backup/cache-cleanup.test.helpers.ts",
		)
		.sdkModule(),
);
jest.unstable_mockModule("expo-file-system", () => sdkModule());
const mockPicker = jest.fn(async () => copiedAsset());
jest.unstable_mockModule("expo-document-picker", () => ({ getDocumentAsync: mockPicker }));

beforeAll(async () => {
	expect((await import("expo-file-system")).File).toBe(CacheBoundaryFile);
	expect((await import("expo-document-picker")).getDocumentAsync).toBe(mockPicker);
});
const originalDecoder = Object.getOwnPropertyDescriptor(globalThis, "TextDecoder");
let fixture: ReturnType<typeof restoreFixture>;
let count: ReturnType<typeof deferred<readonly { n: number }[]>>;
let dead = false;
let lateSets: unknown[] = [];
let trackedSets = new WeakSet<Set<object>>();
const terminals: Promise<void>[] = [];
const owners = new Map<object, ReturnType<typeof deferred<void>>>();
const countStarted = jest.fn();

beforeEach(() => {
	__control.reset();
	dead = false;
	lateSets = [];
	trackedSets = new WeakSet();
	terminals.length = 0;
	owners.clear();
	countStarted.mockClear();
	mockPicker.mockClear();
	fixture = restoreFixture();
	sdk.reset(fixture);
	count = deferred<readonly { n: number }[]>();
	Object.defineProperty(globalThis, "TextDecoder", {
		configurable: true,
		writable: true,
		value: ExpoTextDecoder,
	});
	jest
		.spyOn(AccessibilityInfo, "announceForAccessibility")
		.mockClear()
		.mockImplementation(() => undefined);
	const React = require("react") as typeof import("react");
	const useState = React.useState;
	jest.spyOn(React, "useState").mockImplementation(((initial: unknown) => {
		const [value, set] = useState(initial);
		return [
			value,
			(next: unknown) => {
				if (dead) lateSets.push(next);
				set(next);
			},
		];
	}) as typeof React.useState);
	const useRef = React.useRef;
	jest.spyOn(React, "useRef").mockImplementation(((initial: unknown) => {
		const ref = useRef(initial);
		if (initial instanceof Set && ref.current instanceof Set && !trackedSets.has(ref.current)) {
			const set = ref.current as Set<object>;
			trackedSets.add(set);
			const add = set.add.bind(set);
			const remove = set.delete.bind(set);
			jest.spyOn(set, "add").mockImplementation((token) => {
				const terminal = deferred<void>();
				owners.set(token, terminal);
				terminals.push(terminal.promise);
				return add(token);
			});
			jest.spyOn(set, "delete").mockImplementation((token) => {
				owners.get(token)?.resolve();
				owners.delete(token);
				return remove(token);
			});
		}
		return ref;
	}) as typeof React.useRef);
	setStoreRuntime({
		meta: fixture.options.meta,
		writeQueue: fixture.options.writeQueue,
		draft: fixture.options.draft,
		database: {
			runAsync: fixture.options.database.runAsync,
			getAllAsync: async (sql: string) => {
				expect(sql).toBe('SELECT COUNT(*) AS "n" FROM "entries"');
				countStarted();
				return await count.promise;
			},
		},
	} as unknown as StoreRuntime);
});

afterEach(async () => {
	const errors: unknown[] = [];
	try {
		cleanup();
		dead = true;
		count.resolve([{ n: 2 }]);
		await act(async () => {
			await Promise.all(terminals);
		});
	} catch (error) {
		errors.push(error);
	}
	try {
		expect(owners.size).toBe(0);
	} catch (error) {
		errors.push(error);
	}
	try {
		await fixture.destroy();
	} catch (error) {
		errors.push(error);
	} finally {
		sdk.destroy();
		setStoreRuntime(null);
		__control.reset();
		jest.mocked(AccessibilityInfo.announceForAccessibility).mockReset();
		jest.restoreAllMocks();
		if (originalDecoder) Object.defineProperty(globalThis, "TextDecoder", originalDecoder);
		else Reflect.deleteProperty(globalThis, "TextDecoder");
	}
	expect(fixture.files.size).toBe(0);
	expect(sdk.live).toBe(0);
	if (errors.length) throw new AggregateError(errors, "R4-SETTINGS-TEARDOWN-FAILED");
});
afterAll(() => {
	expect(r4Teardown.created).toBe(r4Teardown.destroyed);
	console.log(
		`R4-SETTINGS-TEARDOWN clean fixtures=${r4Teardown.destroyed} owners=0 handles=0 retained=0`,
	);
});

describe("R4 Settings pending picked copy", () => {
	for (const finish of ["resolved", "rejected"] as const) {
		test(`P01/${finish}: page exit while count pending still cleans; no stale UI or queued picker`, async () => {
			const Settings = (require("./settings.tsx") as typeof import("./settings.tsx")).default;
			const view = render(<Settings />);
			await act(async () => {});
			await act(async () => {
				fireEvent.press(screen.getByRole("button", { name: strings.settingsRestoreCtaLabel }));
			});
			await waitFor(() => expect(countStarted).toHaveBeenCalledTimes(1));
			expect(sdk.closes).toBe(1);
			expect(fixture.files.has(R4_COPY)).toBe(true);
			expect(fixture.events.filter((e) => e.startsWith("delete:"))).toEqual([]);
			await act(async () => {
				fireEvent.press(screen.getByRole("button", { name: strings.settingsRestoreCtaLabel }));
			});
			expect(mockPicker).toHaveBeenCalledTimes(1);
			view.unmount();
			dead = true;
			const announcements = jest.mocked(AccessibilityInfo.announceForAccessibility).mock.calls
				.length;
			await act(async () => {
				if (finish === "resolved") count.resolve([{ n: 2 }]);
				else count.reject(new Error("R4-COUNT-AFTER-EXIT"));
				await Promise.all(terminals);
			});
			fixture.foreignIntact();
			expect(mockPicker).toHaveBeenCalledTimes(1);
			expect(lateSets).toEqual([]);
			expect(owners.size).toBe(0);
			expect(jest.mocked(AccessibilityInfo.announceForAccessibility).mock.calls).toHaveLength(
				announcements,
			);
			expect(fixture.events.filter((e) => e.startsWith("delete:"))).toEqual([`delete:${R4_COPY}`]);
			expect(fixture.files.has(R4_COPY)).toBe(false);
		});
	}
});
