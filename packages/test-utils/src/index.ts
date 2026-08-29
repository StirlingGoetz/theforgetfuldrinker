// Public entry point of @forgetfuldrinker/test-utils (filled Story 2.6, D-26-4/D-26-5).
// Surface census pinned by src/public-surface.test.ts (A1): EXACTLY these nine runtime names —
// the four §C families beside PACKAGE_NAME; anything new earns a recorded pin first (AD-2 exact surface).
//
// DUAL-RUNTIME contract: this entry must load under BOTH plain `node --test` (type-stripped ESM — the
// A1/G/S/F/X lanes) AND babel-jest CJS (the H/F1 render lane). The pure families are static re-exports.
// The RN-dependent renderWithTheme resolves its stack lazily at CALL time: its module top level imports
// NO RN/RNTL, because react-native's Flow-typed sources do not parse under bare node — an eager import
// here would crash every plain-node consumer of this entry (verified empirically against installed bytes).

export const PACKAGE_NAME = "test-utils"; // package boundary marker (always present)

export type { CatalogFixtureEntry } from "./catalog-fixture.ts";
// catalog-fixture-generator family (§E): deterministic seeded generator + non-vacuous census. Plain-Node by construction.
export { censusCatalogFixture, generateCatalogFixture } from "./catalog-fixture.ts";
export type { FrameTimingBuffer } from "./frame-timing.ts";
// frame-timing hook (§G/F1): test-mode buffer over the (mocked) RN frame-callback channel; UNIT-LEVEL labeled by its consuming suites.
export { installFrameTimingHook } from "./frame-timing.ts";
export type { JudgeOptions, PerfVerdict } from "./perf-scaffold.ts";
// perf-scaffold family (§G): pinned budget constant + PURE assertion helpers with closed threshold semantics (E4/E5 forward pins cite this contract verbatim).
export { FPS_FRAME_BUDGET_MS, judgeDerivationBudget, judgeFps } from "./perf-scaffold.ts";
export type { RenderUtils } from "./render-helpers.ts";
// render-helpers family (§D): RNTL render with real token consumption, a11y role/label assertions enabled, OS font scaling honored (emulated per the documented native law — see module header).
export { renderWithTheme } from "./render-helpers.ts";
export type {
	RecordingKeyedDriver,
	RecordingMetaStore,
	RecordingWriteQueue,
	StoreRecordingDoubles,
} from "./store-harness.ts";
// store-test-harness family (§F): recording doubles over 2.3's injected seam shapes (consumer-witness inversion).
export { createRecordingStoreHarness } from "./store-harness.ts";
