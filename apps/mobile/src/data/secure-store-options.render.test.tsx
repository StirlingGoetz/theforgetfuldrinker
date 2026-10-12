// UNIT-LEVEL (mocked native bridges) — never cited as at-rest/keychain/real-migration proof.
//
// ATDD Story 2.3 — AC1 A1-securestore arm (test-design-story-2-3.md contract
// pin-down §C SecureStore contract + §B FIXT fixtures; R-002 accessibility-class pin).
// L2 jest-expo suite: RED at baseline ae77ae4 — ./key.ts absent (missing-module
// import failure is the red, never a harness/config crash per the harness-self-proof arm).
//
// AMENDMENT #1 (step 8, F-7-1 remediation — recorded in the story file Change
// Log 1.3 + Dev Agent Record): the pinned `ensureStoreKey(): Promise<string>`
// was superseded by the runtime trio —
//   - readStoredKey(): Promise<StoredKey> — SecureStore read, options-pinned;
//   - mintCandidateKey(): Promise<string> — canonical 64-hex from SDK entropy,
//     NO persistence at this seam (the candidate is persisted only AFTER the
//     fresh-DB probe passes — the F-7-1 core, pinned at key-lifecycle-wiring);
//   - persistStoreKey(keyHex): Promise<void> — canonical-guarded SecureStore
//     write, options-pinned.
// The atomic read→mint→persist shape could not express persist-after-probe
// ordering; EVERY behavioral contract row below is preserved (options class
// pin BOTH channels, WHEN_UNLOCKED negatives, byte-equal reuse/no-write,
// canonical generation + guard).

import { beforeEach, describe, expect, jest, test } from "@jest/globals";

const mockSetItemAsync = jest.fn<(key: string, value: string, options?: object) => Promise<void>>();
const mockGetItemAsync = jest.fn<(key: string, options?: object) => Promise<string | null>>();

// Explicit (non-virtual) mocks: the SDK packages have been REAL manifest
// dependencies since 2.3 landed them, so resolution always succeeds and the
// explicit registration keys on the resolved module path — the deterministic
// form. (The original { virtual: true } flags were 2.2 red-convention relics
// from when the packages were absent at red phase; with them resolvable, the
// virtual keying diverged between registration and require time in CI workers
// — Story 3.9 probe evidence — letting the real expo-crypto module's
// auto-generated native mock return all-zero entropy. Pins unchanged: the
// factory doubles are byte-identical.)
jest.mock("expo-secure-store", () => ({
	setItemAsync: (...args: unknown[]) => mockSetItemAsync(...(args as [string, string, object?])),
	getItemAsync: (...args: unknown[]) => mockGetItemAsync(...(args as [string, object?])),
}));

// Deterministic SDK-entropy double (§C generation via the SDK crypto module;
// §B: the 64-hex form observed here is generated from seeded bytes, never stored
// as a realistic literal anywhere in the repository).
jest.mock("expo-crypto", () => ({
	getRandomBytesAsync: async (count: number) => new Uint8Array(count).map((_, i) => (i * 7) % 256),
}));

import { mintCandidateKey, persistStoreKey, readStoredKey } from "./key.ts";

const FIXT_STORED = "FIXT_stored-key-stand-in_0002"; // self-evidently fictional (§B)
/** §B: the expected minted form is COMPUTED from the entropy double's arithmetic — never a stored literal. */
const expectedMintedHex = Buffer.from(Array.from({ length: 32 }, (_, i) => (i * 7) % 256)).toString(
	"hex",
);

beforeEach(() => {
	mockGetItemAsync.mockReset();
	mockGetItemAsync.mockResolvedValue(null);
	mockSetItemAsync.mockReset();
	mockSetItemAsync.mockResolvedValue(undefined);
});

describe("A1-securestore harness self-proof: red is the missing key module, never a config crash", () => {
	test("suite imported the pinned seam identifiers (Amendment #1 trio)", () => {
		expect(typeof readStoredKey).toBe("function");
		expect(typeof mintCandidateKey).toBe("function");
		expect(typeof persistStoreKey).toBe("function");
	});
});

describe("A1-securestore read seam: options-object intercept — keychainAccessible ends THIS_DEVICE_ONLY (class-constrained)", () => {
	test("getItemAsync carries the device-only class; WHEN_UNLOCKED (migratable default) is never used", async () => {
		mockGetItemAsync.mockResolvedValueOnce(FIXT_STORED);
		const stored = await readStoredKey();
		expect(mockGetItemAsync).toHaveBeenCalledTimes(1);
		const options = mockGetItemAsync.mock.calls[0]?.[1] as
			| { keychainAccessible?: string }
			| undefined;
		expect(options).toBeDefined();
		expect(typeof options?.keychainAccessible).toBe("string");
		expect(options?.keychainAccessible?.endsWith("THIS_DEVICE_ONLY")).toBe(true);
		expect(options?.keychainAccessible).not.toBe("WHEN_UNLOCKED");
		expect(stored).toBe(FIXT_STORED);
	});

	test("EXISTING key returns byte-equal — the reuse row (§C), no regeneration channel fired", async () => {
		mockSetItemAsync.mockClear();
		mockGetItemAsync.mockResolvedValueOnce(FIXT_STORED);
		const stored = await readStoredKey();
		expect(stored).toBe(FIXT_STORED);
		expect(mockSetItemAsync).not.toHaveBeenCalled();
	});

	test("missing key reads null — the read seam persists NOTHING (the pre-fix null-path junk write is gone)", async () => {
		mockSetItemAsync.mockClear();
		mockGetItemAsync.mockResolvedValueOnce(null);
		const stored = await readStoredKey();
		expect(stored).toBeNull();
		expect(mockSetItemAsync).not.toHaveBeenCalled();
	});
});

describe("A1-securestore mint seam: canonical generation from SDK entropy — NO persistence at this seam (F-7-1 core)", () => {
	test("mintCandidateKey returns the deterministic 64-hex canonical form; setItemAsync never fires", async () => {
		mockSetItemAsync.mockClear();
		const candidate = await mintCandidateKey();
		expect(candidate).toMatch(/^[0-9a-f]{64}$/);
		expect(candidate).toBe(expectedMintedHex);
		expect(mockSetItemAsync).not.toHaveBeenCalled();
	});
});

describe("A1-securestore persist seam: options-object intercept — device-only class + canonical guard", () => {
	test("setItemAsync persists the offered canonical key byte-equal with a THIS_DEVICE_ONLY class", async () => {
		mockSetItemAsync.mockClear();
		await persistStoreKey(expectedMintedHex);
		expect(mockSetItemAsync).toHaveBeenCalledTimes(1);
		const call = mockSetItemAsync.mock.calls[0];
		expect(call?.[1]).toBe(expectedMintedHex);
		const options = call?.[2] as { keychainAccessible?: string } | undefined;
		expect(options).toBeDefined();
		expect(options?.keychainAccessible?.endsWith("THIS_DEVICE_ONLY")).toBe(true);
		expect(options?.keychainAccessible).not.toBe("WHEN_UNLOCKED");
	});

	test("NEGATIVE pin: the migratable SDK default WHEN_UNLOCKED is never used on any persisted write (AD-3)", async () => {
		mockSetItemAsync.mockClear();
		await persistStoreKey(expectedMintedHex);
		const persistedOptions = mockSetItemAsync.mock.calls.map(
			(c) => (c?.[2] as { keychainAccessible?: string })?.keychainAccessible,
		);
		for (const accessibility of persistedOptions) {
			expect(accessibility === "WHEN_UNLOCKED").toBe(false);
		}
		expect(persistedOptions.length).toBeGreaterThan(0);
	});

	test("canonical guard: non-canonical input is refused BEFORE any SecureStore write (never persists garbage)", async () => {
		mockSetItemAsync.mockClear();
		await expect(persistStoreKey("FIXT_not-canonical-hex")).rejects.toThrow();
		expect(mockSetItemAsync).not.toHaveBeenCalled();
	});
});
// The deterministic entropy double and options-object intercepts above are the
// unit-level seams ONLY (R-001 taxonomy): at-rest/keychain evidence is L3's.
