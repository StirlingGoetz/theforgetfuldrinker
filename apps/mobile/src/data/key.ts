// Story 2.3 (AC1/AC3; test-design contract pin-downs §B/§C, R-002/R-010) — the
// first-launch key lifecycle. 256-bit material rendered as 64 lowercase hex
// (canonical form) from OS entropy via the SDK crypto module; persisted in Expo
// SecureStore ONLY, with a device-only accessibility class (the SDK default
// WHEN_UNLOCKED is migratable and is the pinned NEGATIVE — "key dies with the
// phone", AD-3). The key is never logged, exported, or backed up (§H sweep is
// the proof machine; this module carries no log/export/backup channel).
//
// L1 pure core halves (canonicalKeyHexFromEntropy, planKeyLifecycle) import
// NOTHING. The async runtime seams (readStoredKey / mintCandidateKey /
// persistStoreKey — Amendment #1 trio, story Change Log 1.3: ensureStoreKey was
// superseded because the atomic ensure-store shape could not express the
// F-7-1 persist-after-probe ordering) resolve the native modules at CALL time
// via deferred require — expo/RN imports stay out of module top level (§A
// import-time discipline: L1 suites import this file in plain node without
// native resolution; the composition root connection.ts remains the single
// file with static native-module import sites). The decision-table
// composition of these seams lives at the composition root
// (openWithKeyLifecycle — the production caller of planKeyLifecycle).

const CANONICAL_KEY_HEX = /^[0-9a-f]{64}$/;

/** SecureStore item name under which the database key lives (never elsewhere). */
export const STORE_KEY_ITEM = "store-key";
export type StoredKey = string | null;
export type DatabaseFileState = "present" | "absent" | "corrupted";

/**
 * Lifecycle decision (pinned kind tokens — key-lifecycle.test.ts):
 * - "reuse-stored": a stored key over an existing DB is reused byte-equal (never regenerated).
 * - "generate-first-launch": first launch — generate from OS entropy and persist to SecureStore.
 * - "fresh-db-with-stored-key": iOS-reinstall orphan nuance (R-010) — stored key + absent DB
 *   stamps the fresh DB at creation with the stored key (consistent by construction).
 * - "fail-closed-store-unreadable": missing key over a present/corrupted DB, or corrupted DB
 *   under any key — AC3 fail-closed; maps into the init-failure Quiet Error path. NEVER an
 *   unhandled/crash shape, NEVER a silent re-mint (a re-mint orphans the catalog).
 * A "regenerate-over-existing-db" kind does not exist in the decision vocabulary.
 */
export interface KeyLifecycleDecision {
	kind:
		| "reuse-stored"
		| "generate-first-launch"
		| "fresh-db-with-stored-key"
		| "fail-closed-store-unreadable";
	/** Present on reuse/stamp/generate paths: byte-equal to the stored value on the reuse paths. */
	key?: StoredKey;
}

/**
 * Canonical form: 32 bytes of OS entropy rendered as 64 lowercase hex chars (§C).
 * @throws on wrong-width input (never silently truncated/padded).
 */
export function canonicalKeyHexFromEntropy(entropy: Uint8Array): string {
	if (entropy.length !== 32) {
		throw new Error(`canonical key requires exactly 32 bytes (256-bit, §C); got ${entropy.length}`);
	}
	return Array.from(entropy, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Pure lifecycle decision over ({ storedKey, databaseFile }) — the L1 decision table. */
export function planKeyLifecycle({
	storedKey,
	databaseFile,
}: {
	storedKey: StoredKey;
	databaseFile: DatabaseFileState;
}): KeyLifecycleDecision {
	if (databaseFile === "corrupted") {
		// Corrupted DB: fail closed under ANY key state — never silently re-key and orphan data.
		return { kind: "fail-closed-store-unreadable" };
	}
	if (storedKey !== null) {
		if (databaseFile === "present") {
			return { kind: "reuse-stored", key: storedKey };
		}
		// databaseFile === "absent": iOS keychain survives same-bundle-ID reinstall (R-010) —
		// stamp the fresh DB at creation with the stored key; no re-mint.
		return { kind: "fresh-db-with-stored-key", key: storedKey };
	}
	// storedKey === null
	if (databaseFile === "absent") {
		return { kind: "generate-first-launch" };
	}
	// Missing key over a present DB: fail closed (AC3) — minting a new key orphans the catalog.
	return { kind: "fail-closed-store-unreadable" };
}

interface SecureStoreModule {
	getItemAsync(key: string, options?: object): Promise<string | null>;
	setItemAsync(key: string, value: string, options?: object): Promise<void>;
}

interface CryptoModule {
	getRandomBytesAsync(length: number): Promise<Uint8Array>;
	randomUUID(options?: object): string;
}

// Deferred native resolution (§A import-time discipline): NO static
// `import from "(expo-...)"` in this pure module — the L1 suites import it in
// plain node. `await import()` is native in this toolchain's jest-expo lane
// (not babel-transformed), so the call-time channel is CommonJS `require`
// with a LITERAL specifier: jest maps it through the module registry (virtual
// mocks intercept — the L2 seams), Metro includes literal specifiers in the
// bundle graph (lazy evaluation), and the ambient declaration is type-only —
// erased at runtime, never executed by the L1 suites (these seams are never
// invoked outside the keyed runtime).
declare const require: (specifier: string) => Record<string, unknown>;

async function secureStore(): Promise<SecureStoreModule> {
	return require("expo-secure-store") as unknown as SecureStoreModule;
}

async function sdkCrypto(): Promise<CryptoModule> {
	return require("expo-crypto") as unknown as CryptoModule;
}

/**
 * Device-only accessibility class pin (§C; R-002): the class name MUST end with
 * THIS_DEVICE_ONLY — WHEN_UNLOCKED_THIS_DEVICE_ONLY (iOS class-constrained; the
 * pinned NEGATIVE is the migratable SDK default WHEN_UNLOCKED). Android runs
 * under the expo-secure-store plugin default, whose configureAndroidBackup:true
 * auto-excludes SecureStore prefs from Android Auto Backup (kept, never
 * overridden — wiring-config arm D guards).
 */
const DEVICE_ONLY_ACCESSIBILITY = "WHEN_UNLOCKED_THIS_DEVICE_ONLY";

function assertDeviceOnlyClass(name: string): void {
	if (!name.endsWith("THIS_DEVICE_ONLY")) {
		throw new Error(`keychainAccessible must be a THIS_DEVICE_ONLY class; got ${name}`);
	}
}

/**
 * The runtime key seams (L2 seams: mocked expo-secure-store / expo-crypto) —
 * the Amendment #1 trio. Their decision-table composition (read → mint
 * candidate → open+probe → persist on generate-first-launch ONLY) lives at
 * the composition root's openWithKeyLifecycle; persisting at THIS layer before
 * the probe is exactly the F-7-1 defect (never reintroduce it).
 */

/** Read the stored key: null when absent. SecureStore ONLY, device-only class. */
export async function readStoredKey(): Promise<StoredKey> {
	assertDeviceOnlyClass(DEVICE_ONLY_ACCESSIBILITY);
	const store = await secureStore();
	return store.getItemAsync(STORE_KEY_ITEM, {
		keychainAccessible: DEVICE_ONLY_ACCESSIBILITY,
	});
}

/**
 * Mint a CANDIDATE key in memory (canonical 64-hex from SDK OS entropy).
 * Persists NOTHING — a candidate is written to SecureStore only after the
 * fresh-DB probe passes (persist-after-probe, F-7-1).
 */
export async function mintCandidateKey(): Promise<string> {
	const entropy = await sdkCrypto().then((c) => c.getRandomBytesAsync(32));
	return canonicalKeyHexFromEntropy(entropy);
}

/**
 * Story 3.9 (AD-14 write ownership): the local entry UUID from the SAME SDK
 * crypto seam (`randomUUID` on the expo-crypto module). Persists NOTHING. The
 * seam stays async like its sibling key-channel seams — the save runtime mints
 * ONE fresh id per save attempt BEFORE enqueueing its FIFO transaction job.
 */
export async function mintEntryUuidAsync(): Promise<string> {
	const crypto = await sdkCrypto();
	return crypto.randomUUID();
}

/**
 * Persist a key to SecureStore with the device-only accessibility class.
 * Canonical-guard at the persistence boundary: only the canonical form is
 * ever written.
 */
export async function persistStoreKey(keyHex: string): Promise<void> {
	assertDeviceOnlyClass(DEVICE_ONLY_ACCESSIBILITY);
	// Guard at the persistence boundary: only the canonical form is ever written.
	if (!CANONICAL_KEY_HEX.test(keyHex)) {
		throw new Error(
			"refusing to persist — only the canonical 64-lowercase-hex form is ever written",
		);
	}
	const store = await secureStore();
	await store.setItemAsync(STORE_KEY_ITEM, keyHex, {
		keychainAccessible: DEVICE_ONLY_ACCESSIBILITY,
	});
}
