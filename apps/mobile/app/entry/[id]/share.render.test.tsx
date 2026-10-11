// UNIT-LEVEL (mocked expo-router + store bridges) — never cited as native navigation/routing proof.
//
// ATDD Story 4.6 — C05 (4.6-COMP-001 handoff destination; T7): the /share
// placeholder stub (E6 replaces the body; 4.7 owns /edit's counterpart).
// 6.1 RPIN-1 re-pin (explicit reason, recorded below the describe): Story 6.1
// replaced the stub body with the verified share body, so the C05 body
// clauses retired to the tombstone/bare-chrome contract while the chrome
// clause stays byte-identical.
//
// Destination contract under proof (AD-13 ID-only crossing): ID from ROUTE
// PARAMS ONLY (no props, no store read), back-only DrillInHeader chrome with
// EXACTLY ONE exit (exit label backActionLabel; title reuses the frozen
// action-label cell — the settings precedent: one concept, one key),
// token-only styling, ≥44pt/48dp back target, no params mutation, no
// destination logic beyond the gated back exits. The share flow's send
// mechanics (the sheet, the compose) stay out of 6.1 entirely (6.2/6.3/6.4
// own them); the 6.1 body owns the read-gated three-target radio flow.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, jest, test } from "@jest/globals";

// Compile-time-stripped statement: freezes the import order against biome
// organizeImports — the MOCKED @forgetfuldrinker/domain import below must stay
// AFTER @jest/globals (jest-hoist rule: the mock factory runs at the mocked
// import's require, so `jest` must already be initialized; AGENTS.md convention).
declare const __hoistFreeze62: unique symbol;

import { composeSharePayload, VERDICTS } from "@forgetfuldrinker/domain";
import { act, render, screen, userEvent, within } from "@testing-library/react-native";
import type { ComponentType } from "react";
import {
	AccessibilityInfo,
	ActivityIndicator,
	RefreshControl,
	Share,
	Text,
	TextInput,
} from "react-native";

import { __control } from "../../../src/__mocks__/expo-router.ts";
import type { StoreRuntime } from "../../../src/data/connection.ts";
import type { EntryRow } from "../../../src/data/entry-read.ts";
import * as runtimeAccess from "../../../src/data/runtime-access.ts";
import { strings } from "../../../src/strings/en.ts";
import EntryShare61 from "./share.tsx";

// Story 6.1 seam doubles (the 4.7/5.1 harness pattern): the read seam is
// mocked at the SAME specifier the route imports, so the arms exercise the
// real page over the mocked seam — one fresh read per landing, zero-write
// traversal, and the radio-row matrix below.
jest.mock("../../../src/data/entry-read.ts", () => ({
	readEntryRow: jest.fn(async () => null),
}));

// Story 6.1 C02-6 seam spy — the RECORDED DEV-PHASE INJECTION landed (the 5.1
// derivation-spy precedent): the recompose-observation mock wraps the REAL
// `projectShareInputs` (requireActual spread) so the arm pins the seam's
// open/switch invocations and (snapshot, target) inputs over the locked
// contract without forking the decision module. A pre-registered mock of a
// not-yet-existing module cannot be registered (jest resolves the specifier
// eagerly — the recorded scaffold correction), so this mock landed WITH the
// module in DEV Tasks 4–5, exactly as recorded at RED.
jest.mock("../../../src/data/share-decisions.ts", () => ({
	...jest.requireActual<typeof import("../../../src/data/share-decisions.ts")>(
		"../../../src/data/share-decisions.ts",
	),
	projectShareInputs: jest.fn(
		jest.requireActual<typeof import("../../../src/data/share-decisions.ts")>(
			"../../../src/data/share-decisions.ts",
		).projectShareInputs,
	),
}));

import { readEntryRow } from "../../../src/data/entry-read.ts";
import { entryIsUnnamed, projectShareInputs } from "../../../src/data/share-decisions.ts";

const mockRead61 = jest.mocked(readEntryRow);
const mockProjectShareInputs61 = jest.mocked(projectShareInputs);
const mockCompose62 = jest.mocked(composeSharePayload);

// Frozen action-label copy (PRD FR-22 block; 2.2 spec §7). Story 4.6 wave-1
// remediation (tq46.string-cell-binding-unpinned): the typed cell exists —
// the suite binds to the NAMED string-table cell instead of the scaffold's
// key-agnostic literal.
const FROZEN_TITLE = strings.entryDetailShareLabel;

type StubModule = { default?: unknown } & Record<string, unknown>;

// 4.6 DEV correction (scaffold-oracle defect class, recorded): jest's dynamic
// `import()` cannot load an EXISTING module without --experimental-vm-modules
// (TypeError rethrow — the oracle could only ever produce the RED). The
// module-absence SEMANTICS are unchanged: `jest.requireActual` resolves the
// real sibling route and throws the same "Cannot find module" error when it is
// absent, so null still means exactly "the named route module does not exist".
function loadStubModule(): StubModule | null {
	const modulePath = "./share.tsx";
	try {
		return jest.requireActual<StubModule>(modulePath);
	} catch (error) {
		if (error instanceof Error && /Cannot find module|ERR_MODULE_NOT_FOUND/.test(error.message))
			return null;
		throw error;
	}
}

function stringChildren(instance: { props: { children?: unknown } }): string[] {
	const children = instance.props.children;
	if (typeof children === "string") return [children];
	if (Array.isArray(children)) {
		return children.flatMap((child: unknown) => (typeof child === "string" ? [child] : []));
	}
	return [];
}

// F006 (H5): the C05 destination + the two 6.1 entry/matrix describes stay
// in this file; the 6.2/6.3/6.4 + advisory describes live in
// share-send.render.test.tsx. Every module-scope region (harness, mocks,
// col-0 defs between describes) is present in BOTH files verbatim.

describe("C05 destination: /entry/[id]/share (unit-level) — 6.1 RPIN-1 re-pin", () => {
	// 4.6-C05 re-pinned at 6.1 (RPIN-1; EXPLICIT reason, never silently
	// relaxed): Story 6.1 replaced the 4.6 placeholder STUB BODY with the
	// verified share body (read-gated three-target radio flow), so the stub's
	// body clauses are retired — `entrySharePlaceholderBody` is TOMBSTONED
	// (zero production consumers; retained only as the never-renders
	// anti-regression oracle, dedicated arm C02-9) and pre-first-commit the
	// verified body paints NOTHING (the monotonic firstReadLanded bare-chrome
	// gate, C02-2). The CHROME clause stays byte-identical with the 4.6 stub
	// chrome: back-only DrillInHeader, EXACTLY ONE exit, no tab/global chrome,
	// exit label = backActionLabel at the platform minimum target, title =
	// the SAME frozen entryDetailShareLabel cell the detail action bar uses,
	// params-only input, zero destination logic.
	test("4.6-C05 [P1] the share route exists with params-only input, back-only chrome, the frozen action-label title, and no body paint pre-commit (6.1 RPIN-1 re-pin: the stub body was replaced; the placeholder is tombstoned)", () => {
		// NAMED module-absence oracle (never a load crash): null means exactly
		// "the named route module does not exist" (see loadStubModule above).
		const mod = loadStubModule();
		expect(mod).not.toBeNull();
		const ShareRoute = mod!.default as ComponentType;
		// ID from ROUTE PARAMS ONLY: the component receives NO props — the mock's
		// params channel is the sole input (the destination reads nothing else).
		const id = "FIXT-ENTRY-0001";
		__control.setParams({ id });
		render(<ShareRoute />);
		// Back-only chrome: EXACTLY ONE leading exit, no tab/global chrome.
		expect(screen.queryByTestId("drill-in-header")).toBeTruthy();
		expect(screen.getAllByTestId("drill-in-header-exit")).toHaveLength(1);
		expect(screen.queryByTestId("global-bottom-bar")).toBeNull();
		expect(screen.queryByTestId("global-header")).toBeNull();
		// The exit's accessible name is the consumed backActionLabel cell and its
		// target is ≥44pt/48dp (NFR-12; the DS-owned minimum observed at the seam).
		const exit = screen.getByTestId("drill-in-header-exit");
		expect(exit.props.accessibilityLabel).toBe(strings.backActionLabel);
		const exitStyles = Array.isArray(exit.props.style) ? exit.props.style : [exit.props.style];
		const dimensions = exitStyles.flatMap((layer: unknown) =>
			layer !== null && typeof layer === "object" ? [layer as Record<string, unknown>] : [],
		);
		expect(
			dimensions.some((layer) => typeof layer.minWidth === "number" && layer.minWidth >= 44),
		).toBe(true);
		expect(
			dimensions.some((layer) => typeof layer.minHeight === "number" && layer.minHeight >= 44),
		).toBe(true);
		// The title reuses the SAME frozen action-label cell (one concept, one
		// key — settings precedent); byte-exact in every arm (the chrome is
		// preserved, not rebuilt).
		expect(screen.getByTestId("drill-in-header-title").props.children).toBe(FROZEN_TITLE);
		// RPIN-1 body clauses (explicit 6.1 reasons): pre-first-commit the
		// verified body paints NOTHING (bare chrome — no placeholder, no target
		// rows), the tombstoned placeholder cell never renders, and the raw id
		// never reaches any painted text (params-only input, no destination
		// logic — FR-35's re-read owns the body).
		expect(screen.queryByText(strings.entrySharePlaceholderBody)).toBeNull();
		expect(screen.queryByTestId("share-target-friend")).toBeNull();
		const bodyTexts = screen
			.UNSAFE_getAllByType(Text as never)
			.flatMap((node: { props: { children?: unknown } }) => stringChildren(node))
			.filter((value: string) => value !== FROZEN_TITLE && value !== "←");
		expect(bodyTexts).toEqual([]);
		expect(bodyTexts.join(" ")).not.toContain(id);
		// No destination logic: zero router pushes/navigations (the share flow
		// exits only through the back chrome and the error action's back).
		expect(
			__control.calls.filter((call) => call.method === "push" || call.method === "navigate"),
		).toHaveLength(0);
	});
});

// ---------------------------------------------------------------------------
// Story 6.1 share body — C01/C02 (test-design-story-6-1 §6.1-COMP-001/002).
// Authored as the ATDD RED scaffolds against the CONTRACTED 6.1 behavior while
// the route still rendered the 4.6 placeholder stub (11 behavioral REDs
// recorded in atdd-red-evidence-6-1/render-red.md); the DEV implementation
// landed with the suites byte-green — every arm below now pins the verified
// body, with the RED-era framing retired to this note (IDs unchanged).
// Planned-passing negatives ride planted-probe teeth (the 5.4/5.5 precedent):
// a deliberately planted engagement must be CAUGHT, proving the probes are not
// vacuously green.
// ---------------------------------------------------------------------------

const FIXT_ID_61 = "FIXT-ENTRY-6101";
const FIXT_ID_61_SECOND = "FIXT-ENTRY-6102";
const PLANTED_PASSED_IN_DATA_61 = "PASSED-IN-DATA-61";

// Frozen-copy oracle (CPIN-1): the four additive cells are read through a
// defensive table lookup so the named missing-cell RED lived in the strings
// suite, never a load failure here; with the cells landed the lookups resolve
// byte-exact and this suite consumes them as-is.
const STRING_TABLE_61 = strings as unknown as Record<string, string | undefined>;
const FRIEND_LABEL_61 = STRING_TABLE_61.shareTargetFriend;
const FIND_SIMILAR_LABEL_61 = STRING_TABLE_61.shareTargetAiFindSimilar;
const BUY_LABEL_61 = STRING_TABLE_61.shareTargetAiBuy;
const BUY_REASON_61 = STRING_TABLE_61.shareBuyNeedsNameReason;

// The designed row seams (locked contract surface for DEV Tasks 3–4; exact
// testIDs/accessibility semantics bound here and a DEV rename is a sanctioned
// explicit re-pin): FR-36 order, radio role, single-select control state,
// platform minimum touch targets.
const TARGET_TEST_IDS_61 = [
	"share-target-friend",
	"share-target-ai-find-similar",
	"share-target-ai-buy",
] as const;

function row61(overrides: Record<string, unknown> = {}): EntryRow {
	return {
		id: FIXT_ID_61,
		data: {
			type: "scotch",
			distillery: "Ardbeg",
			expression: "Uigeadail",
			name_override: "The Last Pour",
			origin: "islay",
			flavor_tags: JSON.stringify(["flavor-smoke", "flavor-vanilla"]),
			slider_sweet_dry: 0.25,
			slider_light_full: 0.75,
			slider_smooth_punchy: 0,
			verdict: "Loved",
			notes: "Sherry depth with a long finish.",
			price_paid: "£85",
			logged_at: "2026-07-30T23:30:00.000Z",
			activity_at: "2026-09-16T00:00:00.000Z",
			...overrides,
		},
	};
}

const UNNAMED_61 = {
	name_override: null,
	distillery: null,
	expression: null,
} as const;

// The param-change companion fixture (C02-5b; automation-expansion addition —
// explicit reason recorded in the test): a second NAMED entry whose stored
// shape differs from the first (distinguishable distillery), so the
// new-landing recompose proves it consumed the NEW re-read snapshot, never
// the first landing's snapshot reference.
function secondRow61(): EntryRow {
	return {
		id: FIXT_ID_61_SECOND,
		data: {
			...row61().data,
			name_override: "Second Pour",
			distillery: "Lagavulin",
		},
	};
}

async function flushRead61(): Promise<void> {
	await act(async () => {
		await Promise.resolve();
		await Promise.resolve();
		await Promise.resolve();
	});
}

/** The write-seam spy double: every member the page must NEVER touch. */
function seedRuntimeSpy61(): {
	writeEnqueue: ReturnType<typeof jest.fn>;
	metaGet: ReturnType<typeof jest.fn>;
	metaSet: ReturnType<typeof jest.fn>;
	draftSession: ReturnType<typeof jest.fn>;
} {
	const spies = {
		writeEnqueue: jest.fn(),
		metaGet: jest.fn(),
		metaSet: jest.fn(),
		draftSession: jest.fn(),
	};
	runtimeAccess.setStoreRuntime({
		database: {},
		meta: { get: spies.metaGet, set: spies.metaSet },
		writeQueue: { enqueue: spies.writeEnqueue },
		draft: { beginDraftSession: spies.draftSession },
	} as unknown as StoreRuntime);
	return spies;
}

function expectZeroWriteEngagement61(spies: ReturnType<typeof seedRuntimeSpy61>): void {
	expect(spies.writeEnqueue).not.toHaveBeenCalled();
	expect(spies.metaGet).not.toHaveBeenCalled();
	expect(spies.metaSet).not.toHaveBeenCalled();
	expect(spies.draftSession).not.toHaveBeenCalled();
}

function styleLayers61(style: unknown): Array<Record<string, unknown>> {
	return Array.isArray(style)
		? (style as Array<Record<string, unknown>>)
		: style !== null && typeof style === "object"
			? [style as Record<string, unknown>]
			: [];
}

/**
 * The pressability census (the 5.4 dispatch-real precedent, fiber-walking):
 * every node carrying an onPress handler, with its testID when present. The
 * walk rides ReactTestInstance.findAll so composite components (a host-only
 * props.children walk from the host root never sees them) are included.
 */
function onPressNodes61(root: {
	findAll: (predicate: (node: unknown) => boolean) => Array<{ props: Record<string, unknown> }>;
}): Array<{ testID: unknown; label: unknown }> {
	return root
		.findAll((node) => {
			const props = (node as { props?: Record<string, unknown> }).props;
			return props !== undefined && props !== null && props.onPress !== undefined;
		})
		.map((node) => ({ testID: node.props.testID, label: node.props.accessibilityLabel }));
}

describe("Story 6.1 share: entry point, read-only, zero telemetry (6.1-COMP-001)", () => {
	beforeEach(() => {
		mockRead61.mockReset();
		mockRead61.mockImplementation(async () => null);
		// The C02-6 seam spy keeps its wrapped real implementation across tests
		// (clearAllMocks discipline — only the recorded calls reset).
		mockProjectShareInputs61.mockClear();
		__control.reset();
		runtimeAccess.setStoreRuntime(null);
	});

	afterEach(() => {
		jest.restoreAllMocks();
		__control.reset();
		runtimeAccess.setStoreRuntime(null);
		mockRead61.mockReset();
		mockRead61.mockImplementation(async () => null);
	});

	// C01-1 — the entered-from-nowhere negative (compile-time evidence, never
	// behaviour): EXACTLY ONE production push site opens /entry/<id>/share —
	// the detail action bar's ID-only encodeURIComponent push — and ZERO other
	// production navigators. Fail-closed on ambiguity: a second site, a
	// params-carrying push, or a Link href fails the census. GREEN-NOW: the
	// site was verified at story creation (verify, don't rebuild).
	test("6.1-COMP-001 C01-1 [P1] single-push-site census: exactly ONE production navigator of /entry/<id>/share — the detail action bar's ID-only encodeURIComponent push (entered from nowhere else)", () => {
		const appRoot = join(__dirname, "..", "..", "..");
		const roots = [join(appRoot, "app"), join(appRoot, "src")];
		const sources: string[] = [];
		const walk = (dir: string): void => {
			for (const entry of readdirSync(dir, { withFileTypes: true })) {
				const full = join(dir, entry.name);
				if (entry.isDirectory()) {
					if (entry.name === "__mocks__" || entry.name === "node_modules") continue;
					walk(full);
				} else if (/\.(ts|tsx)$/.test(entry.name) && !/\.test\.(ts|tsx)$/.test(entry.name)) {
					sources.push(full);
				}
			}
		};
		for (const root of roots) walk(root);
		expect(sources.length).toBeGreaterThan(0);

		// The census is nav-call-scoped (comments never trip it) and
		// fail-closed on ambiguity: the statement capture runs to the closing
		// quote so a params-carrying push fails the ID-only shape check.
		const navSharePattern = /(?:push|navigate|replace)\(\s*[`'"][^`'"]*\/share[^`'"]*[`'"]/;
		const idOnlyPush = /^push\(`\/entry\/\$\{encodeURIComponent\([^)]*\)\}\/share`$/;
		const linkSharePattern = /href=\{?[`'"][^`'"]*\/share/;
		const sites: Array<{ file: string; statement: string }> = [];
		let scanned = 0;
		for (const file of sources) {
			const text = readFileSync(file, "utf8");
			scanned += 1;
			const navMatches = text.match(new RegExp(navSharePattern, "g")) ?? [];
			for (const match of navMatches) {
				sites.push({ file, statement: match });
			}
			expect(linkSharePattern.test(text)).toBe(false);
		}
		expect(scanned).toBeGreaterThan(0);
		expect(sites).toHaveLength(1);
		expect(sites[0]!.file.replace(/\\/g, "/").endsWith("entry/[id].tsx")).toBe(true);
		expect(idOnlyPush.test(sites[0]!.statement)).toBe(true);
		// Non-vacuity teeth: a planted params-carrying second site IS
		// recognized by the nav census AND rejected by the ID-only shape check
		// (fail-closed on ambiguity; the planted probe's template-curly is
		// intentional probe text, not interpolation).
		// biome-ignore lint/suspicious/noTemplateCurlyInString: planted second-site probe text
		const plantedStatement = "router.push(`/entry/${encodeURIComponent(id)}/share?x=1`)";
		expect(navSharePattern.test(plantedStatement)).toBe(true);
		expect(idOnlyPush.test(plantedStatement.slice(plantedStatement.indexOf("push")))).toBe(false);
	});

	// C01-2 — route-param-only consumption (FR-35 "never trusts passed-in
	// data"): the [id] route param is the only entry identity input; no props
	// accepted (rendered with zero props), no passed-in data consumed. The
	// body renders from ITS re-read snapshot through the production seam.
	test("6.1-COMP-001 C01-2 [P1] route-param-only consumption: the body renders from ITS re-read snapshot, the read double receives exactly (query, id), and a planted passed-in param never reaches the body", async () => {
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61, planted_payload: PLANTED_PASSED_IN_DATA_61 });
		render(<EntryShare61 />);
		await flushRead61();
		// The body re-reads through the seam on landing.
		expect(mockRead61.mock.calls.length).toBeGreaterThan(0);
		// The read received EXACTLY (query, id) — the route param and nothing else.
		const firstCall = mockRead61.mock.calls[0]!;
		expect(firstCall).toHaveLength(2);
		expect(firstCall[1]).toBe(FIXT_ID_61);
		expect(typeof (firstCall[0] as { queryRows: unknown }).queryRows).toBe("function");
		// The planted passed-in data never reaches the body (FR-35 negative).
		const bodyTexts = screen
			.UNSAFE_getAllByType(Text as never)
			.flatMap((node: { props: { children?: unknown } }) => stringChildren(node));
		expect(bodyTexts.join(" ")).not.toContain(PLANTED_PASSED_IN_DATA_61);
	});

	// C01-3 — the re-read discipline: ONE fresh read per landing
	// (mount/param-change) with cancelled stale suppression. 6.2 RE-PIN
	// (sanctioned, explicit reason — D10): Story 6.2's return-from-Edit
	// recompose ADDS a landing-class focus-return re-read on every GENUINE
	// focus return (6.2-COMP-001 C01-3 owns that arm), superseding 6.1's
	// blanket no-focus-return rule. This arm keeps its original assertions
	// byte-identical and now pins the NARROWER truth that survives D10: a
	// focus event that does not match the page's own focus context (the
	// harness focuses the route name, not the bare-render "root" context) is
	// NOT a focus return for this page — no re-read fires, and the D10
	// return path is proven separately with the matching focus name.
	test("6.1-COMP-001 C01-3 [P1] re-read seam: exactly one fresh read per landing through readEntryRow(createStoreQuery(), id), a param-change re-read, and NO focus-return re-read", async () => {
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		expect(mockRead61).toHaveBeenCalledTimes(1);
		expect(mockRead61.mock.calls[0]).toHaveLength(2);
		// A param change is a NEW landing: one fresh re-read.
		__control.setParams({ id: FIXT_ID_61_SECOND });
		await flushRead61();
		expect(mockRead61).toHaveBeenCalledTimes(2);
		expect(mockRead61.mock.calls[1]![1]).toBe(FIXT_ID_61_SECOND);
		// 6.2 re-pin: a focus event under a NON-MATCHING screen name is not a
		// focus return for this page (the genuine-return re-read is D10's,
		// pinned by 6.2-COMP-001 C01-3 with the matching focus name).
		__control.focus("entry/[id]/share");
		await flushRead61();
		expect(mockRead61).toHaveBeenCalledTimes(2);
		__control.focus(null);
		await flushRead61();
		expect(mockRead61).toHaveBeenCalledTimes(2);
	});

	// C01-4 — the read-only invariant (E6-R03): across open → target switches
	// → exit the write-queue/draft/meta doubles record ZERO engagement.
	// Planted-probe teeth first (a planted engagement IS caught), then the
	// flow traversal over the landed target rows.
	test("6.1-COMP-001 C01-4 [P1] zero-write invariant: open → target switches → exit record ZERO write-queue/draft/meta engagement (planted-probe teeth)", async () => {
		const spies = seedRuntimeSpy61();
		// Teeth: the doubles genuinely record engagement.
		spies.writeEnqueue("planted-write");
		spies.metaGet("planted-key");
		spies.metaSet("planted-key", "planted-value");
		spies.draftSession();
		expect(spies.writeEnqueue).toHaveBeenCalledTimes(1);
		expect(spies.metaGet).toHaveBeenCalledTimes(1);
		expect(() => expectZeroWriteEngagement61(spies)).toThrow();
		spies.writeEnqueue.mockClear();
		spies.metaGet.mockClear();
		spies.metaSet.mockClear();
		spies.draftSession.mockClear();
		expectZeroWriteEngagement61(spies);
		// The flow traversal: open → switches → exit.
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		expect(screen.queryByTestId("share-target-friend")).not.toBeNull();
		await user().press(screen.getByTestId("share-target-ai-find-similar"));
		await user().press(screen.getByTestId("share-target-friend"));
		expectZeroWriteEngagement61(spies);
		// Exit leaves the store untouched.
		__control.reset();
		expectZeroWriteEngagement61(spies);
	});

	// C01-5 — zero telemetry (NFR-13/PRD §4.6): no analytics/telemetry import
	// anywhere in the share page + its data modules (static, compile-time), no
	// instrumentation call on open or on any target switch (behavioural).
	// Static half with planted teeth; behavioural traversal over the landed rows.
	test("6.1-COMP-001 C01-5 [P1] zero telemetry: no analytics/telemetry import in the share page + its data modules (planted-teeth static scan) and no instrumentation on open or switch", async () => {
		const appRoot = join(__dirname, "..", "..", "..");
		const dataDir = join(appRoot, "src", "data");
		const telemetryPattern =
			/(analytics|telemetry|segment|amplitude|posthog|sentry|mixpanel|bugsnag|trackEvent|logEvent)/i;
		// Teeth: the matcher genuinely recognizes a planted telemetry import.
		expect(telemetryPattern.test("import { track } from 'fake-analytics-sdk';")).toBe(true);
		const sources = [join(appRoot, "app", "entry", "[id]", "share.tsx")];
		for (const entry of readdirSync(dataDir, { withFileTypes: true })) {
			if (entry.isFile() && /\.ts$/.test(entry.name) && !/\.test\.ts$/.test(entry.name)) {
				sources.push(join(dataDir, entry.name));
			}
		}
		expect(sources.length).toBeGreaterThan(0);
		let scanned = 0;
		for (const file of sources) {
			const text = readFileSync(file, "utf8");
			scanned += 1;
			expect(telemetryPattern.test(text)).toBe(false);
		}
		expect(scanned).toBeGreaterThan(0);
		// Behavioural half: open + a target switch record no instrumentation
		// through any store seam (the only sinks a page could record through).
		const spies = seedRuntimeSpy61();
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		expect(screen.queryByTestId("share-target-friend")).not.toBeNull();
		await user().press(screen.getByTestId("share-target-ai-find-similar"));
		expectZeroWriteEngagement61(spies);
	});
});

describe("Story 6.1 share: body render matrix (6.1-COMP-002)", () => {
	beforeEach(() => {
		mockRead61.mockReset();
		mockRead61.mockImplementation(async () => null);
		// The C02-6 seam spy keeps its wrapped real implementation across tests
		// (clearAllMocks discipline — only the recorded calls reset).
		mockProjectShareInputs61.mockClear();
		__control.reset();
		runtimeAccess.setStoreRuntime(null);
	});

	afterEach(() => {
		jest.restoreAllMocks();
		__control.reset();
		runtimeAccess.setStoreRuntime(null);
		mockRead61.mockReset();
		mockRead61.mockImplementation(async () => null);
	});

	// C02-1 — preserved chrome (E6-R08): back-only DrillInHeader titled by the
	// SAME frozen entryDetailShareLabel cell; outside (tabs). GREEN-NOW pin:
	// the chrome clause is preserved, not rebuilt.
	test("6.1-COMP-002 C02-1 [P1] preserved chrome: back-only DrillInHeader titled by the SAME frozen entryDetailShareLabel cell, no tab/global chrome — byte-identical with the 4.6 stub chrome", async () => {
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		expect(screen.queryByTestId("drill-in-header")).toBeTruthy();
		expect(screen.getAllByTestId("drill-in-header-exit")).toHaveLength(1);
		expect(screen.queryByTestId("global-bottom-bar")).toBeNull();
		expect(screen.queryByTestId("global-header")).toBeNull();
		expect(screen.getByTestId("drill-in-header-title").props.children).toBe(
			strings.entryDetailShareLabel,
		);
	});

	// C02-2 — firstReadLanded bare chrome: pre-first-commit the page is bare
	// chrome ONLY (no body paint from uninitialized state); the gate never
	// resets. Post-commit the body owns the paint.
	test("6.1-COMP-002 C02-2 [P1] firstReadLanded bare chrome: pre-first-commit the page is bare chrome only (no body paint; no placeholder, no target rows)", async () => {
		mockRead61.mockImplementation(() => new Promise<never>(() => undefined));
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		// The tombstoned placeholder body paints before any read commit — never.
		expect(screen.queryByText(strings.entrySharePlaceholderBody)).toBeNull();
		// No target rows paint pre-commit either.
		expect(screen.queryByTestId("share-target-friend")).toBeNull();
	});

	// C02-3 — error funnels (E6-R07): missing, rejected, and unreadable
	// re-reads ALL funnel to the SAME full-page QuietError
	// (errorEntryNotFound/errorEntryNotFoundAction → router.back();
	// ERR_ENTRY_NOT_FOUND never rendered). 6.1 w1 remediation
	// (c02-3-funnel-claims-unasserted): every arm now PROVES the claims it
	// names — the exclusivity census (the error state is the page's ONLY
	// content), the never-rendered internal code, and the recovery action's
	// exactly-one-back routing.
	//
	// 6.4 SANCTIONED RE-PIN (explicit reason, recorded — never silent): the
	// w1 "fail-closed-module-error" arm (a non-string stored identity fact —
	// `distillery: 42`) LEAVES this read-stage matrix. Story 6.4's D6
	// re-partition (the epics' FR-40, superseding the 6.1 w1 single-funnel
	// disposition and 6.2 D9's no-re-partition clause) routes that
	// COMPOSITION-path class to the NEW compose-failed arm; the class is
	// pinned there by the 6.4-COMP-003 arms (C03-1/C03-4 exercise the exact
	// same fixture class through decideTargetAvailability). The five
	// READ-stage arms below stay byte-identical.
	test("6.1-COMP-002 C02-3 [P1] error funnels: missing, rejected, and unreadable re-reads all commit the SAME full-page QuietError as the ONLY content — exclusivity census, ERR code never rendered, the action routes exactly one back", async () => {
		const arms: Array<[string, () => void]> = [
			["missing", () => mockRead61.mockResolvedValue(null)],
			["rejected", () => mockRead61.mockRejectedValue(new Error("6.1 harness: read rejection"))],
			["unreadable-blank-type", () => mockRead61.mockResolvedValue(row61({ type: "" }))],
			[
				"unreadable-foreign-verdict",
				() => mockRead61.mockResolvedValue(row61({ verdict: "Transcendent" })),
			],
			[
				"unreadable-unparseable-logged-at",
				() => mockRead61.mockResolvedValue(row61({ logged_at: "not-a-timestamp" })),
			],
		];
		let checked = 0;
		const checkedArms: string[] = [];
		for (const [name, seed] of arms) {
			seed();
			__control.setParams({ id: FIXT_ID_61 });
			const arm = render(<EntryShare61 />);
			await flushRead61();
			// The committed error arm renders.
			expect(screen.queryByTestId("quiet-error")).not.toBeNull();
			expect(screen.queryByText(strings.errorEntryNotFound)).not.toBeNull();
			// Exclusivity census (per arm): NO target rows, NO body furniture —
			// the painted texts are exactly the chrome title + the error pair,
			// and the pressables are exactly the chrome exit + the error action.
			for (const target of TARGET_TEST_IDS_61) {
				expect(screen.queryByTestId(target)).toBeNull();
			}
			const bodyTexts = screen
				.UNSAFE_getAllByType(Text as never)
				.flatMap((node: { props: { children?: unknown } }) => stringChildren(node))
				.filter((value: string) => value !== strings.entryDetailShareLabel && value !== "←");
			expect([...bodyTexts].sort()).toEqual(
				[strings.errorEntryNotFound, strings.errorEntryNotFoundAction].sort(),
			);
			const pressables = onPressNodes61(screen.root);
			expect(pressables).toHaveLength(2);
			expect(pressables.some((node) => node.label === strings.backActionLabel)).toBe(true);
			expect(pressables.some((node) => node.label === strings.errorEntryNotFoundAction)).toBe(true);
			// The internal code is never rendered (NFR-9) — no ERR_ code reaches
			// any painted text anywhere on the page.
			expect(screen.queryByText("ERR_ENTRY_NOT_FOUND")).toBeNull();
			for (const text of bodyTexts) {
				expect(text.startsWith("ERR_")).toBe(false);
			}
			// The recovery action routes EXACTLY once back (never push/navigate)
			// — the previously comment-only claim is now a pinned behavior. The
			// press is scoped to the QuietError subtree: the frozen action label
			// ("Back") is byte-identical with the chrome exit's backActionLabel,
			// so the page-level role query is ambiguous by design; inside the
			// error surface the action is the ONLY button.
			const callsBefore = __control.calls.length;
			const errorAction = within(screen.getByTestId("quiet-error")).getByRole("button");
			expect(errorAction.props.accessibilityLabel).toBe(strings.errorEntryNotFoundAction);
			await user().press(errorAction);
			expect(__control.calls.slice(callsBefore).map((call) => call.method)).toEqual(["back"]);
			arm.unmount();
			checked += 1;
			checkedArms.push(name);
		}
		expect(checked).toBe(arms.length);
		expect(checkedArms).toEqual(arms.map(([armName]) => armName));
	});

	// C02-4 — the three page-local radio rows (UX-DR9; FR-36 order;
	// single-select; control-state exposure; no announcement on switch;
	// 44pt/48dp targets).
	test("6.1-COMP-002 C02-4 [P1] three radio rows in FR-36 order with single-select control-state exposure, no announcement on switch, and platform minimum touch targets", async () => {
		const announceSpy = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		const rows = screen.getAllByTestId(/^share-target-/);
		expect(rows).toHaveLength(3);
		// FR-36 order + frozen labels as the rows' accessible names.
		expect(TARGET_TEST_IDS_61).toHaveLength(3);
		expect(rows.map((row) => row.props.testID)).toEqual([...TARGET_TEST_IDS_61]);
		expect(rows[0]!.props.accessibilityLabel).toBe(FRIEND_LABEL_61);
		expect(rows[1]!.props.accessibilityLabel).toBe(FIND_SIMILAR_LABEL_61);
		expect(rows[2]!.props.accessibilityLabel).toBe(BUY_LABEL_61);
		// Radio semantics: role radio + selected control state on the default.
		for (const row of rows) {
			expect(row.props.accessibilityRole).toBe("radio");
		}
		expect(rows[0]!.props.accessibilityState).toMatchObject({ selected: true });
		// 6.1 w1 remediation (c02-7 named-control rider): the NAMED buy row is
		// ENABLED — disabled:false is pinned here over the named fixture. The
		// exact-name pins below bind the NAMED state (named rows stay
		// reason-free); the DISABLED row's composed accessible name
		// (label, reason — both frozen cells verbatim) is pinned at C02-7
		// (6.1 w1 remediation a11y-buy-reason-not-exposed).
		expect(rows[2]!.props.accessibilityState).toMatchObject({ disabled: false });
		// Platform minimum touch targets on every row.
		for (const row of rows) {
			const dimensions = styleLayers61(row.props.style);
			expect(
				dimensions.some((layer) => typeof layer.minWidth === "number" && layer.minWidth >= 44),
			).toBe(true);
			expect(
				dimensions.some((layer) => typeof layer.minHeight === "number" && layer.minHeight >= 44),
			).toBe(true);
		}
		// Single-select: switching moves the selected control state.
		await user().press(screen.getByTestId("share-target-ai-find-similar"));
		expect(
			screen.getByTestId("share-target-ai-find-similar").props.accessibilityState,
		).toMatchObject({ selected: true });
		expect(screen.getByTestId("share-target-friend").props.accessibilityState).toMatchObject({
			selected: false,
		});
		// No announcement utterance on switch — control state is the exposure.
		expect(announceSpy).not.toHaveBeenCalled();
	});

	// C02-2b — 6.1 remediation wave 1 (c02-2-gate-never-resets-unproven;
	// sanctioned post-plan case-ID precedent C02-5b, explicit reason recorded):
	// the bare-chrome gate is MONOTONIC — a param-change landing whose re-read
	// is still pending must HOLD the previous committed body, never revert to
	// bare chrome (the 4.4/5.2 hold precedent, now pinned for the share page).
	test("6.1-COMP-002 C02-2b [P1] the firstReadLanded gate never resets mid-param-change: with the new landing's re-read still pending, the previous committed body holds (no bare-chrome reversion)", async () => {
		mockRead61.mockImplementation((_query, id) =>
			id === FIXT_ID_61
				? Promise.resolve(row61())
				: (new Promise<never>(() => undefined) as Promise<EntryRow | null>),
		);
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		expect(screen.queryByTestId("share-target-friend")).not.toBeNull();
		expect(mockRead61).toHaveBeenCalledTimes(1);
		// The param change starts a NEW landing whose re-read never resolves...
		__control.setParams({ id: FIXT_ID_61_SECOND });
		await flushRead61();
		expect(mockRead61).toHaveBeenCalledTimes(2);
		expect(mockRead61.mock.calls[1]![1]).toBe(FIXT_ID_61_SECOND);
		// ...and the previous body HOLDS — the monotonic gate never resets
		// (no bare-chrome reversion mid-landing), the held selection included.
		expect(screen.queryByTestId("share-target-friend")).not.toBeNull();
		expect(screen.getByTestId("share-target-friend").props.accessibilityState).toMatchObject({
			selected: true,
		});
		// The pending landing fires no recompose (nothing commits).
		expect(mockProjectShareInputs61).toHaveBeenCalledTimes(1);
	});

	// C02-5 — default-target every open (no target memory of any kind): Tell a
	// friend pre-selected on EVERY open; a remount resets to Tell a friend;
	// the persistence import-census negative rides planted teeth.
	test("6.1-COMP-002 C02-5 [P1] default-target every open: Tell a friend pre-selected on EVERY open and a remount resets to it; no persistence/route-param/module-memo target memory (import-census negative)", async () => {
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		const first = render(<EntryShare61 />);
		await flushRead61();
		expect(screen.queryByTestId("share-target-friend")).not.toBeNull();
		expect(screen.getByTestId("share-target-friend").props.accessibilityState).toMatchObject({
			selected: true,
		});
		// A remount resets to Tell a friend (no module memory).
		await user().press(screen.getByTestId("share-target-ai-find-similar"));
		first.unmount();
		const second = render(<EntryShare61 />);
		await flushRead61();
		expect(screen.getByTestId("share-target-friend").props.accessibilityState).toMatchObject({
			selected: true,
		});
		second.unmount();
		// Import-census negative (planted teeth): no persistence/serializer
		// machinery in the page source.
		const persistencePattern =
			/(AsyncStorage|SecureStore|MMKV|localStorage|sessionStorage|SharedPreferences)/;
		expect(
			persistencePattern.test(
				"import AsyncStorage from '@react-native-async-storage/async-storage';",
			),
		).toBe(true);
		const shareSource = readFileSync(join(__dirname, "share.tsx"), "utf8");
		expect(persistencePattern.test(shareSource)).toBe(false);
	});

	// C02-6 — recompose trigger: the seam fires at open (default target) AND
	// on every switch, synchronously and locally. Observation seam: the
	// DEV-phase injection landed above (the 5.1 derivation-spy precedent).
	test("6.1-COMP-002 C02-6 [P1] recompose trigger: the seam fires at open (default target) and on every switch with (snapshot, target) — synchronous, no store access, no spinner", async () => {
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		expect(screen.queryByTestId("share-target-friend")).not.toBeNull();
		// AT OPEN: exactly one seam invocation for the default target.
		expect(mockProjectShareInputs61).toHaveBeenCalledTimes(1);
		expect(mockProjectShareInputs61.mock.calls[0]).toHaveLength(2);
		expect(mockProjectShareInputs61.mock.calls[0]![1]).toBe("friend");
		// The seam consumed the RE-READ snapshot (the committed row's stored
		// data), never a passed-in payload or a projection output.
		expect(mockProjectShareInputs61.mock.calls[0]![0]).toMatchObject({ distillery: "Ardbeg" });
		// ON EVERY SWITCH: the SAME re-read snapshot recomposes for the tapped
		// target — the structural reset (no edit-carry input exists at the seam).
		await user().press(screen.getByTestId("share-target-ai-find-similar"));
		expect(mockProjectShareInputs61).toHaveBeenCalledTimes(2);
		expect(mockProjectShareInputs61.mock.calls[1]![1]).toBe("ai-find-similar");
		expect(mockProjectShareInputs61.mock.calls[1]![0]).toBe(
			mockProjectShareInputs61.mock.calls[0]![0],
		);
		await user().press(screen.getByTestId("share-target-friend"));
		expect(mockProjectShareInputs61).toHaveBeenCalledTimes(3);
		expect(mockProjectShareInputs61.mock.calls[2]![1]).toBe("friend");
		expect(mockProjectShareInputs61.mock.calls[2]![0]).toBe(
			mockProjectShareInputs61.mock.calls[0]![0],
		);
		// Synchronous and local: no spinner ever paints (the recompose is a
		// synchronous page-local transition — no store access, no network).
		expect(screen.UNSAFE_queryAllByType(ActivityIndicator as never)).toHaveLength(0);
	});

	// C02-5b — the param-change landing arm of "pre-selected on EVERY open"
	// (automation-expansion addition; EXPLICIT reason, never a silent
	// extension): the locked implementation semantics read "every open" as
	// every LANDING — mount AND param-change re-read (the DEV-phase correction
	// 2 lock) — but the planned cases pinned only the remount arm (C02-5) and
	// the re-read CALL (C01-3). The param-change arm — the selection RESETS to
	// Tell a friend and the seam RECOMPOSES consuming the NEW snapshot — had
	// no executable assertion. This companion pins it; no existing pin is
	// touched (the 5.5 C01-8 precedent for sanctioned post-plan case IDs).
	test("6.1-COMP-002 C02-5b [P1] a param-change landing is a NEW open: the selection resets to Tell a friend and the seam recomposes consuming the NEW re-read snapshot — no target memory across a param-change landing", async () => {
		mockRead61.mockImplementation(async (_query, id) =>
			id === FIXT_ID_61 ? row61() : secondRow61(),
		);
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		// Baseline: the default target is selected at the first landing.
		expect(screen.getByTestId("share-target-friend").props.accessibilityState).toMatchObject({
			selected: true,
		});
		// Move the selection away from the default (find-similar): the seam
		// recomposes for it (open + switch = two recorded calls so far).
		await user().press(screen.getByTestId("share-target-ai-find-similar"));
		expect(
			screen.getByTestId("share-target-ai-find-similar").props.accessibilityState,
		).toMatchObject({ selected: true });
		expect(mockProjectShareInputs61).toHaveBeenCalledTimes(2);
		// A param change is a NEW landing: one fresh re-read for the new id...
		__control.setParams({ id: FIXT_ID_61_SECOND });
		await flushRead61();
		expect(mockRead61).toHaveBeenCalledTimes(2);
		expect(mockRead61.mock.calls[1]![1]).toBe(FIXT_ID_61_SECOND);
		// ...the selection RESETS to Tell a friend (the pre-switch selection
		// never survives a new landing — no target memory of any kind)...
		expect(screen.getByTestId("share-target-friend").props.accessibilityState).toMatchObject({
			selected: true,
		});
		expect(
			screen.getByTestId("share-target-ai-find-similar").props.accessibilityState,
		).toMatchObject({ selected: false });
		// ...and the seam recomposes for the DEFAULT target consuming the NEW
		// snapshot (a different object carrying the second entry's stored
		// shape — the structural reset rides every landing, not only mounts).
		expect(mockProjectShareInputs61).toHaveBeenCalledTimes(3);
		expect(mockProjectShareInputs61.mock.calls[2]![1]).toBe("friend");
		expect(mockProjectShareInputs61.mock.calls[2]![0]).toMatchObject({ distillery: "Lagavulin" });
		expect(mockProjectShareInputs61.mock.calls[2]![0]).not.toBe(
			mockProjectShareInputs61.mock.calls[0]![0],
		);
	});

	// C02-7 — disabled buy row (E6-R10): unnamed entry → the buy row renders
	// DISABLED (never hidden) with the frozen reason "needs a logged name";
	// friend + find-similar remain enabled. 6.1 w1 remediation
	// (a11y-buy-reason-not-exposed + c02-7-named-control-existential-only):
	// the reason rides an ACCESSIBLE channel (the host's composed accessible
	// name carries BOTH frozen cells verbatim) and the named-entry control is
	// an ISOLATED tree that pins enabled+reason-free semantics.
	test("6.1-COMP-002 C02-7 [P1] disabled buy row: unnamed → the buy row renders DISABLED with the frozen reason composed into the host's accessible name, friend and find-similar stay enabled and reason-free; named (isolated tree) → buy enabled and reason-free", async () => {
		mockRead61.mockResolvedValue(row61({ ...UNNAMED_61 }));
		__control.setParams({ id: FIXT_ID_61 });
		const unnamed = render(<EntryShare61 />);
		await flushRead61();
		expect(screen.queryByTestId("share-target-ai-buy")).not.toBeNull();
		// Disabled, never hidden — the row carries the disabled state + reason.
		expect(screen.getByTestId("share-target-ai-buy").props.accessibilityState).toMatchObject({
			disabled: true,
			selected: false,
		});
		expect(screen.queryByText(BUY_REASON_61 as string)).not.toBeNull();
		// 6.1 w1 remediation (a11y-buy-reason-not-exposed): the host's
		// accessible name composes BOTH frozen cells verbatim (label, reason —
		// punctuation-only join, no new copy cell, no rewording), so the
		// disabled buy row's reason is never invisible to assistive technology;
		// the visible reason Text stays accessible={false} (merged-element
		// house rule). Native AT traversal stays pending/no-claim.
		expect(screen.getByTestId("share-target-ai-buy").props.accessibilityLabel).toBe(
			`${BUY_LABEL_61}, ${BUY_REASON_61}`,
		);
		// The other two targets remain available AND reason-free (named rows /
		// available rows never compose the reason into their accessible name).
		expect(screen.getByTestId("share-target-friend").props.accessibilityState).toMatchObject({
			disabled: false,
		});
		expect(
			screen.getByTestId("share-target-ai-find-similar").props.accessibilityState,
		).toMatchObject({ disabled: false });
		expect(screen.getByTestId("share-target-friend").props.accessibilityLabel).toBe(
			FRIEND_LABEL_61,
		);
		expect(screen.getByTestId("share-target-ai-find-similar").props.accessibilityLabel).toBe(
			FIND_SIMILAR_LABEL_61,
		);
		// Named-entry control — 6.1 w1 remediation
		// (c02-7-named-control-existential-only): the named tree is ISOLATED
		// (the unnamed tree is unmounted first, so no query can match the old
		// disabled row) and pins the enabled semantics that falsify a
		// hardcoded-disabled buy row: disabled:false + selected:false, the bare
		// label accessible name, and NO reason text anywhere.
		unnamed.unmount();
		mockRead61.mockResolvedValue(row61());
		const named = render(<EntryShare61 />);
		await flushRead61();
		const namedBuy = screen.getByTestId("share-target-ai-buy");
		expect(namedBuy.props.accessibilityState).toMatchObject({
			disabled: false,
			selected: false,
		});
		expect(namedBuy.props.accessibilityLabel).toBe(BUY_LABEL_61);
		expect(screen.queryByText(BUY_REASON_61 as string)).toBeNull();
		named.unmount();
	});

	// C02-8 — zero-button-role census over non-target body: the radio rows are
	// the page's only pressables at 6.1 (no preview bubble, no send button, no
	// edit affordance). GREEN-NOW negative census with planted teeth (the
	// drill-in exit IS found by the walker).
	test("6.1-COMP-002 C02-8 [P1] zero-button-role census over non-target body: every onPress node is the drill-in exit or a target radio row; every button-role node is the chrome exit — the radio rows are the page's only pressables", async () => {
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		const pressables = onPressNodes61(screen.root);
		// Teeth: the walker genuinely finds the drill-in exit.
		expect(pressables.length).toBeGreaterThanOrEqual(1);
		expect(pressables.some((node) => node.label === strings.backActionLabel)).toBe(true);
		// 6.3 SANCTIONED RE-PIN (explicit reason, recorded — never silent): the
		// AC-owned ✎ Edit preview toggle (6.3-COMP-002 C02-1; FR-38) is the ONE
		// admitted additional onPress class — a page-local merged-element
		// Pressable identified by its composed frozen-cell accessible name
		// ("✎" + "Edit"; a rename is a sanctioned explicit re-pin). Every OTHER
		// new onPress node still fails; the census's anti-invention intent is
		// intact.
		const isEditToggle63 = (label: unknown): boolean =>
			typeof label === "string" && label.includes("✎") && label.includes("Edit");
		// 6.4 SANCTIONED RE-PIN (explicit reason, recorded — never silent): the
		// AC-owned send control (6.4-COMP-001 C01-1; FR-39) is the ONE further
		// admitted onPress/button-role class — the bottom ActionBar's
		// merged-element host identified by its composed frozen-cell accessible
		// name ("↑" + "Share…"; consumed entryDetailShareIcon + additive
		// shareSendLabel). Every OTHER new onPress/button-role node still
		// fails; the census's anti-invention intent is intact.
		const isSendControl64 = (label: unknown): boolean =>
			typeof label === "string" && label.includes("↑") && label.includes("Share…");
		// Census: every onPress node is the chrome exit, a target row, the
		// admitted edit toggle, or the admitted send control.
		for (const node of pressables) {
			const isChromeExit = node.label === strings.backActionLabel;
			const isTargetRow =
				typeof node.testID === "string" && node.testID.startsWith("share-target-");
			expect(
				isChromeExit || isTargetRow || isEditToggle63(node.label) || isSendControl64(node.label),
			).toBe(true);
		}
		// Button roles belong to the chrome exit plus the SAME single admitted
		// toggle (the toggle is a button-role merged element per C02-1 and the
		// DrillInHeader-exit house precedent — the census tooth's intent, no
		// unaccounted button-role controls, is preserved by the explicit
		// admission; every other button-role node still fails). The 6.4 send
		// control joins the admission per the re-pin above.
		const buttons = screen.queryAllByRole("button");
		for (const button of buttons) {
			const label = button.props.accessibilityLabel;
			expect(
				label === strings.backActionLabel || isEditToggle63(label) || isSendControl64(label),
			).toBe(true);
		}
	});

	// C02-9 — tombstone: the placeholder body never renders once the verified
	// body landed (retained only as a never-renders anti-regression oracle).
	test("6.1-COMP-002 C02-9 [P1] tombstone: entrySharePlaceholderBody never renders (retained only as a never-renders anti-regression oracle)", async () => {
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		expect(screen.queryByText(strings.entrySharePlaceholderBody)).toBeNull();
	});

	// C02-10 — no-extra-furniture census (the 4.4-C06 precedent): no loading
	// state, no skeleton, no pull-to-refresh, no toast anywhere. GREEN-NOW
	// negative census.
	test("6.1-COMP-002 C02-10 [P1] no-extra-furniture census: no loading spinner, no skeleton, no pull-to-refresh, no toast anywhere in the share body", async () => {
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		expect(screen.UNSAFE_queryAllByType(ActivityIndicator as never)).toHaveLength(0);
		expect(screen.UNSAFE_queryAllByType(RefreshControl as never)).toHaveLength(0);
		const bodyTexts = screen
			.UNSAFE_getAllByType(Text as never)
			.flatMap((node: { props: { children?: unknown } }) => stringChildren(node))
			.filter((value: string) => value !== strings.entryDetailShareLabel && value !== "←");
		for (const text of bodyTexts) {
			expect(text.toLowerCase()).not.toContain("loading");
			expect(text.toLowerCase()).not.toContain("skeleton");
			expect(text.toLowerCase()).not.toContain("toast");
		}
	});
});

// ---------------------------------------------------------------------------
// Story 6.2 ATDD RED scaffold — 6.2-COMP-001 sparse-name flow (test-design-
// story-6-2 §L2; interleave contract). ADDITIVE ONLY: every 6.1 pin above is
// untouched — the single sanctioned C01-3 re-pin (D10's focus-return re-read
// supersedes 6.1's no-focus-return clause) is DEV's to land with an explicit
// 6.2 reason; this scaffold asserts the NEW behavior in NEW arms.
//
// RED reason (behavioral): the page body is the verified 6.1 body — no
// sparse-name note, no Edit push, no focus-return re-read, no composed-TEXT
// step exists. The arms go green only after DEV Tasks 2+5 both land.
//
// The compose-TEXT observer is a second requireActual-wrapped spy over the
// public-entry `composeSharePayload` export (the C02-6 seam-spy precedent;
// brief §3). At RED the export does not exist, so the spy wraps undefined —
// `jest.fn(undefined)` records nothing and the arms RED on the page's
// behavior; once DEV lands the export the spy wraps the REAL composer
// (never stubbed). `@forgetfuldrinker/domain` import order is frozen above
// with a compile-time-stripped statement (jest-hoist rule).
// ---------------------------------------------------------------------------
jest.mock("@forgetfuldrinker/domain", () => {
	const actual = jest.requireActual<Record<string, unknown>>("@forgetfuldrinker/domain");
	return {
		...actual,
		composeSharePayload: jest.fn(
			actual.composeSharePayload as ((...args: unknown[]) => unknown) | undefined,
		),
	};
});

const FIXT_ID_62 = "FIXT-ENTRY-6201";
const FIXT_ID_62_SECOND = "FIXT-ENTRY-6202";
// Frozen cell 18 bytes (story spec §Frozen-copy inventory; the string-table
// key name is DEV-final — the BYTES bind, so the arm pins the literal).
const NOTE_BYTES_62 = "No name logged yet — add one in Edit for a findable share.";

const unnamedRow62 = (overrides: Record<string, unknown> = {}): EntryRow =>
	row61({ name_override: null, distillery: null, expression: null, ...overrides });

// ---------------------------------------------------------------------------
// Story 6.3 ATDD RED scaffold — 6.3-COMP-001/002/003 preview bubble +
// session-local edit + whitespace revert (test-design-story-6-3 §L2; the
// binding interleave contract, epics.md L1216). ADDITIVE ONLY: every 6.1/6.2
// pin above stays byte-green except the SINGLE sanctioned 6.2-COMP-001 C01-4
// re-pin (edited in place above with its explicit 6.3 reason — the
// zero-payload-bytes negative became the byte-identity positive).
//
// RED reason (behavioral): the page body is the verified 6.2 body — no
// preview bubble, no "EXACTLY WHAT SENDS:" label, no ✎ Edit control, no edit
// mode, no multiline input exists. The arms go green only after DEV Tasks
// 3–5 land. Import/compile/skip/zero-work failures are never RED evidence.
//
// Byte-literal pins (the NOTE_BYTES_62 precedent — robust to DEV's final key
// naming; the KEY names are pinned in the CPIN block): "EXACTLY WHAT SENDS:"
// is FOUNDER-FROZEN verbatim (FR-38; the trailing colon is part of the frozen
// bytes); "✎"/"Edit" are the AC-grounded control bytes (distinct keys, never
// reused from the detail page's entryDetailEditIcon/entryDetailEditLabel).
//
// The byte-identity contract rides the EXISTING requireActual-wrapped compose
// spy (mockCompose62 — the real composer, never stubbed); the recompose-seam
// spy (mockProjectShareInputs61) and the read seam (mockRead61) are the
// locked 6.1/6.2 doubles reused, never re-registered. Fixtures ride the
// shared 6.1/6.2 corpus (row61/secondRow61).
// ---------------------------------------------------------------------------

const PREVIEW_LABEL_BYTES_63 = "EXACTLY WHAT SENDS:";
const EDIT_ICON_BYTES_63 = "✎";
const EDIT_LABEL_BYTES_63 = "Edit";
const EDIT_MARKER_A_63 = "6.3-EDIT-MARKER-A";
const EDIT_MARKER_B_63 = "6.3-EDIT-MARKER-B";
const EDIT_MARKER_C_63 = "6.3-EDIT-MARKER-C";
const EDIT_MARKER_D_63 = "6.3-EDIT-MARKER-D";
const EDIT_MARKER_E_63 = "6.3-EDIT-MARKER-E";
const EDIT_MARKER_F_63 = "6.3-EDIT-MARKER-F";
const EDIT_MARKER_G_63 = "6.3-EDIT-MARKER-G";
// Remediation wave 1 (c02-3-commit-verbatim-tooth-gap): a PADDED
// non-whitespace marker — every landed commit marker is padding-free, so a
// commit-time trim mutation is invisible to the suite. The padded bytes pin
// the D2 "committed verbatim (no trim/normalization)" invariant.
const EDIT_MARKER_PADDED_63 = `  ${EDIT_MARKER_B_63}  `;
// Remediation wave 1 (c02-2-reentry-prefill-override-leg-unpinned): a commit
// marker for the re-entry prefill arm — distinct from the C02-3/C02-5
// markers so neither mutation probe's red-set can collide with another arm.
const EDIT_MARKER_H_63 = "6.3-EDIT-MARKER-H";
// Remediation wave 1 (6-3-w1-low-01-whitespace-only-zero-width-chars
// advisory): zero-width/invisible Unicode Cf FORMAT characters — NOT
// whitespace to String.prototype.trim() — composed of ONLY such characters.
const ZERO_WIDTH_ONLY_ARMS_63 = ["\u200B", "\u2060"] as const;
const WHITESPACE_ONLY_63 = "   \n\t  ";

// The 6.4 SANCTIONED RE-PIN of the boundary negatives (explicit reason,
// recorded — never silent): the sheet-invocation seam (`Share.share`) and the
// compose-failure pair's consumption are now Story 6.4's OWN ACs (epics.md
// L1237–1249), so those markers LEAVE the forbidden list — the seam's shape
// and the pair's bytes are pinned positively by the 6.4 arms + CPIN-6.4b.
// What STAYS forbidden forever: the `expo-sharing` module (D1 — not installed;
// its file-URI API would force a write surface), any custom `ShareSheet`
// component (the OS sheet is the only send path), and the token
// ERR_SHARE_SEND_FAILED (AD-9 — the code must never exist).
const NEVER_ADOPT_SHEET_MARKERS_64 = [
	"expo-sharing",
	"ShareSheet",
	"ERR_SHARE_SEND_FAILED",
] as const;

// The render instance type, derived from the harness's own render result (the
// ReactTestInstance type is not a direct dependency of the app — derived, not
// imported).
type Instance63 = ReturnType<typeof render>["root"];

/** Rendered Text string children minus the chrome title/exit bytes. */
function previewTexts63(): string[] {
	return screen
		.UNSAFE_getAllByType(Text as never)
		.flatMap((node: { props: { children?: unknown } }) => stringChildren(node))
		.filter((value: string) => value !== FROZEN_TITLE && value !== "←");
}

/**
 * The page-local multiline editor (the 4.7 notes precedent). 6.3 SCAFFOLD
 * CORRECTION (recorded, explicit reason — never silent): the scaffolded
 * helper used `UNSAFE_getAllByType`, which THROWS "No instances found" on an
 * empty tree — the scaffold's own zero-editor assertions (toggle-off commit,
 * quiet revert, discard arms, fresh mount) can never run against it, and the
 * defect was unobservable at RED (every arm RED'd before its first
 * zero-editor query). The query-class twin (`UNSAFE_queryAllByType`) returns
 * [] on an empty tree, so both the non-empty and the zero assertions keep
 * their exact semantics.
 */
/**
 * M5/F038: the user-level interaction seam — one fresh config-stateless
 * userEvent.setup() per call. userEvent typing requires HOST TextInputs, so
 * typing sites query the labeled editor host below (the UNSAFE type-lookup
 * nodes fail RNTL 13.3.3's host-component check).
 */
function user() {
	return userEvent.setup();
}

/**
 * M5/F038: user.press requires HOST elements — this suite's ✎/send controls
 * are located by tree-walk finds over accessibility props, which return the
 * Pressable composite (a non-host). hostOf resolves the rendered host beneath.
 */
function hostOf(node: Instance63) {
	let current: unknown = node;
	while (current && typeof (current as { type?: unknown }).type !== "string") {
		const children = (current as { children?: unknown[] }).children;
		current = Array.isArray(children) && children.length > 0 ? children[0] : undefined;
	}
	if (!current) {
		throw new Error("M5/F038: no host element under the pressed control");
	}
	return current as unknown as Instance63;
}

/** The preview editor's labeled host — the composed frozen-cell name (✎ Edit). */
function editorHost() {
	const matches = screen.getAllByLabelText(
		`${strings.sharePreviewEditIcon} ${strings.sharePreviewEditLabel}`,
	);
	// The composed name labels BOTH the ✎ toggle and the editor; the editor is
	// the MULTILINE TextInput host.
	const input = matches.find(
		(node) => (node as unknown as { props: { multiline?: boolean } }).props.multiline === true,
	);
	if (!input) {
		throw new Error("M5/F038: the multiline editor host was not found");
	}
	return input as unknown as Instance63;
}

function editorNodes63(): Instance63[] {
	return screen.UNSAFE_queryAllByType(TextInput as never) as unknown as Instance63[];
}

/** The ✎ Edit toggle: the onPress node whose accessible name composes BOTH frozen control bytes. */
function findEditToggle63(): Instance63 | null {
	const matches = screen.root.findAll((node) => {
		const props = (node as { props?: Record<string, unknown> }).props;
		if (props === undefined || props === null || props.onPress === undefined) return false;
		const label = props.accessibilityLabel;
		return (
			typeof label === "string" &&
			label.includes(EDIT_ICON_BYTES_63) &&
			label.includes(EDIT_LABEL_BYTES_63)
		);
	});
	return matches.length > 0 ? matches[0]! : null;
}

/** The composer spy's most recent recorded return (the REAL composer's output). */
function lastComposeReturn63(): string | null {
	const returns = mockCompose62.mock.results.filter((r) => r.type === "return");
	if (returns.length === 0) return null;
	const value = returns[returns.length - 1]!.value;
	return typeof value === "string" ? value : null;
}

/** First tree-walk index whose props satisfy the predicate (-1 when absent). */
function treeOrderIndex63(predicate: (props: Record<string, unknown>) => boolean): number {
	const ordered = screen.root.findAll(() => true) as Array<{ props?: Record<string, unknown> }>;
	for (let index = 0; index < ordered.length; index += 1) {
		const props = ordered[index]?.props;
		if (props !== undefined && props !== null && predicate(props)) return index;
	}
	return -1;
}

/** The byte-identity carrier: exactly ONE rendered text node equals the payload byte-exact. */
function requirePayloadCarrier63(payload: string): void {
	const carriers = previewTexts63().filter((text) => text === payload);
	expect(carriers).toHaveLength(1);
}

// ---------------------------------------------------------------------------
// ATDD Story 6.4 — the three BINDING interleave red families (epics.md L1235;
// brief §ATDD handoff, render lane). The landed body is the verified 6.3
// body: no send control, no OS-sheet seam, no compose-failure arm — and the
// page-level catch funnels EVERY fail-closed TypeError (including the
// compose-stage class) into the ONE entry-not-found arm (the 6.1 w1
// conformant-catcher disposition; DEV re-pins it under the sanctioned
// inventory with explicit 6.4 reasons). RED reasons are BEHAVIORAL:
//   · sheet-only-path (C01-1/C01-3/C01-6 + C04-1): RED at the MISSING send
//     control — no ActionBar action exists to tap, so the sheet seam is
//     never invoked.
//   · dismissal-not-error (C01-5 + C02-1…C02-3): RED at the same missing
//     control — no sheet invocation exists whose promise could resolve
//     dismissedAction or reject, so the calm arms cannot be exercised.
//   · compose-failure (C03-1…C03-6): RED at the compose-stage class (the
//     non-string stored identity fact the composition-adjacent decision
//     module rejects fail-closed) still landing on the entry-not-found arm,
//     so the SEEDED errorShareCompose/errorShareComposeAction pair never
//     renders.
// The OS sheet itself is the runtime boundary (native presentation, target
// picking, outcome reporting — pending/no-claim): the seam is proven ONLY at
// the mocked core-Share double (D1; RN 0.86.2 ShareStatic verified against
// the installed declarations). The DEV leaf replaces nothing in these
// assertions — scaffold corrections are recorded in the ledger, never
// silent. The remaining planned 6.4 cases (C01-2/C01-4, C04-2…C04-4, and the
// Node lanes U01/CPIN/V01/R01) are DEV-phase work, NOT pre-created here.
// ---------------------------------------------------------------------------

// The ONE additive user-facing cell is DEV-final (`shareSendLabel` is the
// story-spec suggestion — the BYTES bind at RED): the label pins the epics'
// verbatim "Share…" bytes (the ellipsis is U+2026; DEV byte-pins the typed
// cell at implementation). The icon is NOT a new cell: the UX spec's reuse
// directive binds it to the EXISTING strings.entryDetailShareIcon ("↑") —
// consumed, never re-added.
const SEND_LABEL_BYTES_64 = "Share…";

/** The 6.4 send control: the onPress host whose accessible name composes BOTH frozen bytes. */
function findSendControl64(): Instance63 | null {
	const matches = screen.root.findAll((node) => {
		const props = (node as { props?: Record<string, unknown> }).props;
		if (props === undefined || props === null || props.onPress === undefined) return false;
		const label = props.accessibilityLabel;
		return (
			typeof label === "string" &&
			label.includes(strings.entryDetailShareIcon) &&
			label.includes(SEND_LABEL_BYTES_64)
		);
	});
	return matches.length > 0 ? matches[0]! : null;
}

/** The live core-Share seam spy, looked up per test (never a stale capture). */
function sheetShare64() {
	return jest.mocked(Share.share);
}

// ---------------------------------------------------------------------------
// Story 6.4 DEV arms — the planned cases the TEA scaffold left to DEV (brief
// §Planned test inventory: C01-2/C01-4, C04-2…C04-4, R01, plus the carried
// guard-disposition pins). ADDITIVE ONLY: every scaffold assertion above is
// preserved exactly as authored (the sanctioned re-pins carry their explicit
// 6.4 reasons in place). The OS sheet stays the runtime boundary: every arm
// rides the mocked core-Share seam double (D1) — never the native sheet.
// ---------------------------------------------------------------------------
