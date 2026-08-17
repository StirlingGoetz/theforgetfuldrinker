// UNIT-LEVEL (mocked native bridges) — never cited as at-rest/keychain/real-migration proof.
//
// ATDD Story 2.3 — AC1 A1-securestore arm (test-design-story-2-3.md contract
// pin-down §C SecureStore contract + §B FIXT fixtures; R-002 accessibility-class pin).
// L2 jest-expo suite: RED at baseline ae77ae4 — ./key.ts absent (missing-module
// import failure is the red, never a harness/config crash per the harness-self-proof arm).
//
// Pinned contract point from key.ts:
//   - ensureStoreKey() => Promise<string> — first launch: generates canonical hex
//     from SDK entropy and persists via SecureStore with the device-only
//     accessibility class; existing key: returns it byte-equal, never regenerates.

import { describe, expect, jest, test } from "@jest/globals";

const mockSetItemAsync = jest.fn<(key: string, value: string, options?: object) => Promise<void>>();
const mockGetItemAsync = jest.fn<(key: string, options?: object) => Promise<string | null>>();

// { virtual: true }: the packages are DEV-side acquisitions (Task 2 — at red
// phase they are absent from the manifest and node_modules by construction).
// Virtual mocks keep the suite RED on exactly the missing ./key.ts module under
// test, never on an acquirable-dep resolution noise (2.2 red-convention parity).
jest.mock(
	"expo-secure-store",
	() => ({
		setItemAsync: (...args: unknown[]) => mockSetItemAsync(...(args as [string, string, object?])),
		getItemAsync: (...args: unknown[]) => mockGetItemAsync(...(args as [string, object?])),
	}),
	{ virtual: true },
);

// Deterministic SDK-entropy double (§C generation via the SDK crypto module;
// §B: the 64-hex form observed here is generated from seeded bytes, never stored
// as a realistic literal anywhere in the repository).
jest.mock(
	"expo-crypto",
	() => ({
		getRandomBytesAsync: async (count: number) =>
			new Uint8Array(count).map((_, i) => (i * 7) % 256),
	}),
	{ virtual: true },
);

import { ensureStoreKey } from "./key.ts";

const FIXT_STORED = "FIXT_stored-key-stand-in_0002"; // self-evidently fictional (§B)

describe("A1-securestore harness self-proof: red is the missing key module, never a config crash", () => {
	test("suite imported the pinned seam identifier", () => {
		expect(typeof ensureStoreKey).toBe("function");
	});
});

describe("A1-securestore: FIRST launch persists via SecureStore with the device-only accessibility class", () => {
	test("options-object intercept: keychainAccessible ends THIS_DEVICE_ONLY (class-constrained)", async () => {
		mockGetItemAsync.mockResolvedValueOnce(null);
		mockSetItemAsync.mockResolvedValueOnce(undefined);
		const key = await ensureStoreKey();
		expect(mockSetItemAsync).toHaveBeenCalledTimes(1);
		const call = mockSetItemAsync.mock.calls[0];
		const options = call?.[2] as { keychainAccessible?: string } | undefined;
		expect(options).toBeDefined();
		expect(typeof options?.keychainAccessible).toBe("string");
		expect(options?.keychainAccessible?.endsWith("THIS_DEVICE_ONLY")).toBe(true);
		expect(options?.keychainAccessible).not.toBe("WHEN_UNLOCKED");
		expect(key).toMatch(/^[0-9a-f]{64}$/);
	});

	test("NEGATIVE pin: the SDK default WHEN_UNLOCKED is never used (migratable class silently breaks 'key dies with the phone', AD-3)", async () => {
		mockGetItemAsync.mockResolvedValueOnce(null);
		mockSetItemAsync.mockResolvedValueOnce(undefined);
		await ensureStoreKey();
		const persistedOptions = mockSetItemAsync.mock.calls.map(
			(c) => (c?.[2] as { keychainAccessible?: string })?.keychainAccessible,
		);
		for (const accessibility of persistedOptions) {
			expect(accessibility === "WHEN_UNLOCKED").toBe(false);
		}
		expect(persistedOptions.length).toBeGreaterThan(0);
	});
});

describe("A1-securestore: EXISTING key on second launch is reused byte-equal — never regenerated (§C)", () => {
	test("getItemAsync hit returns the stored stand-in; setItemAsync never fires", async () => {
		mockSetItemAsync.mockClear();
		mockGetItemAsync.mockResolvedValueOnce(FIXT_STORED);
		const key = await ensureStoreKey();
		expect(key).toBe(FIXT_STORED);
		expect(mockSetItemAsync).not.toHaveBeenCalled();
	});
});
// The deterministic entropy double and options-object intercept above are the
// unit-level seams ONLY (R-001 taxonomy): at-rest/keychain evidence is L3's.
