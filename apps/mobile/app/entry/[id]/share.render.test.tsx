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

describe("share: sparse-name note, edit return, vocabulary parity (6.2-COMP-001 red scaffold)", () => {
	beforeEach(() => {
		mockRead61.mockReset();
		mockRead61.mockImplementation(async () => null);
		mockProjectShareInputs61.mockClear();
		mockCompose62.mockClear();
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

	// C01-1 — note gating EXACTLY on the locked OQ-9 predicate, consumed from
	// the REAL module (the share-decisions mock is a requireActual spread, so
	// entryIsUnnamed here is the production predicate — no forked definition).
	test("6.2-COMP-001 C01-1 [P1] sparse-name note renders exactly when the locked entryIsUnnamed predicate says unnamed — RED: the 6.1 body renders no note in any state", async () => {
		// named (override present) -> note absent, predicate says named
		expect(entryIsUnnamed(row61().data)).toBe(false);
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_62 });
		const named = render(<EntryShare61 />);
		await flushRead61();
		expect(screen.queryByText(NOTE_BYTES_62)).toBeNull();
		named.unmount();

		// all three facts absent -> note present, predicate says unnamed
		expect(entryIsUnnamed(unnamedRow62().data)).toBe(true);
		mockRead61.mockResolvedValue(unnamedRow62());
		__control.reset();
		__control.setParams({ id: FIXT_ID_62 });
		const unnamed = render(<EntryShare61 />);
		await flushRead61();
		expect(screen.getByText(NOTE_BYTES_62)).toBeTruthy();
		unnamed.unmount();

		// whitespace-only facts are ABSENCE (trimmed non-blank = present) — the
		// gate must agree with the real predicate, never a shorthand fork.
		const wsData = { name_override: "  ", distillery: null, expression: " \t " };
		expect(entryIsUnnamed(row61(wsData).data)).toBe(true);
		mockRead61.mockResolvedValue(row61(wsData));
		__control.reset();
		__control.setParams({ id: FIXT_ID_62 });
		const ws = render(<EntryShare61 />);
		await flushRead61();
		expect(screen.getByText(NOTE_BYTES_62)).toBeTruthy();
		ws.unmount();
	});

	// C01-2 — the note is the Edit control: merged-element host pressing
	// through to EXACTLY /entry/{enc}/edit, no params, and it renders
	// silently (zero-nag posture — no announcement on render).
	test("6.2-COMP-001 C01-2 [P1] the sparse-name note bytes render and its Edit control pushes exactly /entry/{enc}/edit with no params — RED: no note, no push", async () => {
		mockRead61.mockResolvedValue(unnamedRow62());
		__control.setParams({ id: FIXT_ID_62 });
		render(<EntryShare61 />);
		await flushRead61();
		const note = screen.getByText(NOTE_BYTES_62);
		await user().press(note);
		const pushes = __control.calls.filter((call) => call.method === "push");
		expect(pushes).toHaveLength(1);
		expect(pushes[0]!.args).toHaveLength(1);
		expect(pushes[0]!.args[0]).toBe(`/entry/${encodeURIComponent(FIXT_ID_62)}/edit`);
	});

	// C01-3 — RED (6.2 reason, recorded at scaffold time): D10 adds a
	// landing-class focus-return re-read (first-focus no-op guard; the landing
	// effect owns mount), so a genuine focus RETURN re-reads through the SAME
	// read->gate->commit with `cancelled` suppression. The sanctioned re-pin
	// of 6.1-COMP-001 C01-3's no-focus-return clause is DEV's; this arm only
	// asserts the NEW behavior. Also pins: held target survives a focus
	// return (no-default-reset-on-focus) and a param-change landing still
	// resets to the default target.
	test("6.2-COMP-001 C01-3 [P1] focus-return re-read: a genuine focus return re-reads (first-focus guard), the held target survives it, and a param-change landing still resets — RED: the 6.1 body never re-reads on focus", async () => {
		mockRead61.mockResolvedValue(unnamedRow62());
		__control.setParams({ id: FIXT_ID_62 });
		render(<EntryShare61 />);
		await flushRead61();
		expect(mockRead61).toHaveBeenCalledTimes(1);
		// hold a non-default target
		await user().press(screen.getByTestId("share-target-ai-find-similar"));
		// first focus (the mock-model initial focus) is the guard's no-op
		await act(async () => __control.focus("root"));
		await flushRead61();
		expect(mockRead61).toHaveBeenCalledTimes(1);
		// a genuine focus return IS a landing-class re-read (D10)
		__control.focus(null);
		await flushRead61();
		await act(async () => __control.focus("root"));
		await flushRead61();
		expect(mockRead61).toHaveBeenCalledTimes(2);
		expect(mockRead61.mock.calls[1]![1]).toBe(FIXT_ID_62);
		// the HELD target survives the focus return (no-default-reset-on-focus)
		expect(
			screen.getByTestId("share-target-ai-find-similar").props.accessibilityState.selected,
		).toBe(true);
		// a param-change landing is still a NEW open: default target resets
		__control.setParams({ id: FIXT_ID_62_SECOND });
		await flushRead61();
		expect(mockRead61).toHaveBeenCalledTimes(3);
		expect(screen.getByTestId("share-target-friend").props.accessibilityState.selected).toBe(true);
	});

	// C01-4 — return-recompose end-to-end: unnamed -> note visible -> the
	// return re-read commits a now-named snapshot -> note disappears, buy
	// unlocks, and the composed-TEXT step recomposes for the HELD target,
	// observed via the requireActual-wrapped composer spy (real composer
	// runs). The composed string's rendering contract is the 6.3 SANCTIONED
	// RE-PIN below (the zero-payload-bytes negative became the byte-identity
	// positive — the preview bubble renders the held payload).
	test("6.2-COMP-001 C01-4 [P1] return-from-Edit recompose: the re-read commits a now-named snapshot, the note disappears, buy unlocks, and the composer recomposes for the HELD target — RED: none of this exists", async () => {
		const namedRow = row61();
		mockRead61.mockResolvedValueOnce(unnamedRow62());
		mockRead61.mockResolvedValue(namedRow);
		__control.setParams({ id: FIXT_ID_62 });
		render(<EntryShare61 />);
		await flushRead61();
		expect(screen.getByText(NOTE_BYTES_62)).toBeTruthy();
		expect(screen.getByTestId("share-target-ai-buy").props.accessibilityState.disabled).toBe(true);
		// hold find-similar, then return from Edit. 6.2 scaffold correction
		// SC-05 (recorded in the atdd-checklist-6-2 corrections log, never
		// silent): the mock model never focuses the bare-rendered screen at
		// mount, so the simulated leave/return needs the mock-model INITIAL
		// focus first (the D10 first-focus guard's no-op — exactly the C01-3
		// model); without it, the focus(null) before the screen's FIRST focus
		// run is a phantom blur no focus-event implementation can observe and
		// the return re-read can never fire. In production the screen IS
		// focused at mount, so the scenario is unchanged: leave (blur) →
		// return (refocus) → the landing-class re-read for the HELD target.
		// All behavioral assertions below are unchanged.
		await user().press(screen.getByTestId("share-target-ai-find-similar"));
		await act(async () => __control.focus("root"));
		await flushRead61();
		__control.focus(null);
		await flushRead61();
		await act(async () => __control.focus("root"));
		await flushRead61();
		// the now-named commit removes the note and unlocks buy
		expect(screen.queryByText(NOTE_BYTES_62)).toBeNull();
		expect(screen.getByTestId("share-target-ai-buy").props.accessibilityState.disabled).toBe(false);
		// the composed-TEXT step rode the SAME seam for the HELD target
		expect(mockCompose62).toHaveBeenCalled();
		expect(mockCompose62).toHaveBeenLastCalledWith(
			namedRow.data,
			"ai-find-similar",
			expect.any(Object),
		);
		// 6.3 SANCTIONED RE-PIN (the story's ONE sanctioned 6.2-pin collision;
		// explicit reason recorded at scaffold time — every other 6.1/6.2 pin
		// stays byte-green): the 6.2-era "zero payload bytes in the tree"
		// negative (remediation c01-4-payload-absence-prefix-census) is
		// superseded by Story 6.3's preview bubble, which legitimately renders
		// the held payload. The negative's INTENT — the payload rides the held
		// state, never invented or transformed at render — is preserved by
		// flipping it to the byte-identity positive (6.3-COMP-001 C01-1; D1):
		// SOME rendered Text child carries the composer's OWN recorded return
		// byte-exactly (\n included), and containment implies equality, so no
		// trim/normalization/prefix/append and no label/control-byte
		// concatenation (D6) can hide behind a substring match. At RED (the
		// 6.2 body: no bubble) this arm fails on the missing preview bytes —
		// the required red evidence, not a defect.
		const composeReturns = mockCompose62.mock.results.filter((r) => r.type === "return");
		expect(composeReturns.length).toBeGreaterThan(0);
		const payload62 = composeReturns[composeReturns.length - 1]!.value as string;
		expect(typeof payload62).toBe("string");
		expect(payload62.length).toBeGreaterThan(0);
		const renderedTexts62 = screen
			.UNSAFE_getAllByType(Text as never)
			.flatMap((node: { props: { children?: unknown } }) => stringChildren(node))
			.filter((value: string) => value !== FROZEN_TITLE && value !== "←");
		expect(renderedTexts62).toContain(payload62);
	});

	// C01-5 — NFR-8 vocabulary parity: the verdict word recorded from the
	// composer's output is the stored locked word verbatim, never re-cased.
	test("6.2-COMP-001 C01-5 [P1] NFR-8 vocabulary parity: the composed payload carries the stored locked verdict word verbatim — RED: the compose step never runs", async () => {
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_62 });
		render(<EntryShare61 />);
		await flushRead61();
		expect(mockCompose62).toHaveBeenCalled();
		const returns = mockCompose62.mock.results.filter((r) => r.type === "return");
		expect(returns.length).toBeGreaterThan(0);
		const payload = returns[returns.length - 1]!.value as string;
		expect(typeof payload).toBe("string");
		const stored = row61().data.verdict as string;
		expect(VERDICTS as readonly string[]).toContain(stored);
		// 6.2 scaffold correction SC-04 (recorded in the atdd-checklist-6-2
		// corrections log, never silent): the default target is `friend`, whose
		// frozen intro cells render the verdict word in the CELLS' OWN case
		// ("I loved this …") — the verbatim stored word rides the
		// find-similar/buy {verdict} fill, pinned byte-exactly by the domain
		// lane (U02-1). The original `toContain(stored)` can never hold for a
		// friend payload without re-casing the frozen cells. The parity arm
		// keeps its intent — the composed payload carries the STORED verdict's
		// wording (the intro word tracks the stored verdict, never another
		// verdict's), judged case-insensitively for the friend shape.
		expect(payload.toLowerCase()).toContain(stored.toLowerCase());
	});

	// W01 byte-parity census (remediation w01-wiring-census-textual-only): the
	// W01-1 Node-lane census proves only that the option-cell KEY NAMES appear
	// in share.tsx — a swapped cell VALUE or a miswired resolver passed every
	// lane while production payload bytes drifted from the founder-frozen
	// template bytes. The requireActual-wrapped composer spy records the
	// page's REAL injected options argument; this arm byte-compares it
	// against the frozen string-table cells for EVERY target the page
	// composes (friend · find-similar · buy).
	test("6.2-COMP-001 W01-R [P1] composer options wiring byte-parity: every recorded composer call receives the injected options object byte-identical to the frozen cells", async () => {
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_62 });
		render(<EntryShare61 />);
		await flushRead61();
		// traverse all three targets so the byte-compare covers the REAL
		// production mapping (the options object is rebuilt per compose call)
		await user().press(screen.getByTestId("share-target-ai-find-similar"));
		await user().press(screen.getByTestId("share-target-ai-buy"));
		expect(mockCompose62.mock.calls.length).toBeGreaterThanOrEqual(3);
		const recordedTargets = [
			...new Set(mockCompose62.mock.calls.map((call) => call[1] as string)),
		].sort();
		expect(recordedTargets).toEqual(["ai-buy", "ai-find-similar", "friend"]);
		const frozenCells = {
			shareFriendIntroLoved: strings.shareFriendIntroLoved,
			shareFriendIntroLiked: strings.shareFriendIntroLiked,
			shareFriendIntroFine: strings.shareFriendIntroFine,
			shareFriendIntroDisliked: strings.shareFriendIntroDisliked,
			shareFriendIntroLovedUnnamed: strings.shareFriendIntroLovedUnnamed,
			shareFriendIntroLikedUnnamed: strings.shareFriendIntroLikedUnnamed,
			shareFriendIntroFineUnnamed: strings.shareFriendIntroFineUnnamed,
			shareFriendIntroDislikedUnnamed: strings.shareFriendIntroDislikedUnnamed,
			shareFriendTagsTwo: strings.shareFriendTagsTwo,
			shareFriendTagsThree: strings.shareFriendTagsThree,
			shareFriendIntensityTwo: strings.shareFriendIntensityTwo,
			shareFriendIntensityThree: strings.shareFriendIntensityThree,
			shareFriendExperienceBoth: strings.shareFriendExperienceBoth,
			shareFriendExperienceTagsOnly: strings.shareFriendExperienceTagsOnly,
			shareFriendExperienceIntensityOnly: strings.shareFriendExperienceIntensityOnly,
			shareFindSimilarTemplate: strings.shareFindSimilarTemplate,
			shareBuyTemplate: strings.shareBuyTemplate,
			logIntensitySweet: strings.logIntensitySweet,
			logIntensityDry: strings.logIntensityDry,
			logIntensityLight: strings.logIntensityLight,
			logIntensityFull: strings.logIntensityFull,
			logIntensitySmooth: strings.logIntensitySmooth,
			logIntensityPunchy: strings.logIntensityPunchy,
		};
		const resolverNames = ["dateFor", "flavorLabelFor", "originLabelFor", "typeLabelFor"];
		const cellNames = Object.keys(frozenCells);
		for (const call of mockCompose62.mock.calls) {
			const injectedOptions = call[2] as Record<string, unknown>;
			expect(injectedOptions).toMatchObject(frozenCells);
			for (const resolverName of resolverNames) {
				expect(typeof injectedOptions[resolverName]).toBe("function");
			}
			// completeness census: EXACTLY the 23 injected cells + 4 resolvers
			expect(Object.keys(injectedOptions).sort()).toEqual([...cellNames, ...resolverNames].sort());
		}
	});

	// C01-6 — C02-8 census extension (recorded, explicit 6.2 reason — AC-owned
	// control): the sparse-name Edit Pressable is admitted to the onPress
	// census as exactly ONE additional class, present ONLY when unnamed;
	// every OTHER new onPress node still fails, and button roles stay
	// chrome-exit-only.
	test("6.2-COMP-001 C01-6 [P1] census extension: the note's Edit control is the one admitted additional pressable (unnamed only) — RED: the control does not exist", async () => {
		mockRead61.mockResolvedValue(unnamedRow62());
		__control.setParams({ id: FIXT_ID_62 });
		render(<EntryShare61 />);
		await flushRead61();
		const pressables = onPressNodes61(screen.root);
		// the note control is present (merged-element host; the accessible
		// name carries the frozen note bytes — DEV-owned composition, a rename
		// is a sanctioned explicit re-pin)
		expect(pressables.some((node) => node.label === NOTE_BYTES_62)).toBe(true);
		// 6.3 SANCTIONED RE-PIN (explicit reason, recorded — never silent): the
		// AC-owned ✎ Edit preview toggle (6.3-COMP-002 C02-1; FR-38) is the
		// ONE further admitted onPress class beyond the 6.2 note control —
		// identified by its composed frozen-cell accessible name ("✎" +
		// "Edit"). Every OTHER new onPress node still fails; the note
		// control's admission is unchanged (its label carries no ✎ byte, so
		// the two admissions cannot alias).
		const isEditToggle63 = (label: unknown): boolean =>
			typeof label === "string" && label.includes("✎") && label.includes("Edit");
		// 6.4 SANCTIONED RE-PIN (explicit reason, recorded — never silent): the
		// AC-owned send control (6.4-COMP-001 C01-1; FR-39) is the ONE further
		// admitted onPress/button-role class — the bottom ActionBar's
		// merged-element host identified by its composed frozen-cell accessible
		// name ("↑" + "Share…"). Never disabled (D3) means it renders on the
		// UNNAMED arm too, so this unnamed census admits it explicitly. Every
		// OTHER new onPress/button-role node still fails.
		const isSendControl64 = (label: unknown): boolean =>
			typeof label === "string" && label.includes("↑") && label.includes("Share…");
		for (const node of pressables) {
			const isChromeExit = node.label === strings.backActionLabel;
			const isTargetRow =
				typeof node.testID === "string" && node.testID.startsWith("share-target-");
			const isNoteControl = node.label === NOTE_BYTES_62;
			expect(
				isChromeExit ||
					isTargetRow ||
					isNoteControl ||
					isEditToggle63(node.label) ||
					isSendControl64(node.label),
			).toBe(true);
		}
		// Button roles belong to the chrome exit plus the SAME single admitted
		// toggle (button role per C02-1 and the DrillInHeader-exit house
		// precedent — the tooth's intent, no unaccounted button-role controls,
		// is preserved by the explicit admission). The 6.4 send control joins
		// the admission per the re-pin above.
		const buttons = screen.queryAllByRole("button");
		for (const button of buttons) {
			const label = button.props.accessibilityLabel;
			expect(
				label === strings.backActionLabel || isEditToggle63(label) || isSendControl64(label),
			).toBe(true);
		}
	});

	// C01-3a — automation expansion (story 6.2 one-pass rule): the planned
	// C01-3 `cancelled` suppression clause the scaffold left unpinned. D10's
	// focus-return path runs the SAME read→gate→commit with per-run
	// `cancelled` suppression — a superseded read commits NOTHING. The probe
	// holds BOTH genuine-return reads unresolved (deferred promises), lets
	// the LATER return commit first, then resolves the superseded one late:
	// its late commit must drop (no recompose, no state change, no error
	// arm). The first commit proves the deferred machinery is not inert.
	test("6.2-COMP-001 C01-3a [P1] focus-return stale suppression: a superseded focus-return re-read commits NOTHING after a later return already committed (deferred-promise control; automation expansion)", async () => {
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_62 });
		render(<EntryShare61 />);
		await flushRead61();
		expect(mockRead61).toHaveBeenCalledTimes(1);
		// hold a non-default target so the held-target recompose is observable
		await user().press(screen.getByTestId("share-target-ai-find-similar"));
		await act(async () => __control.focus("root")); // first focus: the guard's no-op
		await flushRead61();
		expect(mockRead61).toHaveBeenCalledTimes(1);
		// two genuine focus returns; BOTH reads are held unresolved (deferred)
		const resolvers: Array<(row: EntryRow | null) => void> = [];
		mockRead61.mockImplementation(
			() =>
				new Promise<EntryRow | null>((resolve) => {
					resolvers.push(resolve);
				}),
		);
		__control.focus(null);
		await flushRead61();
		await act(async () => __control.focus("root")); // return #1 → read #2 (deferred)
		await flushRead61();
		__control.focus(null); // blur cancels return #1's pending read (cleanup)
		await flushRead61();
		await act(async () => __control.focus("root")); // return #2 → read #3 (deferred)
		await flushRead61();
		expect(mockRead61).toHaveBeenCalledTimes(3);
		expect(resolvers).toHaveLength(2);
		// the LATER return commits first: a now-different named snapshot,
		// recomposed for the HELD target (the machinery is not inert)
		resolvers[1]!(secondRow61());
		await flushRead61();
		expect(mockCompose62).toHaveBeenLastCalledWith(
			secondRow61().data,
			"ai-find-similar",
			expect.any(Object),
		);
		const callsAfterCommit = mockCompose62.mock.calls.length;
		// the SUPERSEDED read (return #1) resolves late with a distinguishable
		// snapshot: its commit must drop — no recompose, no state change
		resolvers[0]!(row61({ name_override: "Stale Pour", distillery: "Stale Distillery" }));
		await flushRead61();
		expect(mockCompose62.mock.calls.length).toBe(callsAfterCommit);
		expect(mockCompose62).toHaveBeenLastCalledWith(
			secondRow61().data,
			"ai-find-similar",
			expect.any(Object),
		);
		// the committed truth holds: no error arm, buy stays unlocked, no note
		expect(screen.queryByTestId("quiet-error")).toBeNull();
		expect(screen.getByTestId("share-target-ai-buy").props.accessibilityState.disabled).toBe(false);
		expect(screen.queryByText(NOTE_BYTES_62)).toBeNull();
	});

	// C01-3b — automation expansion (story 6.2 one-pass rule): the planned
	// C01-3 failed-re-read clause the scaffold left unpinned. D10: "a
	// failed/unreadable re-read commits the SAME 4.6 error arm (stale truth
	// drops)". C02-3 pins the LANDING path's funnels; these arms drive a
	// genuine focus RETURN through the same read→gate→commit with the failure
	// seeded on the return's read only.
	test("6.2-COMP-001 C01-3b [P1] a failed/unreadable focus-return re-read commits the SAME 4.6 error arm — rejected and unreadable arms through a genuine focus return (automation expansion)", async () => {
		const arms: Array<[string, () => void]> = [
			[
				"rejected",
				() =>
					mockRead61.mockRejectedValueOnce(new Error("6.2 harness: focus-return read rejection")),
			],
			[
				"unreadable-foreign-verdict",
				() => mockRead61.mockResolvedValueOnce(row61({ verdict: "Transcendent" })),
			],
			["unreadable-blank-type", () => mockRead61.mockResolvedValueOnce(row61({ type: "" }))],
		];
		const checkedArms: string[] = [];
		for (const [name, seed] of arms) {
			mockRead61.mockClear(); // per-arm call history (the arms share the mock)
			mockRead61.mockResolvedValue(row61());
			__control.setParams({ id: FIXT_ID_62 });
			const arm = render(<EntryShare61 />);
			await flushRead61();
			// the landing committed the readable row: no error arm, body present
			expect(screen.queryByTestId("quiet-error")).toBeNull();
			expect(screen.queryByTestId("share-target-friend")).not.toBeNull();
			await act(async () => __control.focus("root")); // first focus: the guard's no-op
			await flushRead61();
			seed(); // the NEXT read — the genuine focus return — fails
			__control.focus(null);
			await flushRead61();
			await act(async () => __control.focus("root")); // genuine return: the failing re-read
			await flushRead61();
			expect(mockRead61).toHaveBeenCalledTimes(2);
			// the SAME full-page QuietError as the ONLY content (C02-3 oracle)
			expect(screen.queryByTestId("quiet-error")).not.toBeNull();
			expect(screen.queryByText(strings.errorEntryNotFound)).not.toBeNull();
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
			expect(screen.queryByText("ERR_ENTRY_NOT_FOUND")).toBeNull();
			for (const text of bodyTexts) {
				expect(text.startsWith("ERR_")).toBe(false);
			}
			arm.unmount();
			checkedArms.push(name);
		}
		expect(checkedArms).toEqual(arms.map(([armName]) => armName));
	});
});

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

describe("share: preview byte-identity, session-local edit, whitespace revert (6.3-COMP-001/002/003 red scaffold)", () => {
	beforeEach(() => {
		mockRead61.mockReset();
		mockRead61.mockImplementation(async () => null);
		mockProjectShareInputs61.mockClear();
		mockCompose62.mockClear();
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

	// C01-1 — the bubble renders the held composed payload verbatim AFTER the
	// radio rows (D5) and the rendered payload bytes are byte-exact (including
	// \n) equal to the compose spy's recorded return (the REAL composer —
	// never stubbed), with the no-transformation negative: containment implies
	// equality, so no trim/normalization/prefix/append can hide (D6 — payload
	// text only).
	//
	// CLAUSE-ALLOCATION NOTE (remediation wave 1, c1-clause-allocation-nuance;
	// documentation only — no copy or behavior change): AC clause (b)'s
	// "byte-identical to the payload handed to the OS share sheet" decomposes
	// across the 6.3-side contract arms — C01-1 (open-mount byte-identity),
	// C01-3 (the payload-VARIABLE pin: the carrier follows the seam across a
	// switch), C01-4 (single-pass-fill honesty) — the preview↔held-value
	// identity. The sheet half (held-value↔OS-sheet identity) is 6.4's
	// recorded hand-off over the SAME value (D1); the static negatives here
	// pin only that no sheet seam exists at 6.3.
	test("6.3-COMP-001 C01-1 [P1] the preview bubble renders the held composed payload verbatim after the radio rows — byte-exact (including newlines) against the compose spy's recorded return, no trim/normalization/append — RED: the 6.2 body renders no payload bytes", async () => {
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		const payload = lastComposeReturn63();
		expect(payload).not.toBeNull();
		const payload63 = payload as string;
		// The founder-frozen label renders (display furniture — D6).
		expect(screen.queryByText(PREVIEW_LABEL_BYTES_63)).not.toBeNull();
		// Byte-identity: exactly ONE rendered text node equals the payload.
		requirePayloadCarrier63(payload63);
		// No-transformation negative: any node containing the payload IS the
		// payload (nothing appended, nothing prefixed).
		for (const text of previewTexts63()) {
			if (text.includes(payload63)) expect(text).toBe(payload63);
		}
		// D5 placement: the payload node sits AFTER every radio row in the
		// tree-walk order.
		const payloadNodeIndex = treeOrderIndex63(
			(props) => typeof props.children === "string" && props.children === payload63,
		);
		const lastRadioIndex = Math.max(
			...TARGET_TEST_IDS_61.map((testID) => treeOrderIndex63((props) => props.testID === testID)),
		);
		expect(lastRadioIndex).toBeGreaterThan(-1);
		expect(payloadNodeIndex).toBeGreaterThan(lastRadioIndex);
	});

	// C01-2 — the label and the ✎ Edit control are page chrome, NEVER payload
	// bytes (D6): no rendered node carries the payload with anything attached,
	// and the spy wraps the REAL composer (requireActual — never stubbed):
	// replaying the page's own recorded (snapshot, target, options) call
	// through the real module reproduces the recorded bytes.
	test("6.3-COMP-001 C01-2 [P1] the founder-frozen label is display furniture outside the payload — label/control bytes excluded from the comparison, and the compose spy wraps the REAL composer — RED: no label, no preview", async () => {
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		const payload = lastComposeReturn63();
		expect(payload).not.toBeNull();
		const payload63 = payload as string;
		expect(screen.queryByText(PREVIEW_LABEL_BYTES_63)).not.toBeNull();
		requirePayloadCarrier63(payload63);
		// The furniture bytes never ride the payload: a node containing the
		// payload IS the payload, and it carries no label bytes.
		for (const text of previewTexts63()) {
			if (text.includes(payload63)) {
				expect(text).toBe(payload63);
				expect(text.includes(PREVIEW_LABEL_BYTES_63)).toBe(false);
			}
		}
		// Real-composer pin: the recorded return equals the REAL module's
		// output for the page's own recorded call (a stub cannot reproduce it).
		const lastCall = mockCompose62.mock.calls[mockCompose62.mock.calls.length - 1];
		expect(lastCall).toBeDefined();
		const realCompose = jest.requireActual<typeof import("@forgetfuldrinker/domain")>(
			"@forgetfuldrinker/domain",
		).composeSharePayload;
		expect(realCompose(lastCall![0], lastCall![1], lastCall![2])).toBe(payload63);
	});

	// C01-3 — the payload-VARIABLE pin (D1): the single page-local held value
	// the preview renders is the same value 6.4 will hand to the OS sheet —
	// one string, zero transformation, no forked preview state — proven by the
	// rendered carrier following the seam's recorded return across a target
	// switch. The sheet-invocation half is 6.4's over the SAME value (recorded
	// boundary); the static negatives pin that NO sheet seam exists at 6.3.
	test("6.3-COMP-001 C01-3 [P1] the payload-VARIABLE pin: the preview renders the single page-local held value 6.4 will hand to the OS sheet (no fork; the carrier follows the seam across a switch) and no never-adopt sheet alternative exists at 6.4 — RED: no preview renders", async () => {
		// 6.4 SANCTIONED RE-PIN (explicit reason, recorded — never silent): the
		// static negative's original forbidden list included `Share.share` and
		// the compose-failure pair markers; both are now Story 6.4's OWN ACs
		// (the OS-sheet seam + the consumed seeded pair), so the list shrinks
		// to the never-adopt sheet alternatives (NEVER_ADOPT_SHEET_MARKERS_64)
		// and this arm keeps pinning exactly that. The assertion's shape is
		// unchanged; only the marker set is re-pinned.
		const shareSource = readFileSync(join(__dirname, "share.tsx"), "utf8");
		for (const marker of NEVER_ADOPT_SHEET_MARKERS_64) {
			expect(shareSource.includes(marker)).toBe(false);
		}
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		const payload = lastComposeReturn63();
		expect(payload).not.toBeNull();
		requirePayloadCarrier63(payload as string);
		// A target switch moves the SINGLE held value: the carrier follows the
		// seam's NEW recorded return (no forked preview state, no second
		// composition path).
		await user().press(screen.getByTestId("share-target-ai-find-similar"));
		const nextPayload = lastComposeReturn63();
		expect(nextPayload).not.toBeNull();
		expect(nextPayload).not.toBe(payload);
		requirePayloadCarrier63(nextPayload as string);
		expect(mockProjectShareInputs61).toHaveBeenLastCalledWith(row61().data, "ai-find-similar");
	});

	// C01-4 — single-pass-fill honesty (the 6.2 w1 residual): a stored
	// token-shaped byte sequence rides the payload byte-verbatim — the render
	// never re-escapes or re-interprets it (the preview renders the composed
	// output verbatim, never a second pass over inserted fills).
	test("6.3-COMP-001 C01-4 [P1] single-pass-fill honesty: a stored token-shaped byte sequence renders byte-verbatim in the preview — RED: no preview renders", async () => {
		const tokenRow = row61({
			name_override: "Name with {category} and {identity} bytes",
		});
		mockRead61.mockResolvedValue(tokenRow);
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		const payload = lastComposeReturn63();
		expect(payload).not.toBeNull();
		const payload63 = payload as string;
		// Non-vacuity: the composer's single-pass fill keeps the stored token
		// bytes verbatim in the composed output itself.
		expect(payload63.includes("{category}")).toBe(true);
		expect(payload63.includes("{identity}")).toBe(true);
		// The preview renders that output byte-verbatim (no re-escaping, no
		// re-interpretation).
		requirePayloadCarrier63(payload63);
	});

	// C02-1 — the ✎ Edit toggle is a page-local merged-element control: button
	// role, the host carries the composed accessible name from the frozen
	// control bytes, the children are accessible={false} and never separately
	// traversable, platform minimum touch target, and NO announcement on mode
	// change (control state is the exposure; D2 — entry and exit are the same
	// control).
	test("6.3-COMP-002 C02-1 [P1] the ✎ Edit toggle is a page-local merged-element control — button role, composed accessible name, inaccessible children, platform minimum target, no announcement on mode change — RED: no toggle exists", async () => {
		const announceSpy = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		const toggle = findEditToggle63();
		expect(toggle).not.toBeNull();
		const toggleNode = toggle as Instance63;
		expect(toggleNode.props.accessibilityRole).toBe("button");
		// Platform minimum touch target (the 6.1 row precedent).
		const dimensions = styleLayers61(toggleNode.props.style);
		expect(
			dimensions.some((layer) => typeof layer.minWidth === "number" && layer.minWidth >= 44),
		).toBe(true);
		expect(
			dimensions.some((layer) => typeof layer.minHeight === "number" && layer.minHeight >= 44),
		).toBe(true);
		// Merged-element house rule: the host is the ONLY accessible element;
		// the authored icon/label children are accessible={false} (never
		// separately traversable). 6.3 SCAFFOLD CORRECTION (recorded, explicit
		// reason — never silent): the scaffolded census ("every descendant
		// that defines accessible is false") is unsatisfiable for a Pressable
		// host — RN's Pressable forwards accessible/role/label onto its OWN
		// rendered View layers, so the a11y host is by construction a
		// DESCENDANT of the composite node (verified by the DEV probe: the
		// forwarded layers carry accessible=true + the host's exact composed
		// name + role). The intent is preserved exactly: every
		// accessible-defining descendant is EITHER the host's own forwarded
		// a11y layer (accessible=true carrying the host's composed name and
		// role — one a11y element, not a second control) OR an authored child
		// with accessible=false; a descendant accessible=true WITHOUT the
		// host's name/role still fails, as does any authored child that
		// becomes separately traversable.
		const children = toggleNode.findAll(() => true).filter((child) => child !== toggleNode);
		const isForwardedHostLayer = (child: Instance63): boolean =>
			child.props.accessible === true &&
			child.props.accessibilityLabel === toggleNode.props.accessibilityLabel &&
			child.props.accessibilityRole === toggleNode.props.accessibilityRole;
		const carriers = children.filter((child) => child.props.accessible !== undefined);
		expect(carriers.length).toBeGreaterThan(0);
		for (const child of carriers) {
			expect(isForwardedHostLayer(child) || child.props.accessible === false).toBe(true);
		}
		// The authored icon/label children (the ✎/Edit text nodes) are
		// accessible={false}: present, defined, and never separately
		// traversable.
		const authoredChildren = carriers.filter((child) => !isForwardedHostLayer(child));
		expect(authoredChildren.length).toBeGreaterThan(0);
		for (const child of authoredChildren) {
			expect(child.props.accessible).toBe(false);
		}
		// Entering AND exiting edit announce nothing (D2: same control).
		await user().press(hostOf(toggleNode));
		const toggleAgain = findEditToggle63();
		expect(toggleAgain).not.toBeNull();
		await user().press(hostOf(toggleAgain as Instance63));
		expect(announceSpy).not.toHaveBeenCalled();
	});

	// C02-2 — entering edit renders the page-local multiline TextInput
	// prefilled with the CURRENT payload value; the live text IS the preview
	// (the stale composed payload text unmounts) and text changes never feed
	// the seam (C03-2's identity).
	test("6.3-COMP-002 C02-2 [P1] entering edit renders the page-local multiline TextInput prefilled with the current payload; the live text IS the preview and text changes never feed the seam — RED: no toggle, no editor", async () => {
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		const payload = lastComposeReturn63();
		expect(payload).not.toBeNull();
		const payload63 = payload as string;
		const seamCallsBefore = {
			project: mockProjectShareInputs61.mock.calls.length,
			compose: mockCompose62.mock.calls.length,
		};
		const toggle = findEditToggle63();
		expect(toggle).not.toBeNull();
		await user().press(hostOf(toggle as Instance63));
		// The editor: page-local multiline TextInput prefilled with the
		// current payload value (the 4.7 notes precedent; no DS text-field —
		// UX-DR9).
		const editors = editorNodes63();
		expect(editors.length).toBeGreaterThan(0);
		expect(editors[0]!.props.multiline).toBe(true);
		expect(editors[0]!.props.value).toBe(payload63);
		// The live text IS the preview: typing holds page-local and the stale
		// composed payload text unmounts (the editor re-queried after the
		// re-render so the controlled value is the committed truth).
		await user().clear(editorHost());
		await user().type(editorHost(), EDIT_MARKER_A_63);
		const editorAfter = editorNodes63();
		expect(editorAfter.length).toBeGreaterThan(0);
		expect(editorAfter[0]!.props.value).toBe(EDIT_MARKER_A_63);
		expect(previewTexts63().includes(payload63)).toBe(false);
		// Text changes never feed the seam (the hold is display state).
		expect(mockProjectShareInputs61.mock.calls.length).toBe(seamCallsBefore.project);
		expect(mockCompose62.mock.calls.length).toBe(seamCallsBefore.compose);
		expect(JSON.stringify(mockProjectShareInputs61.mock.calls)).not.toContain(EDIT_MARKER_A_63);
		expect(JSON.stringify(mockCompose62.mock.calls)).not.toContain(EDIT_MARKER_A_63);
	});

	// C02-3 — toggle-off with NON-whitespace text commits the edit as the
	// held preview + send value (D2/AD-9 post-edit binding); the byte-identity
	// contract re-proves on the edited value and the seam is NOT re-run (the
	// hold never feeds the seam; no recompose on commit).
	test("6.3-COMP-002 C02-3 [P1] toggle-off with non-whitespace text commits the edit as the held preview + send value — byte-identity re-proves on the edited value, the seam is not re-run — RED: no toggle", async () => {
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		const seamCallsBefore = {
			project: mockProjectShareInputs61.mock.calls.length,
			compose: mockCompose62.mock.calls.length,
		};
		const toggle = findEditToggle63();
		expect(toggle).not.toBeNull();
		await user().press(hostOf(toggle as Instance63));
		const editors = editorNodes63();
		expect(editors.length).toBeGreaterThan(0);
		await user().clear(editorHost());
		await user().type(editorHost(), EDIT_MARKER_B_63);
		// Toggle-off commits: back to the read-only preview on the EDITED
		// value — byte-exact, single carrier, no editor.
		const toggleOff = findEditToggle63();
		expect(toggleOff).not.toBeNull();
		await user().press(hostOf(toggleOff as Instance63));
		expect(editorNodes63().length).toBe(0);
		requirePayloadCarrier63(EDIT_MARKER_B_63);
		// The seam was NOT re-run by the commit (the hold never feeds it).
		expect(mockProjectShareInputs61.mock.calls.length).toBe(seamCallsBefore.project);
		expect(mockCompose62.mock.calls.length).toBe(seamCallsBefore.compose);
	});

	// C02-3a — REMEDIATION WAVE 1 (c02-3-commit-verbatim-tooth-gap;
	// sanctioned post-plan case-ID precedent: C02-5c, 6.2-C01-3a/3b, 4.2-C01b;
	// recorded, explicit reason — never silent, no duplicate coverage). Every
	// landed C02-3-family commit marker is padding-free, so a commit-time
	// mutation `setPreviewOverride(draft.trim())` survives the whole suite —
	// the D2 invariant "a non-whitespace toggle-off commits THE EDITED VALUE
	// verbatim (no trim/normalization)" has no executable tooth. This arm
	// commits a PADDED non-whitespace marker and requires the EDITED bytes
	// VERBATIM — padding included — as the single byte-identity carrier, and
	// the trimmed variant appears as no carrier.
	test("6.3-COMP-002 C02-3a [P1] a padded non-whitespace edit commits VERBATIM — the padded bytes (leading/trailing spaces included) are the held preview + send value, never trimmed — RED: no toggle", async () => {
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		const seamCallsBefore = {
			project: mockProjectShareInputs61.mock.calls.length,
			compose: mockCompose62.mock.calls.length,
		};
		const toggle = findEditToggle63();
		expect(toggle).not.toBeNull();
		await user().press(hostOf(toggle as Instance63));
		const editors = editorNodes63();
		expect(editors.length).toBeGreaterThan(0);
		await user().clear(editorHost());
		await user().type(editorHost(), EDIT_MARKER_PADDED_63);
		// Toggle-off commits: back to the read-only preview on the EDITED
		// value — the padded bytes verbatim, single carrier, no editor.
		const toggleOff = findEditToggle63();
		expect(toggleOff).not.toBeNull();
		await user().press(hostOf(toggleOff as Instance63));
		expect(editorNodes63().length).toBe(0);
		requirePayloadCarrier63(EDIT_MARKER_PADDED_63);
		// The commit is never transformed: the trimmed variant is not a
		// carrier either (trim/normalization at commit time is a violation).
		for (const text of previewTexts63()) {
			expect(text).not.toBe(EDIT_MARKER_PADDED_63.trim());
		}
		// The seam was NOT re-run by the commit (the hold never feeds it).
		expect(mockProjectShareInputs61.mock.calls.length).toBe(seamCallsBefore.project);
		expect(mockCompose62.mock.calls.length).toBe(seamCallsBefore.compose);
	});

	// C02-3b — REMEDIATION WAVE 1 (c02-2-reentry-prefill-override-leg-unpinned;
	// sanctioned post-plan case-ID precedent: C02-5c, 6.2-C01-3a/3b, 4.2-C01b;
	// recorded, explicit reason — never silent, no duplicate coverage). The
	// prefill site's override leg (`previewOverride ?? composedPayload`) has
	// no executable tooth: every landed arm enters edit exactly once (the
	// override is never set at prefill time), so a mutation
	// `setPreviewDraft(composedPayload ?? "")` survives the suite and a
	// re-entered editor regresses to the composed payload. This arm commits a
	// non-whitespace edit, then RE-ENTERS edit and requires the editor to be
	// prefilled with the COMMITTED OVERRIDE (D1/D2 — the current held value),
	// never a regression to the composed payload.
	test("6.3-COMP-002 C02-3b [P1] re-entering edit after a committed non-whitespace edit prefills the editor with the COMMITTED OVERRIDE — the held value, never a regression to the composed payload — RED: no toggle", async () => {
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		const toggle = findEditToggle63();
		expect(toggle).not.toBeNull();
		await user().press(hostOf(toggle as Instance63));
		const editors = editorNodes63();
		expect(editors.length).toBeGreaterThan(0);
		await user().clear(editorHost());
		await user().type(editorHost(), EDIT_MARKER_H_63);
		const toggleOff = findEditToggle63();
		expect(toggleOff).not.toBeNull();
		await user().press(hostOf(toggleOff as Instance63));
		// The commit landed: the held override is the preview + send value.
		expect(editorNodes63().length).toBe(0);
		requirePayloadCarrier63(EDIT_MARKER_H_63);
		// Re-entering edit prefills with the COMMITTED OVERRIDE — the current
		// held value, never a regression to the composed payload.
		const toggleReenter = findEditToggle63();
		expect(toggleReenter).not.toBeNull();
		await user().press(hostOf(toggleReenter as Instance63));
		const editorReentered = editorNodes63();
		expect(editorReentered.length).toBeGreaterThan(0);
		expect(editorReentered[0]!.props.value).toBe(EDIT_MARKER_H_63);
	});

	// C02-4 — whitespace-only quiet revert at edit-mode exit (D4): trim
	// removes every character (empty string included) → the held edit is
	// discarded, the composed payload is restored, SILENT (no announcement,
	// no error surface, no invented copy); mid-typing whitespace never
	// hijacks live editing; a whitespace-only value never becomes the send
	// value.
	test("6.3-COMP-002 C02-4 [P1] whitespace-only quiet revert at edit-mode exit — empty and whitespace-only arms revert silently to the composed payload, mid-typing whitespace never hijacks live editing — RED: no toggle", async () => {
		const arms = ["", WHITESPACE_ONLY_63];
		const checkedArms: string[] = [];
		for (const armText of arms) {
			const announceSpy = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
			mockRead61.mockResolvedValue(row61());
			__control.setParams({ id: FIXT_ID_61 });
			const arm = render(<EntryShare61 />);
			await flushRead61();
			const payload = lastComposeReturn63();
			expect(payload).not.toBeNull();
			const payload63 = payload as string;
			const toggle = findEditToggle63();
			expect(toggle).not.toBeNull();
			await user().press(hostOf(toggle as Instance63));
			const editors = editorNodes63();
			expect(editors.length).toBeGreaterThan(0);
			// Mid-typing whitespace never hijacks live editing: the editor
			// holds the whitespace and the composed payload is NOT forced
			// back while editing (re-queried after the re-render).
			await user().clear(editorHost());
			await user().type(editorHost(), armText);
			const editorMid = editorNodes63();
			expect(editorMid.length).toBeGreaterThan(0);
			expect(editorMid[0]!.props.value).toBe(armText);
			expect(previewTexts63().includes(payload63)).toBe(false);
			// Edit-mode exit: the quiet revert to the composed payload.
			const toggleOff = findEditToggle63();
			expect(toggleOff).not.toBeNull();
			await user().press(hostOf(toggleOff as Instance63));
			expect(editorNodes63().length).toBe(0);
			requirePayloadCarrier63(payload63);
			// A whitespace-only value never became the send value: no rendered
			// node equals the whitespace (or its trim).
			for (const text of previewTexts63()) {
				expect(text).not.toBe(armText);
				expect(text).not.toBe(armText.trim());
			}
			// Silence: no announcement, no error surface, no invented copy.
			expect(announceSpy).not.toHaveBeenCalled();
			expect(screen.queryByTestId("quiet-error")).toBeNull();
			// 6.4 SANCTIONED RE-PIN (explicit reason, recorded — never silent):
			// Story 6.4's AC-owned send control (the bottom ActionBar action,
			// FR-39/D5) renders its icon + label bytes on EVERY found-row body,
			// so the body-text census admits EXACTLY those two frozen cells
			// (consumed entryDetailShareIcon + additive shareSendLabel) beyond
			// the 6.3 set. Every OTHER text still fails; the census tooth's
			// anti-invention intent is intact.
			expect([...previewTexts63()].sort()).toEqual(
				[
					FRIEND_LABEL_61,
					FIND_SIMILAR_LABEL_61,
					BUY_LABEL_61,
					PREVIEW_LABEL_BYTES_63,
					EDIT_ICON_BYTES_63,
					EDIT_LABEL_BYTES_63,
					strings.entryDetailShareIcon,
					strings.shareSendLabel,
					payload63,
				].sort(),
			);
			arm.unmount();
			checkedArms.push(armText === "" ? "empty" : "whitespace-only");
		}
		expect(checkedArms).toEqual(["empty", "whitespace-only"]);
	});

	// C02-4b — REMEDIATION WAVE 1 (6-3-w1-low-01-whitespace-only-zero-width-chars,
	// advisory fix; sanctioned post-plan case-ID precedent: C02-5c,
	// 6.2-C01-3a/3b, 4.2-C01b; recorded, explicit reason — never silent). D4's
	// "trim removes every character" predicate read String.prototype.trim()
	// alone, but zero-width/invisible Unicode Cf FORMAT characters (e.g. U+200B
	// ZERO WIDTH SPACE, U+2060 WORD JOINER) are NOT whitespace to trim() — an
	// edit composed ONLY of them passed the non-whitespace branch and committed
	// as the held send value (invisible bytes shipping as the "exact" preview).
	// This arm proves a Cf-only edit now quietly reverts like any other
	// whitespace-only value: silent, no error surface, never the send value.
	test("6.3-COMP-002 C02-4b [P1] an edit of ONLY zero-width/invisible Cf format characters (U+200B ZERO WIDTH SPACE, U+2060 WORD JOINER) is whitespace-only at edit-mode exit — it quietly reverts to the composed payload, silent, never the send value", async () => {
		const checkedArms: string[] = [];
		for (const armText of ZERO_WIDTH_ONLY_ARMS_63) {
			const announceSpy = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
			mockRead61.mockResolvedValue(row61());
			__control.setParams({ id: FIXT_ID_61 });
			const arm = render(<EntryShare61 />);
			await flushRead61();
			const payload = lastComposeReturn63();
			expect(payload).not.toBeNull();
			const payload63 = payload as string;
			const toggle = findEditToggle63();
			expect(toggle).not.toBeNull();
			await user().press(hostOf(toggle as Instance63));
			const editors = editorNodes63();
			expect(editors.length).toBeGreaterThan(0);
			// Mid-typing the zero-width edit is held live (never hijacked).
			await user().clear(editorHost());
			await user().type(editorHost(), armText);
			const editorMid = editorNodes63();
			expect(editorMid.length).toBeGreaterThan(0);
			expect(editorMid[0]!.props.value).toBe(armText);
			// Edit-mode exit: the quiet revert to the composed payload.
			const toggleOff = findEditToggle63();
			expect(toggleOff).not.toBeNull();
			await user().press(hostOf(toggleOff as Instance63));
			expect(editorNodes63().length).toBe(0);
			requirePayloadCarrier63(payload63);
			// The Cf-only edit never became the send value: no rendered node
			// carries it (or its trim) in any form.
			for (const text of previewTexts63()) {
				expect(text).not.toBe(armText);
				expect(text).not.toBe(armText.trim());
			}
			// Silence: no announcement, no error surface (D4).
			expect(announceSpy).not.toHaveBeenCalled();
			expect(screen.queryByTestId("quiet-error")).toBeNull();
			arm.unmount();
			checkedArms.push(armText === "\u200B" ? "U+200B-only" : "U+2060-only");
		}
		expect(checkedArms).toEqual(["U+200B-only", "U+2060-only"]);
	});

	// C02-5 — discard arm (a) target switch (D3): the held edit is discarded
	// and the preview recomposes for the NEW target from the snapshot alone —
	// edits NEVER carry across a target switch (the 6.1 structural reset).
	test("6.3-COMP-002 C02-5 [P1] discard arm (a) target switch: the edit is discarded and the preview recomposes for the new target from the snapshot alone — edits never carry — RED: no toggle", async () => {
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		const toggle = findEditToggle63();
		expect(toggle).not.toBeNull();
		await user().press(hostOf(toggle as Instance63));
		const editors = editorNodes63();
		expect(editors.length).toBeGreaterThan(0);
		await user().clear(editorHost());
		await user().type(editorHost(), EDIT_MARKER_C_63);
		const toggleOff = findEditToggle63();
		expect(toggleOff).not.toBeNull();
		await user().press(hostOf(toggleOff as Instance63));
		requirePayloadCarrier63(EDIT_MARKER_C_63);
		// The switch discards the edit: the carrier is the seam's NEW
		// recorded return for the new target, never the held edit.
		await user().press(screen.getByTestId("share-target-ai-find-similar"));
		const recomposed = lastComposeReturn63();
		expect(recomposed).not.toBeNull();
		expect(recomposed).not.toBe(EDIT_MARKER_C_63);
		requirePayloadCarrier63(recomposed as string);
		expect(editorNodes63().length).toBe(0);
		expect(mockProjectShareInputs61).toHaveBeenLastCalledWith(row61().data, "ai-find-similar");
	});

	// C02-6 — discard arm (b) landing/param-change commit (D3): a NEW open
	// resets to the default target and the composed payload — the edit is
	// discarded (the default-target reset stays an OPEN semantic).
	test("6.3-COMP-002 C02-6 [P1] discard arm (b) landing/param-change commit: a NEW open resets to the default target and the composed payload — the edit is discarded — RED: no toggle", async () => {
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		const toggle = findEditToggle63();
		expect(toggle).not.toBeNull();
		await user().press(hostOf(toggle as Instance63));
		const editors = editorNodes63();
		expect(editors.length).toBeGreaterThan(0);
		await user().clear(editorHost());
		await user().type(editorHost(), EDIT_MARKER_D_63);
		const toggleOff = findEditToggle63();
		expect(toggleOff).not.toBeNull();
		await user().press(hostOf(toggleOff as Instance63));
		requirePayloadCarrier63(EDIT_MARKER_D_63);
		// A param-change landing is a NEW open: default target, composed
		// payload for the NEW snapshot, edit discarded.
		mockRead61.mockResolvedValue(secondRow61());
		__control.setParams({ id: FIXT_ID_61_SECOND });
		await flushRead61();
		expect(screen.getByTestId("share-target-friend").props.accessibilityState.selected).toBe(true);
		const recomposed = lastComposeReturn63();
		expect(recomposed).not.toBeNull();
		expect(recomposed).not.toBe(EDIT_MARKER_D_63);
		requirePayloadCarrier63(recomposed as string);
		expect(editorNodes63().length).toBe(0);
		expect(mockProjectShareInputs61).toHaveBeenLastCalledWith(secondRow61().data, "friend");
	});

	// C02-7 — discard arm (c) focus-return commit (D10): the return re-read
	// commits and recomposes for the HELD target — the edit is discarded (the
	// session left the screen). The focus dance mirrors C01-3a's model.
	test("6.3-COMP-002 C02-7 [P1] discard arm (c) focus-return commit: the return recomposes for the HELD target and discards the edit — RED: no toggle", async () => {
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		// Hold a non-default target, then the first-focus guard's no-op.
		await user().press(screen.getByTestId("share-target-ai-find-similar"));
		await act(async () => __control.focus("root"));
		await flushRead61();
		// Enter edit and commit a non-whitespace edit.
		const toggle = findEditToggle63();
		expect(toggle).not.toBeNull();
		await user().press(hostOf(toggle as Instance63));
		const editors = editorNodes63();
		expect(editors.length).toBeGreaterThan(0);
		await user().clear(editorHost());
		await user().type(editorHost(), EDIT_MARKER_E_63);
		const toggleOff = findEditToggle63();
		expect(toggleOff).not.toBeNull();
		await user().press(hostOf(toggleOff as Instance63));
		requirePayloadCarrier63(EDIT_MARKER_E_63);
		// The genuine focus return: recomposed for the HELD target, edit
		// discarded.
		__control.focus(null);
		await flushRead61();
		await act(async () => __control.focus("root"));
		await flushRead61();
		const recomposed = lastComposeReturn63();
		expect(recomposed).not.toBeNull();
		expect(recomposed).not.toBe(EDIT_MARKER_E_63);
		requirePayloadCarrier63(recomposed as string);
		expect(editorNodes63().length).toBe(0);
		expect(mockProjectShareInputs61).toHaveBeenLastCalledWith(row61().data, "ai-find-similar");
	});

	// C02-5c — AUTOMATION EXPANSION (sanctioned post-plan case-ID precedent:
	// 6.1-C02-2b/6.1-C02-5b, 6.2-C01-3a/3b, 4.2-C01b; recorded, explicit
	// reason — never silent, no duplicate coverage). The landed discard arms
	// C02-5/6/7 all COMMIT the edit first (toggle off with non-whitespace
	// text) before triggering the arm, so the transition table's "any →"
	// rows are proven only from the committed-edit state: the
	// `setPreviewEditing(false)` / `setPreviewDraft(null)` legs of the D3
	// reset inside the recompose commit have NO executable tooth. Removing
	// exactly those two lines from `recompose` leaves every landed 6.3 test
	// green while a seam commit during an open editing session traps the user
	// in the editor with the un-committed draft — violating AC clause (e)
	// "edits held session-local and discarded on exit" and the D3 contract
	// ("the held edit resets"; the hold is override + editing + draft by the
	// page's own definition). This arm drives all three same-instance arms
	// (target switch, param-change landing, focus return) with the editor
	// OPEN and a NON-whitespace draft held: the editor must unmount, the
	// un-committed draft must never become the send value or reach the seam,
	// and the preview must be the composer's output for the current
	// (snapshot, target).
	test("6.3-COMP-002 C02-5c [P1] the discard arms bind the WHOLE edit hold: a seam commit while editing — target switch, param-change landing, focus return — unmounts the editor, discards the un-committed draft (never the send value), and the preview recomposes (automation expansion)", async () => {
		const assertArm63 = (expectedArgs: readonly [unknown, unknown]) => {
			// The editing/draft reset teeth: the editor unmounts on the seam
			// commit even though the commit happened mid-edit.
			expect(editorNodes63().length).toBe(0);
			// The next preview is the composer's output for the current
			// (snapshot, target) — the byte-identity carrier, not the draft.
			const recomposed = lastComposeReturn63();
			expect(recomposed).not.toBeNull();
			expect(recomposed).not.toBe(EDIT_MARKER_G_63);
			requirePayloadCarrier63(recomposed as string);
			// The un-committed draft never became the send value and is never
			// invented at render: no rendered node carries it.
			expect(previewTexts63().some((text) => text.includes(EDIT_MARKER_G_63))).toBe(false);
			// The draft never fed the seam (D3 identity: (snapshot, target)
			// inputs only).
			const recordedSeamArgs = JSON.stringify([
				mockProjectShareInputs61.mock.calls,
				mockCompose62.mock.calls,
			]);
			expect(recordedSeamArgs).not.toContain(EDIT_MARKER_G_63);
			expect(mockProjectShareInputs61).toHaveBeenLastCalledWith(...expectedArgs);
		};

		// Arm (a) target switch mid-edit: the draft is discarded, NOT
		// committed — the preview recomposes for the new target.
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		const armA = render(<EntryShare61 />);
		await flushRead61();
		let toggle = findEditToggle63();
		expect(toggle).not.toBeNull();
		await user().press(hostOf(toggle as Instance63));
		expect(editorNodes63().length).toBeGreaterThan(0);
		await user().clear(editorHost());
		await user().type(editorHost(), EDIT_MARKER_G_63);
		await user().press(screen.getByTestId("share-target-ai-find-similar"));
		assertArm63([row61().data, "ai-find-similar"]);
		armA.unmount();
		__control.reset();

		// Arm (b) param-change landing mid-edit: a NEW open resets to the
		// default target and the composed payload — the draft is discarded.
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		const armB = render(<EntryShare61 />);
		await flushRead61();
		toggle = findEditToggle63();
		expect(toggle).not.toBeNull();
		await user().press(hostOf(toggle as Instance63));
		expect(editorNodes63().length).toBeGreaterThan(0);
		await user().clear(editorHost());
		await user().type(editorHost(), EDIT_MARKER_G_63);
		mockRead61.mockResolvedValue(secondRow61());
		__control.setParams({ id: FIXT_ID_61_SECOND });
		await flushRead61();
		expect(screen.getByTestId("share-target-friend").props.accessibilityState.selected).toBe(true);
		assertArm63([secondRow61().data, "friend"]);
		armB.unmount();
		__control.reset();

		// Arm (c) focus-return commit mid-edit (D10): the return recomposes
		// for the HELD target — the draft is discarded. The focus dance
		// mirrors C02-7's model.
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		const armC = render(<EntryShare61 />);
		await flushRead61();
		await user().press(screen.getByTestId("share-target-ai-find-similar"));
		await act(async () => __control.focus("root"));
		await flushRead61();
		toggle = findEditToggle63();
		expect(toggle).not.toBeNull();
		await user().press(hostOf(toggle as Instance63));
		expect(editorNodes63().length).toBeGreaterThan(0);
		await user().clear(editorHost());
		await user().type(editorHost(), EDIT_MARKER_G_63);
		__control.focus(null);
		await flushRead61();
		await act(async () => __control.focus("root"));
		await flushRead61();
		assertArm63([row61().data, "ai-find-similar"]);
		armC.unmount();
		__control.reset();
	});

	// C02-8 — discard arm (d) screen exit (✕ / OS back / unmount): the
	// session-local state is destroyed — a fresh mount starts from the
	// composed payload with the edit gone, and the whole journey records
	// ZERO write-seam engagement (the read-only invariant).
	test("6.3-COMP-002 C02-8 [P1] discard arm (d) screen exit: the session-local edit state is destroyed — a fresh mount starts from the composed payload with zero write-seam engagement across the whole journey — RED: no toggle", async () => {
		const spies = seedRuntimeSpy61();
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		const arm = render(<EntryShare61 />);
		await flushRead61();
		const toggle = findEditToggle63();
		expect(toggle).not.toBeNull();
		await user().press(hostOf(toggle as Instance63));
		const editors = editorNodes63();
		expect(editors.length).toBeGreaterThan(0);
		await user().clear(editorHost());
		await user().type(editorHost(), EDIT_MARKER_F_63);
		const toggleOff = findEditToggle63();
		expect(toggleOff).not.toBeNull();
		await user().press(hostOf(toggleOff as Instance63));
		requirePayloadCarrier63(EDIT_MARKER_F_63);
		// Screen exit: the session dies by construction; a fresh mount starts
		// from the composed payload (no edit carry across ANY boundary).
		arm.unmount();
		render(<EntryShare61 />);
		await flushRead61();
		const freshPayload = lastComposeReturn63();
		expect(freshPayload).not.toBeNull();
		requirePayloadCarrier63(freshPayload as string);
		expect(previewTexts63().includes(EDIT_MARKER_F_63)).toBe(false);
		expect(editorNodes63().length).toBe(0);
		// Zero write-queue/draft/meta engagement across the whole journey.
		expectZeroWriteEngagement61(spies);
	});

	// C03-1 — the bubble is page-local (UX-DR9): the share page's ui-native
	// import set gains NO new DS component and the ui-native component
	// directory gains no preview/bubble/editor module; the editor is the
	// react-native TextInput host primitive.
	test("6.3-COMP-003 C03-1 [P1] the bubble is page-local (UX-DR9): no new DS component anywhere and the editor is the host TextInput primitive — RED: no editor exists", async () => {
		// Static half: the page's ui-native import set stays EXACTLY
		// {DrillInHeader, QuietError} and the DS directory gains no preview
		// module.
		const shareSource = readFileSync(join(__dirname, "share.tsx"), "utf8");
		const uiNativeImport = shareSource
			.split("\n")
			.find((line) => line.includes('@forgetfuldrinker/ui-native"'));
		expect(uiNativeImport).toBeDefined();
		expect((uiNativeImport as string).includes("DrillInHeader")).toBe(true);
		expect((uiNativeImport as string).includes("QuietError")).toBe(true);
		// 6.3 SCAFFOLD CORRECTION (recorded, explicit reason — never silent):
		// the scaffolded relative path over-counted the traversal by one level
		// (four ".." segments resolve to apps/packages — ENOENT at any state,
		// RED included). The corrected path reaches the repo-root DS directory
		// the census targets; the census intent (no preview/bubble/editor
		// module in packages/ui-native/src/components) is unchanged.
		const uiNativeComponentsDir = join(
			__dirname,
			"..",
			"..",
			"..",
			"..",
			"..",
			"packages",
			"ui-native",
			"src",
			"components",
		);
		const componentFiles = readdirSync(uiNativeComponentsDir, { withFileTypes: true })
			.filter((entry) => entry.isFile())
			.map((entry) => entry.name);
		expect(componentFiles.length).toBeGreaterThan(0);
		for (const name of componentFiles) {
			expect(/preview|bubble|editor/i.test(name)).toBe(false);
		}
		// Render half: the editor is the react-native TextInput host
		// primitive (found by TYPE, never a composite DS component).
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		const toggle = findEditToggle63();
		expect(toggle).not.toBeNull();
		await user().press(hostOf(toggle as Instance63));
		expect(editorNodes63().length).toBeGreaterThan(0);
	});

	// C03-2 — the edit hold NEVER feeds the seam (D3 identity): every
	// recompose call consumes (snapshot, target) — never the held edit — and
	// edit interactions (text change, commit, revert) never re-run the seam.
	test("6.3-COMP-003 C03-2 [P1] the edit hold never feeds the seam: the recompose inputs stay (snapshot, target) and edit interactions never re-run it — RED: no toggle", async () => {
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		const seamCallsBefore = {
			project: mockProjectShareInputs61.mock.calls.length,
			compose: mockCompose62.mock.calls.length,
		};
		const toggle = findEditToggle63();
		expect(toggle).not.toBeNull();
		await user().press(hostOf(toggle as Instance63));
		const editors = editorNodes63();
		expect(editors.length).toBeGreaterThan(0);
		await user().clear(editorHost());
		await user().type(editorHost(), EDIT_MARKER_B_63);
		const toggleOff = findEditToggle63();
		expect(toggleOff).not.toBeNull();
		await user().press(hostOf(toggleOff as Instance63));
		// Re-enter and exit through the whitespace-revert path too.
		const toggleIn = findEditToggle63();
		expect(toggleIn).not.toBeNull();
		await user().press(hostOf(toggleIn as Instance63));
		const editorsAgain = editorNodes63();
		expect(editorsAgain.length).toBeGreaterThan(0);
		await user().clear(editorHost());
		await user().type(editorHost(), WHITESPACE_ONLY_63);
		const toggleOffAgain = findEditToggle63();
		expect(toggleOffAgain).not.toBeNull();
		await user().press(hostOf(toggleOffAgain as Instance63));
		// The seam NEVER saw the held edit and NEVER re-ran.
		expect(mockProjectShareInputs61.mock.calls.length).toBe(seamCallsBefore.project);
		expect(mockCompose62.mock.calls.length).toBe(seamCallsBefore.compose);
		const recordedSeamArgs = JSON.stringify([
			mockProjectShareInputs61.mock.calls,
			mockCompose62.mock.calls,
		]);
		expect(recordedSeamArgs).not.toContain(EDIT_MARKER_B_63);
		expect(mockProjectShareInputs61).toHaveBeenLastCalledWith(row61().data, "friend");
	});

	// C03-3 — census extension with the explicit 6.3 reason (the AC-owned
	// control): the ✎ Edit toggle is the ONLY admitted new onPress class,
	// present in every readable arm; every OTHER new onPress node still fails
	// and button roles stay chrome-exit-only. (The landed 6.1 C02-8 / 6.2
	// C01-6 census arms are re-pinned by DEV with recorded reasons when the
	// toggle lands — never silently.)
	test("6.3-COMP-003 C03-3 [P1] census extension: the ✎ Edit toggle is the ONLY admitted new control — every other new onPress node fails, button roles stay chrome-exit-only — RED: the toggle does not exist", async () => {
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		const pressables = onPressNodes61(screen.root);
		// The toggle is present (merged-element host; the composed accessible
		// name carries both frozen control bytes — a DEV rename is a
		// sanctioned explicit re-pin).
		const isEditToggle = (label: unknown): boolean =>
			typeof label === "string" &&
			label.includes(EDIT_ICON_BYTES_63) &&
			label.includes(EDIT_LABEL_BYTES_63);
		expect(pressables.some((node) => isEditToggle(node.label))).toBe(true);
		// 6.4 SANCTIONED RE-PIN (explicit reason, recorded — never silent): the
		// AC-owned send control (6.4-COMP-001 C01-1; FR-39) is the ONE further
		// admitted onPress/button-role class — the bottom ActionBar's
		// merged-element host identified by its composed frozen-cell accessible
		// name ("↑" + "Share…"). Every OTHER new onPress/button-role node still
		// fails.
		const isSendControl64 = (label: unknown): boolean =>
			typeof label === "string" && label.includes("↑") && label.includes("Share…");
		for (const node of pressables) {
			const isChromeExit = node.label === strings.backActionLabel;
			const isTargetRow =
				typeof node.testID === "string" && node.testID.startsWith("share-target-");
			const isNoteControl = node.label === NOTE_BYTES_62;
			expect(
				isChromeExit ||
					isTargetRow ||
					isNoteControl ||
					isEditToggle(node.label) ||
					isSendControl64(node.label),
			).toBe(true);
		}
		// 6.3 SCAFFOLD CORRECTION (recorded, explicit reason — never silent):
		// the scaffolded "button roles stay chrome-exit-only" tooth is
		// unsatisfiable alongside C02-1's own button-role pin for the SAME
		// AC-owned control (the toggle is a merged-element BUTTON-ROLE
		// Pressable — the DrillInHeader-exit house precedent). The tooth's
		// intent — no UNACCOUNTED button-role controls — is preserved: the
		// admission is exactly the toggle (composed frozen-cell name; the
		// onPress census above already admits it), and every OTHER
		// button-role node must still be the chrome exit. The 6.4 send control
		// joins the admission per the re-pin above.
		const buttons = screen.queryAllByRole("button");
		for (const button of buttons) {
			const label = button.props.accessibilityLabel;
			const isChromeExit = label === strings.backActionLabel;
			expect(isChromeExit || isEditToggle(label) || isSendControl64(label)).toBe(true);
		}
	});

	// C03-4 — read-only invariant probes stay green across the FULL edit
	// journey: zero write-queue/draft/meta engagement, zero telemetry, and no
	// loading/skeleton/toast vocabulary anywhere (the 6.1 C01/C02-10 shapes).
	test("6.3-COMP-003 C03-4 [P1] read-only invariant probes stay green across the full edit journey — zero write-queue/draft/meta engagement, no spinner/skeleton/toast — RED: the journey cannot start (no toggle)", async () => {
		const spies = seedRuntimeSpy61();
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		const arm = render(<EntryShare61 />);
		await flushRead61();
		const toggle = findEditToggle63();
		expect(toggle).not.toBeNull();
		await user().press(hostOf(toggle as Instance63));
		const editors = editorNodes63();
		expect(editors.length).toBeGreaterThan(0);
		await user().clear(editorHost());
		await user().type(editorHost(), EDIT_MARKER_B_63);
		const toggleOff = findEditToggle63();
		expect(toggleOff).not.toBeNull();
		await user().press(hostOf(toggleOff as Instance63));
		// Whitespace arm through the revert path.
		const toggleIn = findEditToggle63();
		expect(toggleIn).not.toBeNull();
		await user().press(hostOf(toggleIn as Instance63));
		const editorsAgain = editorNodes63();
		expect(editorsAgain.length).toBeGreaterThan(0);
		await user().clear(editorHost());
		await user().type(editorHost(), WHITESPACE_ONLY_63);
		const toggleOffAgain = findEditToggle63();
		expect(toggleOffAgain).not.toBeNull();
		await user().press(hostOf(toggleOffAgain as Instance63));
		// 6.3 SCAFFOLD CORRECTION (recorded, explicit reason — never silent):
		// the scaffold queried the loading-state census AFTER `arm.unmount()`,
		// which throws "Unable to find node on an unmounted component" against
		// the detached tree (unobservable at RED — the arm RED'd at the missing
		// toggle before reaching this line). The census moves BEFORE the
		// unmount: the audited state is the journey's END state (the reverted
		// read-only preview), which exists only while mounted; the unmount
		// itself stays the screen-exit arm.
		// No loading state, no skeleton, no pull-to-refresh, no toast. 6.3
		// SCAFFOLD CORRECTION (recorded, explicit reason — same defect class as
		// the editorNodes63 helper): UNSAFE_getAllByType throws on an empty
		// tree, so a ZERO census can never run against it; the zero-assertion
		// house shape is the 6.1 C02-10 precedent (UNSAFE_queryAllByType → []).
		expect(screen.UNSAFE_queryAllByType(ActivityIndicator as never)).toHaveLength(0);
		expect(screen.UNSAFE_queryAllByType(RefreshControl as never)).toHaveLength(0);
		arm.unmount();
		// Zero write-seam engagement across open → edit → commit → revert →
		// exit.
		expectZeroWriteEngagement61(spies);
	});

	// C03-5 — 6.4 boundary negatives, SANCTIONED RE-PIN (explicit reason,
	// recorded — never silent): the sheet invocation and the Share… action are
	// now the story's OWN ACs (epics.md L1237–1249), so the static negative
	// keeps only the never-adopt sheet alternatives; the compose-failure pair
	// is CONSUMED by the page (pinned positively by CPIN-6.4b + the 6.4 C03
	// arms). The push-site census is re-pinned to the 6.4 reality without
	// weakening the no-new-push intent: the send path navigates by
	// `router.back()` (never a push), so the page's push sites stay EXACTLY
	// {the sparse-note edit push}.
	test("6.3-COMP-003 C03-5 [P1] 6.4 boundary negatives (re-pinned): no never-adopt sheet alternative, the push sites stay {sparse-note edit}, and the full edit journey records zero router pushes/navigations", async () => {
		const shareSource = readFileSync(join(__dirname, "share.tsx"), "utf8");
		for (const marker of NEVER_ADOPT_SHEET_MARKERS_64) {
			expect(shareSource.includes(marker)).toBe(false);
		}
		// Exactly ONE push site (the sparse-note's Edit push); no Share…
		// action and no sheet hand-off exists at 6.3 (6.4 owns send mechanics).
		const pushSites = shareSource.split("router.push").length - 1;
		expect(pushSites).toBe(1);
		// Behavioural half: the full edit journey records ZERO router
		// pushes/navigations for a NAMED entry (the note never renders).
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		const toggle = findEditToggle63();
		expect(toggle).not.toBeNull();
		await user().press(hostOf(toggle as Instance63));
		const editors = editorNodes63();
		expect(editors.length).toBeGreaterThan(0);
		await user().clear(editorHost());
		await user().type(editorHost(), EDIT_MARKER_B_63);
		const toggleOff = findEditToggle63();
		expect(toggleOff).not.toBeNull();
		await user().press(hostOf(toggleOff as Instance63));
		expect(
			__control.calls.filter((call) => call.method === "push" || call.method === "navigate"),
		).toHaveLength(0);
	});

	// C03-6 — a11y editor semantics: the multiline editor carries an
	// accessible name that is externalized-or-derived from frozen cells
	// (never inline copy — the exact cell plan is DEV-owned at implementation;
	// a DEV-invented new cell is a recorded correction), OS font scaling is
	// never disabled, and the editor announces no selection state.
	test("6.3-COMP-003 C03-6 [P1] a11y editor semantics: an externalized-or-derived accessible name, OS font scaling never disabled, no selection state on the editor — RED: no editor exists", async () => {
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		const toggle = findEditToggle63();
		expect(toggle).not.toBeNull();
		await user().press(hostOf(toggle as Instance63));
		const editors = editorNodes63();
		expect(editors.length).toBeGreaterThan(0);
		const editor = editors[0]!;
		expect(editor.props.multiline).toBe(true);
		// The accessible name is externalized-or-derived from frozen cells:
		// a string-table value or a composition carrying the frozen control
		// bytes — never an invented inline literal.
		const editorLabel = editor.props.accessibilityLabel;
		expect(typeof editorLabel).toBe("string");
		const label63 = editorLabel as string;
		expect(label63.length).toBeGreaterThan(0);
		const tableValues = new Set(
			Object.values(strings).filter((value): value is string => typeof value === "string"),
		);
		expect(
			tableValues.has(label63) ||
				(label63.includes(EDIT_ICON_BYTES_63) && label63.includes(EDIT_LABEL_BYTES_63)),
		).toBe(true);
		// OS font scaling never disabled.
		expect(editor.props.allowFontScaling).not.toBe(false);
		// The editor announces no selection/checked state beyond control
		// semantics.
		const editorState = editor.props.accessibilityState as Record<string, unknown> | undefined;
		if (editorState !== undefined && editorState !== null) {
			expect(editorState.selected).toBeUndefined();
			expect(editorState.checked).toBeUndefined();
		}
	});
});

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

describe("share: send mechanics — sheet-only path (6.4-COMP-001 + 6.4-COMP-004 C04-1 red scaffold)", () => {
	beforeEach(() => {
		mockRead61.mockReset();
		mockRead61.mockImplementation(async () => null);
		mockProjectShareInputs61.mockClear();
		mockCompose62.mockClear();
		__control.reset();
		runtimeAccess.setStoreRuntime(null);
		// The seam double ALWAYS resolves by default so a landed send handler
		// can never hang or reject by accident; each outcome arm overrides.
		jest.spyOn(Share, "share").mockResolvedValue({ action: "sharedAction" });
	});

	afterEach(() => {
		jest.restoreAllMocks();
		__control.reset();
		runtimeAccess.setStoreRuntime(null);
		mockRead61.mockReset();
		mockRead61.mockImplementation(async () => null);
	});

	// C01-1 — the send control renders as the bottom ActionBar's single
	// full-width action: icon bytes (entryDetailShareIcon) + label bytes
	// (Share…) composed on the ONE merged-element host (the component's own
	// rule — the icon/label children are never separately traversable).
	test("6.4-COMP-001 C01-1 [P1] the send control renders as the bottom ActionBar's single full-width action — icon + label bytes composed on the merged-element host — RED: no send control exists in the landed 6.3 body", async () => {
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		const control = findSendControl64();
		// RED: the 6.3 body owns no send path — the control is absent.
		expect(control).not.toBeNull();
		const host = control as Instance63;
		const label = host.props.accessibilityLabel as string;
		expect(label.includes(strings.entryDetailShareIcon)).toBe(true);
		expect(label.includes(SEND_LABEL_BYTES_64)).toBe(true);
		// Exactly ONE merged-element host carries the composed bytes.
		// 6.4 SCAFFOLD CORRECTION (recorded, explicit reason — never silent):
		// the scaffolded raw-tree carrier census (root.findAll over
		// accessibilityLabel) is unsatisfiable against the REAL DS component's
		// construction: RN 0.86.2's Pressable propagates the accessibility
		// props to its host View, so the raw tree carries the composed name on
		// the composite Pressable, its inner Pressable instance, AND the host
		// View (verified by a deleted diagnostic probe — three nodes, one
		// testID). The census's intent — ONE merged accessibility element
		// carrying the name, never separately traversable duplicates — is
		// pinned by the accessibility-tree census instead (the 4.8 Save
		// button-role precedent): exactly ONE button-role node answers to the
		// composed name.
		const composedName64 = `${strings.entryDetailShareIcon} ${strings.shareSendLabel}`;
		expect(screen.queryAllByRole("button", { name: composedName64 })).toHaveLength(1);
	});

	// C01-3 — sheet-only-path: the send tap records EXACTLY ONE Share.share
	// call with content EXACTLY {message: held value} — byte-identical to the
	// compose spy's recorded REAL output (preview↔held↔sheet over the SAME
	// value; the 6.3 hand-off completed). The send never re-runs the seam and
	// never re-composes (D4).
	test("6.4-COMP-001 C01-3 [P1] the send tap records EXACTLY ONE Share.share call with content EXACTLY {message: held value} — byte-identical to the compose spy's recorded return, no re-compose, no seam re-run — RED: no send control exists", async () => {
		const sheetShare = sheetShare64();
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		const held = lastComposeReturn63();
		expect(held).not.toBeNull();
		const held64 = held as string;
		// The bubble renders the SAME value (preview↔held, 6.3 byte-identity).
		requirePayloadCarrier63(held64);
		const composeCallsBefore = mockCompose62.mock.calls.length;
		const seamCallsBefore = mockProjectShareInputs61.mock.calls.length;
		const control = findSendControl64();
		// RED: the 6.3 body owns no send path — the control is absent.
		expect(control).not.toBeNull();
		await user().press(hostOf(control as Instance63));
		await flushRead61();
		expect(sheetShare).toHaveBeenCalledTimes(1);
		const content = sheetShare.mock.calls[0]![0] as unknown as Record<string, unknown>;
		// EXACT shape — no url (no link generation, C04-1), no invented
		// title/subject/dialogTitle/excludedActivityTypes (D1/D7).
		expect(Object.keys(content).sort()).toEqual(["message"]);
		// Byte-identity: the sheet receives the held value verbatim.
		expect(content.message).toBe(held64);
		// The send never re-runs the seam, never re-composes.
		expect(mockCompose62.mock.calls).toHaveLength(composeCallsBefore);
		expect(mockProjectShareInputs61.mock.calls).toHaveLength(seamCallsBefore);
	});

	// C01-6 — sent-value guard (D4): with the edit hold OPEN, the sheet still
	// receives the held COMMITTED value (never the live draft) and the
	// editing session survives behind the sheet.
	test("6.4-COMP-001 C01-6 [P1] sent-value guard: with the edit hold open the sheet still receives the held committed value (never the live draft) and the editing session survives behind the sheet — RED: no send control exists", async () => {
		const sheetShare = sheetShare64();
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		const held = lastComposeReturn63();
		expect(held).not.toBeNull();
		const held64 = held as string;
		const toggle = findEditToggle63();
		expect(toggle).not.toBeNull();
		await user().press(hostOf(toggle as Instance63));
		const editors = editorNodes63();
		expect(editors.length).toBeGreaterThan(0);
		await user().clear(editorHost());
		await user().type(editorHost(), EDIT_MARKER_B_63);
		const control = findSendControl64();
		// RED: the 6.3 body owns no send path — the control is absent.
		expect(control).not.toBeNull();
		await user().press(hostOf(control as Instance63));
		await flushRead61();
		expect(sheetShare).toHaveBeenCalledTimes(1);
		const content = sheetShare.mock.calls[0]![0] as unknown as Record<string, unknown>;
		// The HELD committed value — never the live draft bytes.
		expect(content.message).toBe(held64);
		// The editing session survives behind the sheet, draft untouched.
		const editorsAfter = editorNodes63();
		expect(editorsAfter.length).toBeGreaterThan(0);
		expect(editorsAfter[0]!.props.value).toBe(EDIT_MARKER_B_63);
	});

	// C04-1 — no link generation (FR-39; D7): the recorded Share content
	// object carries NO url field ever — asserted on the exact recorded call.
	test("6.4-COMP-004 C04-1 [P1] no link generation: the recorded Share content object carries NO url field ever — RED: no send control exists", async () => {
		const sheetShare = sheetShare64();
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		const control = findSendControl64();
		// RED: the 6.3 body owns no send path — the control is absent.
		expect(control).not.toBeNull();
		await user().press(hostOf(control as Instance63));
		await flushRead61();
		expect(sheetShare).toHaveBeenCalledTimes(1);
		const content = sheetShare.mock.calls[0]![0] as unknown as Record<string, unknown>;
		expect("url" in content).toBe(false);
	});
});

describe("share: dismissal is not an error (6.4-COMP-002 + 6.4-COMP-001 C01-5 red scaffold)", () => {
	beforeEach(() => {
		mockRead61.mockReset();
		mockRead61.mockImplementation(async () => null);
		mockProjectShareInputs61.mockClear();
		mockCompose62.mockClear();
		__control.reset();
		runtimeAccess.setStoreRuntime(null);
		jest.spyOn(Share, "share").mockResolvedValue({ action: "sharedAction" });
	});

	afterEach(() => {
		jest.restoreAllMocks();
		__control.reset();
		runtimeAccess.setStoreRuntime(null);
		mockRead61.mockReset();
		mockRead61.mockImplementation(async () => null);
	});

	// C01-5 — BOTH calm outcomes (dismissedAction AND a rejected sheet
	// promise): zero navigation, zero error surface, zero announcement (D2 —
	// no ERR code exists for the send path; the Android always-sharedAction
	// platform quirk is recorded, the app stays calm in every case).
	test("6.4-COMP-001 C01-5 [P1] both calm outcomes (dismissedAction + rejected promise): zero navigation, zero error surface, zero announcement — RED: no sheet invocation exists to resolve or reject", async () => {
		const sheetShare = sheetShare64();
		for (const outcome of ["dismissed", "rejected"] as const) {
			if (outcome === "dismissed") {
				sheetShare.mockResolvedValue({ action: "dismissedAction" });
			} else {
				sheetShare.mockRejectedValueOnce(new Error("os-owned sheet outcome"));
			}
			const announce = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
			announce.mockClear();
			mockRead61.mockResolvedValue(row61());
			__control.setParams({ id: FIXT_ID_61 });
			const arm = render(<EntryShare61 />);
			await flushRead61();
			const callsBefore = __control.calls.length;
			const control = findSendControl64();
			// RED: no sheet invocation exists whose promise could settle.
			expect(control).not.toBeNull();
			await user().press(hostOf(control as Instance63));
			await flushRead61();
			// Zero navigation of ANY kind.
			expect(__control.calls.slice(callsBefore)).toHaveLength(0);
			// Zero announcement; zero error surface.
			expect(announce).not.toHaveBeenCalled();
			expect(screen.queryByTestId("quiet-error")).toBeNull();
			arm.unmount();
		}
	});

	// C02-1 — dismissedAction preserves the compose state INTACT (held value,
	// target selection, edit mode) with ZERO error surface (D2/UX-DR8).
	test("6.4-COMP-002 C02-1 [P1] dismissedAction preserves the compose state intact — held value still the preview carrier, target selection kept, the edit hold survives with its draft — and zero error surface — RED: no sheet invocation exists", async () => {
		const sheetShare = sheetShare64();
		sheetShare.mockResolvedValue({ action: "dismissedAction" });
		// Arm A (edit hold closed): the held value stays the single preview
		// carrier and the default target stays selected.
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		const armA = render(<EntryShare61 />);
		await flushRead61();
		const held = lastComposeReturn63();
		expect(held).not.toBeNull();
		const held64 = held as string;
		const controlA = findSendControl64();
		// RED: no sheet invocation exists whose promise could settle.
		expect(controlA).not.toBeNull();
		const callsBeforeA = __control.calls.length;
		await user().press(hostOf(controlA as Instance63));
		await flushRead61();
		expect(__control.calls.slice(callsBeforeA)).toHaveLength(0);
		expect(screen.queryByTestId("quiet-error")).toBeNull();
		expect(screen.queryByText(strings.errorEntryNotFound)).toBeNull();
		expect(screen.queryByText(strings.errorShareCompose)).toBeNull();
		requirePayloadCarrier63(held64);
		const rows = screen.getAllByTestId(/^share-target-/);
		expect(rows).toHaveLength(3);
		expect(rows[0]!.props.accessibilityState).toMatchObject({ selected: true });
		armA.unmount();
		// Arm B (edit hold OPEN): the editing session survives behind the
		// sheet with its live draft untouched (D2 — compose state preserved).
		__control.setParams({ id: FIXT_ID_61 });
		const armB = render(<EntryShare61 />);
		await flushRead61();
		const toggle = findEditToggle63();
		expect(toggle).not.toBeNull();
		await user().press(hostOf(toggle as Instance63));
		const editors = editorNodes63();
		expect(editors.length).toBeGreaterThan(0);
		await user().clear(editorHost());
		await user().type(editorHost(), EDIT_MARKER_B_63);
		const controlB = findSendControl64();
		expect(controlB).not.toBeNull();
		const callsBeforeB = __control.calls.length;
		await user().press(hostOf(controlB as Instance63));
		await flushRead61();
		expect(__control.calls.slice(callsBeforeB)).toHaveLength(0);
		expect(screen.queryByTestId("quiet-error")).toBeNull();
		const editorsAfter = editorNodes63();
		expect(editorsAfter.length).toBeGreaterThan(0);
		expect(editorsAfter[0]!.props.value).toBe(EDIT_MARKER_B_63);
		armB.unmount();
		// Arm C (automation expansion, recorded reason: the planned C02-1
		// preservation classes instantiated in their NON-trivial states — a
		// COMMITTED preview override and a SWITCHED target must both survive
		// a dismissedAction; D2 "compose state preserved intact"). The switch
		// happens FIRST (the structural reset discards the edit hold on every
		// seam commit), then the edit commits the override; the dismissal
		// must leave both untouched.
		__control.setParams({ id: FIXT_ID_61 });
		const armC = render(<EntryShare61 />);
		await flushRead61();
		await user().press(screen.getByTestId("share-target-ai-find-similar"));
		await flushRead61();
		const toggleC = findEditToggle63();
		expect(toggleC).not.toBeNull();
		await user().press(hostOf(toggleC as Instance63));
		const editorsC = editorNodes63();
		expect(editorsC.length).toBeGreaterThan(0);
		await user().clear(editorHost());
		await user().type(editorHost(), EDIT_MARKER_B_63);
		const toggleOffC = findEditToggle63();
		expect(toggleOffC).not.toBeNull();
		await user().press(hostOf(toggleOffC as Instance63));
		// The override committed as the held preview + send value.
		requirePayloadCarrier63(EDIT_MARKER_B_63);
		const controlC = findSendControl64();
		expect(controlC).not.toBeNull();
		const callsBeforeC = __control.calls.length;
		await user().press(hostOf(controlC as Instance63));
		await flushRead61();
		// Zero navigation, zero error surface — the calm arm.
		expect(__control.calls.slice(callsBeforeC)).toHaveLength(0);
		expect(screen.queryByTestId("quiet-error")).toBeNull();
		// The committed override is STILL the held preview carrier...
		requirePayloadCarrier63(EDIT_MARKER_B_63);
		// ...and the switched target selection survives.
		expect(
			screen.getByTestId("share-target-ai-find-similar").props.accessibilityState,
		).toMatchObject({ selected: true });
		armC.unmount();
	});

	// C02-2 — a REJECTED sheet promise takes the IDENTICAL calm arm (D2).
	test("6.4-COMP-002 C02-2 [P1] a rejected sheet promise takes the identical calm arm — stay on the page, compose state intact, zero error surface — RED: no sheet invocation exists", async () => {
		const sheetShare = sheetShare64();
		sheetShare.mockRejectedValueOnce(new Error("os-owned sheet outcome"));
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		const arm = render(<EntryShare61 />);
		await flushRead61();
		const held = lastComposeReturn63();
		expect(held).not.toBeNull();
		const held64 = held as string;
		const control = findSendControl64();
		// RED: no sheet invocation exists whose promise could settle.
		expect(control).not.toBeNull();
		const callsBefore = __control.calls.length;
		await user().press(hostOf(control as Instance63));
		await flushRead61();
		expect(__control.calls.slice(callsBefore)).toHaveLength(0);
		expect(screen.queryByTestId("quiet-error")).toBeNull();
		expect(screen.queryByText(strings.errorEntryNotFound)).toBeNull();
		expect(screen.queryByText(strings.errorShareCompose)).toBeNull();
		requirePayloadCarrier63(held64);
		arm.unmount();
	});

	// C02-2b (automation expansion, recorded reason — post-plan case ID per
	// the sanctioned 6.1 C02-2b/C02-5b precedent): D2's THIRD calm input
	// class — a sheet promise that RESOLVES with a shape the fail-closed
	// outcome decision rejects (an unrecognized action literal, or a null
	// result whose `action` access is undefined) — takes the SAME calm arm:
	// resolveShareSendOutcome's TypeError routes into the page's send-path
	// catch, so the page stays with zero navigation, zero error surface,
	// compose state intact, and zero announcement (a send-path shape
	// rejection can never become the compose-failure error — AD-9; the
	// Android always-sharedAction quirk makes this class platform-reachable
	// in principle, so the calm routing is pinned).
	test("6.4-COMP-002 C02-2b [P1] a RESOLVED sheet shape the fail-closed outcome decision rejects (unknown action literal / null result) takes the SAME calm arm — zero navigation, zero error surface, compose state intact, zero announcement", async () => {
		const sheetShare = sheetShare64();
		for (const shape of [{ action: "unknown-future-action" }, null] as Array<unknown>) {
			sheetShare.mockResolvedValue(shape as never);
			const announce = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
			announce.mockClear();
			mockRead61.mockResolvedValue(row61());
			__control.setParams({ id: FIXT_ID_61 });
			const arm = render(<EntryShare61 />);
			await flushRead61();
			const held = lastComposeReturn63();
			expect(held).not.toBeNull();
			const held64 = held as string;
			const control = findSendControl64();
			expect(control).not.toBeNull();
			const callsBefore = __control.calls.length;
			await user().press(hostOf(control as Instance63));
			await flushRead61();
			// Zero navigation of ANY kind; zero announcement; zero error
			// surface of EITHER arm (a shape rejection never steals the
			// compose-failure arm).
			expect(__control.calls.slice(callsBefore)).toHaveLength(0);
			expect(announce).not.toHaveBeenCalled();
			expect(screen.queryByTestId("quiet-error")).toBeNull();
			expect(screen.queryByText(strings.errorEntryNotFound)).toBeNull();
			expect(screen.queryByText(strings.errorShareCompose)).toBeNull();
			// The compose state is intact: the held value stays the preview
			// carrier and the default target stays selected.
			requirePayloadCarrier63(held64);
			expect(screen.getByTestId("share-target-friend").props.accessibilityState).toMatchObject({
				selected: true,
			});
			arm.unmount();
		}
	});

	// C02-3 — the AD-9 negative: no ERR code, no error surface, no retry
	// affordance exists for the send path in any reachable arm; the page's
	// pressables stay {chrome exit + 3 radio rows + the edit toggle + the ONE
	// send control}.
	test("6.4-COMP-002 C02-3 [P1] negative: no ERR code, error surface, or retry affordance exists for the send path — the pressable census stays pre-existing controls + the one send control — RED: no send control exists", async () => {
		const sheetShare = sheetShare64();
		sheetShare.mockResolvedValue({ action: "dismissedAction" });
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		const control = findSendControl64();
		// RED: no sheet invocation exists whose promise could settle.
		expect(control).not.toBeNull();
		await user().press(hostOf(control as Instance63));
		await flushRead61();
		expect(screen.queryByTestId("quiet-error")).toBeNull();
		const pressables = onPressNodes61(screen.root);
		expect(pressables).toHaveLength(6);
		expect(pressables.some((node) => node.label === strings.backActionLabel)).toBe(true);
		for (const text of previewTexts63()) {
			expect(text.startsWith("ERR_")).toBe(false);
		}
	});
});

describe("share: compose-failure arm + funnel re-partition (6.4-COMP-003 red scaffold)", () => {
	beforeEach(() => {
		mockRead61.mockReset();
		mockRead61.mockImplementation(async () => null);
		mockProjectShareInputs61.mockClear();
		mockCompose62.mockClear();
		__control.reset();
		runtimeAccess.setStoreRuntime(null);
		jest.spyOn(Share, "share").mockResolvedValue({ action: "sharedAction" });
	});

	afterEach(() => {
		jest.restoreAllMocks();
		__control.reset();
		runtimeAccess.setStoreRuntime(null);
		mockRead61.mockReset();
		mockRead61.mockImplementation(async () => null);
	});

	// The COMPOSE-stage corpus: the composition-ADJACENT decision module
	// (decideTargetAvailability → entryIsUnnamed) rejects a non-string stored
	// identity fact fail-closed at the read commit — the D6 compose-stage
	// class (the same fixture class the 6.1 funnel matrix exercises; DEV
	// re-pins that pin to the compose-failure arm under the sanctioned
	// inventory).
	function composeStageRow64(): EntryRow {
		return row61({ distillery: 42 });
	}

	// C03-1 — a COMPOSE-stage TypeError renders the full-page QuietError with
	// the SEEDED pair verbatim ("This entry can't be read." + "Back to
	// entry"); the committed error state is the page's ONLY content; the
	// action routes exactly one back.
	test("6.4-COMP-003 C03-1 [P1] a COMPOSE-stage TypeError renders the full-page QuietError with the seeded pair verbatim as the page's ONLY content, the action routing exactly one back — RED: the compose-stage class still funnels to the entry-not-found arm", async () => {
		mockRead61.mockResolvedValue(composeStageRow64());
		__control.setParams({ id: FIXT_ID_61 });
		const arm = render(<EntryShare61 />);
		await flushRead61();
		// The error arm committed (today: the ONE shared funnel arm).
		expect(screen.queryByTestId("quiet-error")).not.toBeNull();
		// RED: the SEEDED pair never renders — the entry-not-found copy does.
		expect(screen.queryByText(strings.errorShareCompose)).not.toBeNull();
		expect(screen.queryByText(strings.errorShareComposeAction)).not.toBeNull();
		// The committed error state is the page's ONLY content.
		expect([...previewTexts63()].sort()).toEqual(
			[strings.errorShareCompose, strings.errorShareComposeAction].sort(),
		);
		// The recovery action routes EXACTLY once back (never push/navigate).
		const callsBefore = __control.calls.length;
		const errorAction = within(screen.getByTestId("quiet-error")).getByRole("button");
		expect(errorAction.props.accessibilityLabel).toBe(strings.errorShareComposeAction);
		await user().press(errorAction);
		expect(__control.calls.slice(callsBefore).map((call) => call.method)).toEqual(["back"]);
		arm.unmount();
	});

	// C03-2 — the internal code is never rendered (NFR-9): neither
	// ERR_SHARE_COMPOSE_FAILED nor ERR_ENTRY_NOT_FOUND reaches any painted
	// text on the compose-failure arm.
	test("6.4-COMP-003 C03-2 [P1] ERR_SHARE_COMPOSE_FAILED and ERR_ENTRY_NOT_FOUND are never rendered on the compose-failure arm (code non-rendering negative)", async () => {
		mockRead61.mockResolvedValue(composeStageRow64());
		__control.setParams({ id: FIXT_ID_61 });
		const arm = render(<EntryShare61 />);
		await flushRead61();
		expect(screen.queryByTestId("quiet-error")).not.toBeNull();
		expect(screen.queryByText("ERR_SHARE_COMPOSE_FAILED")).toBeNull();
		expect(screen.queryByText("ERR_ENTRY_NOT_FOUND")).toBeNull();
		for (const text of previewTexts63()) {
			expect(text.startsWith("ERR_")).toBe(false);
		}
		arm.unmount();
	});

	// C03-3 — re-partition negative direction A: READ-stage failures (missing
	// null row / unreadable row) NEVER render the compose-failure copy — they
	// keep the UNCHANGED errorEntryNotFound arm byte-green.
	test("6.4-COMP-003 C03-3 [P1] re-partition negative direction A: READ-stage failures keep the UNCHANGED errorEntryNotFound arm and never render the compose-failure copy", async () => {
		const arms: Array<[string, () => void]> = [
			["missing-null-row", () => mockRead61.mockResolvedValue(null)],
			["unreadable-row", () => mockRead61.mockResolvedValue(row61({ verdict: "Transcendent" }))],
		];
		for (const [, seed] of arms) {
			seed();
			__control.setParams({ id: FIXT_ID_61 });
			const arm = render(<EntryShare61 />);
			await flushRead61();
			expect(screen.queryByTestId("quiet-error")).not.toBeNull();
			expect(screen.queryByText(strings.errorEntryNotFound)).not.toBeNull();
			expect(screen.queryByText(strings.errorShareCompose)).toBeNull();
			expect(screen.queryByText(strings.errorShareComposeAction)).toBeNull();
			arm.unmount();
		}
	});

	// C03-4 — re-partition negative direction B: a COMPOSE-stage TypeError
	// NEVER renders the entry-not-found copy (the classes must not share an
	// arm — NFR-9 one code per surface).
	test("6.4-COMP-003 C03-4 [P1] re-partition negative direction B: a COMPOSE-stage TypeError NEVER renders the entry-not-found copy — RED: the classes still share one arm", async () => {
		mockRead61.mockResolvedValue(composeStageRow64());
		__control.setParams({ id: FIXT_ID_61 });
		const arm = render(<EntryShare61 />);
		await flushRead61();
		// RED: the compose-stage class lands on the entry-not-found arm today.
		expect(screen.queryByText(strings.errorEntryNotFound)).toBeNull();
		expect(screen.queryByText(strings.errorEntryNotFoundAction)).toBeNull();
		expect(screen.queryByText(strings.errorShareCompose)).not.toBeNull();
		arm.unmount();
	});

	// C03-5 — nothing sent, nothing lost: the compose-failure arm carries
	// ZERO sheet engagement and ZERO write-seam engagement (the flow was
	// read-only all along — D6/D8).
	test("6.4-COMP-003 C03-5 [P1] nothing sent, nothing lost: the compose-failure arm carries zero sheet engagement and zero write-seam engagement — RED: the compose-failure arm does not exist yet", async () => {
		const sheetShare = sheetShare64();
		const spies = seedRuntimeSpy61();
		mockRead61.mockResolvedValue(composeStageRow64());
		__control.setParams({ id: FIXT_ID_61 });
		const arm = render(<EntryShare61 />);
		await flushRead61();
		expect(sheetShare).not.toHaveBeenCalled();
		expectZeroWriteEngagement61(spies);
		// The arm under proof is the COMPOSE-failure arm — it must exist to
		// carry the zero-engagement proof.
		// RED: the seeded pair never renders today.
		expect(screen.queryByText(strings.errorShareCompose)).not.toBeNull();
		arm.unmount();
	});

	// C03-6 — chrome preservation (E6-R08): the monotonic bare-chrome gate
	// and the DrillInHeader chrome hold across BOTH error arms; the committed
	// error state is the page's ONLY content on the compose-failure arm.
	test("6.4-COMP-003 C03-6 [P1] chrome preservation: the bare-chrome pre-commit gate holds and the DrillInHeader chrome stays across the compose-failure arm with the error state as the ONLY content — RED: the compose-failure arm does not exist yet", async () => {
		// Bare-chrome pre-commit (the gate's byte-green half, inherited by both
		// arms): a pending read paints chrome ONLY.
		mockRead61.mockImplementation(() => new Promise<never>(() => undefined));
		__control.setParams({ id: FIXT_ID_61 });
		const pending = render(<EntryShare61 />);
		await flushRead61();
		expect(screen.queryByTestId("quiet-error")).toBeNull();
		expect(screen.queryByTestId("share-target-friend")).toBeNull();
		pending.unmount();
		// The compose-failure arm: chrome preserved, ONLY content.
		mockRead61.mockReset();
		mockRead61.mockResolvedValue(composeStageRow64());
		__control.setParams({ id: FIXT_ID_61 });
		const arm = render(<EntryShare61 />);
		await flushRead61();
		expect(screen.getByTestId("drill-in-header-title").props.children).toBe(
			strings.entryDetailShareLabel,
		);
		// RED: the seeded pair never renders today.
		expect([...previewTexts63()].sort()).toEqual(
			[strings.errorShareCompose, strings.errorShareComposeAction].sort(),
		);
		arm.unmount();
	});
});

// ---------------------------------------------------------------------------
// Story 6.4 DEV arms — the planned cases the TEA scaffold left to DEV (brief
// §Planned test inventory: C01-2/C01-4, C04-2…C04-4, R01, plus the carried
// guard-disposition pins). ADDITIVE ONLY: every scaffold assertion above is
// preserved exactly as authored (the sanctioned re-pins carry their explicit
// 6.4 reasons in place). The OS sheet stays the runtime boundary: every arm
// rides the mocked core-Share seam double (D1) — never the native sheet.
// ---------------------------------------------------------------------------

describe("share: send control state + completed-send outcome (6.4-COMP-001 C01-2/C01-4 DEV arms)", () => {
	beforeEach(() => {
		mockRead61.mockReset();
		mockRead61.mockImplementation(async () => null);
		mockProjectShareInputs61.mockClear();
		mockCompose62.mockClear();
		__control.reset();
		runtimeAccess.setStoreRuntime(null);
		jest.spyOn(Share, "share").mockResolvedValue({ action: "sharedAction" });
	});

	afterEach(() => {
		jest.restoreAllMocks();
		__control.reset();
		runtimeAccess.setStoreRuntime(null);
		mockRead61.mockReset();
		mockRead61.mockImplementation(async () => null);
	});

	/** D3's structural guarantee, asserted per arm: no disabled state exists. */
	function expectNeverDisabled64(control: Instance63): void {
		const props = control.props as Record<string, unknown>;
		expect(props.disabled).toBeUndefined();
		const state = props.accessibilityState as Record<string, unknown> | undefined;
		if (state !== undefined && state !== null) {
			expect(state.disabled).toBeFalsy();
		}
	}

	// C01-2 — never-disabled census: `accessibilityState.disabled` falsy and
	// the `disabled` prop absent in EVERY reachable found-row arm (named,
	// post-switch, unnamed, edit-open — D3's structural guarantee).
	test("6.4-COMP-001 C01-2 [P1] the send control is NEVER disabled — no disabled state in any reachable found-row arm (named, post-switch, unnamed, edit-open)", async () => {
		// Named row.
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		const named = render(<EntryShare61 />);
		await flushRead61();
		let control = findSendControl64();
		expect(control).not.toBeNull();
		expectNeverDisabled64(control as Instance63);
		// Post-switch (the same body, another reachable render).
		await user().press(screen.getByTestId("share-target-ai-find-similar"));
		await flushRead61();
		control = findSendControl64();
		expect(control).not.toBeNull();
		expectNeverDisabled64(control as Instance63);
		// The target matrix's third reachable leg (automation expansion,
		// recorded reason: the planned C01-2 census names the TARGET matrix —
		// D3's invariance is pinned across ALL THREE targets, never
		// find-similar alone; the named buy target is selectable, so this arm
		// is reachable).
		await user().press(screen.getByTestId("share-target-ai-buy"));
		await flushRead61();
		control = findSendControl64();
		expect(control).not.toBeNull();
		expectNeverDisabled64(control as Instance63);
		expect(screen.getByTestId("share-target-ai-buy").props.accessibilityState).toMatchObject({
			selected: true,
		});
		named.unmount();
		// Unnamed row (the buy target disables — the send control never does).
		mockRead61.mockResolvedValue(row61(UNNAMED_61));
		__control.setParams({ id: FIXT_ID_61 });
		const unnamed = render(<EntryShare61 />);
		await flushRead61();
		control = findSendControl64();
		expect(control).not.toBeNull();
		expectNeverDisabled64(control as Instance63);
		// Edit mode open.
		const toggle = findEditToggle63();
		expect(toggle).not.toBeNull();
		await user().press(hostOf(toggle as Instance63));
		control = findSendControl64();
		expect(control).not.toBeNull();
		expectNeverDisabled64(control as Instance63);
		unnamed.unmount();
	});

	// C01-4 — a completed send returns to Entry Detail with EXACTLY one
	// router.back(); zero toast primitives, zero announcement (D2 — the return
	// IS the confirmation).
	test("6.4-COMP-001 C01-4 [P1] a completed send returns to Entry Detail with EXACTLY one router.back() — zero announcement, zero loading/toast furniture", async () => {
		const sheetShare = sheetShare64();
		sheetShare.mockResolvedValue({ action: "sharedAction" });
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		const arm = render(<EntryShare61 />);
		await flushRead61();
		const announce = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
		announce.mockClear();
		const callsBefore = __control.calls.length;
		const control = findSendControl64();
		expect(control).not.toBeNull();
		await user().press(hostOf(control as Instance63));
		await flushRead61();
		// EXACTLY one back-navigation (never push/navigate).
		expect(__control.calls.slice(callsBefore).map((call) => call.method)).toEqual(["back"]);
		// Zero announcement; the house no-loading/no-toast furniture census.
		expect(announce).not.toHaveBeenCalled();
		expect(screen.UNSAFE_queryAllByType(ActivityIndicator as never)).toHaveLength(0);
		expect(screen.UNSAFE_queryAllByType(RefreshControl as never)).toHaveLength(0);
		arm.unmount();
	});
});

describe("share: negative inventory (6.4-COMP-004 C04-2…C04-4 DEV arms)", () => {
	beforeEach(() => {
		mockRead61.mockReset();
		mockRead61.mockImplementation(async () => null);
		mockProjectShareInputs61.mockClear();
		mockCompose62.mockClear();
		__control.reset();
		runtimeAccess.setStoreRuntime(null);
		jest.spyOn(Share, "share").mockResolvedValue({ action: "sharedAction" });
	});

	afterEach(() => {
		jest.restoreAllMocks();
		__control.reset();
		runtimeAccess.setStoreRuntime(null);
		mockRead61.mockReset();
		mockRead61.mockImplementation(async () => null);
	});

	// C04-2 — zero web-preview/link surfaces (static census, compile-time
	// evidence): the page source carries no WebView/link/clipboard token, and
	// no new route module exists beside the page (the sheet is not a route).
	test("6.4-COMP-004 C04-2 [P1] zero web-preview/link surfaces: no WebView/Linking/navigator.share/Clipboard token in the page source and no new share route module exists", () => {
		const shareSource = readFileSync(join(__dirname, "share.tsx"), "utf8");
		for (const banned of [
			"WebView",
			"Linking",
			"navigator.share",
			"Clipboard",
			"expo-sharing",
			"ShareSheet",
		]) {
			expect(shareSource.includes(banned)).toBe(false);
		}
		const siblings = readdirSync(__dirname)
			.filter((name) => name.startsWith("share"))
			.sort();
		expect(siblings).toEqual(["share.render.test.tsx", "share.tsx"]);
	});

	// C04-3 — zero share history: the send adds ZERO instrumentation — the
	// write-seam spies stay silent across a send outcome, and the page source
	// carries no storage/serializer token (the zero-instrumentation invariant
	// extended to send outcomes).
	test("6.4-COMP-004 C04-3 [P1] zero share history: the write-seam spies stay silent across a send outcome and the page source carries no storage/serializer token", async () => {
		const shareSource = readFileSync(join(__dirname, "share.tsx"), "utf8");
		for (const banned of ["AsyncStorage", "MMKV", "localStorage", "SharedPreferences"]) {
			expect(shareSource.includes(banned)).toBe(false);
		}
		const spies = seedRuntimeSpy61();
		const sheetShare = sheetShare64();
		sheetShare.mockResolvedValue({ action: "dismissedAction" });
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		const arm = render(<EntryShare61 />);
		await flushRead61();
		const control = findSendControl64();
		expect(control).not.toBeNull();
		await user().press(hostOf(control as Instance63));
		await flushRead61();
		expect(sheetShare).toHaveBeenCalledTimes(1);
		expectZeroWriteEngagement61(spies);
		arm.unmount();
	});

	// C04-4 — zero inbound share-intent handling + the button-role census
	// admitting ONLY the pre-existing controls plus the ONE send control (no
	// in-app copy button — the OS sheet owns copying).
	test("6.4-COMP-004 C04-4 [P1] zero inbound receiving and the button-role census stays {chrome exit, edit toggle, send control} — no in-app copy button", async () => {
		const shareSource = readFileSync(join(__dirname, "share.tsx"), "utf8");
		for (const banned of ["Linking.addEventListener", "getInitialURL", "ShareIntent"]) {
			expect(shareSource.includes(banned)).toBe(false);
		}
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		const buttons = screen.queryAllByRole("button");
		const labels = buttons.map((button) => button.props.accessibilityLabel);
		expect(labels).toHaveLength(3);
		expect(labels).toContain(strings.backActionLabel);
		expect(
			labels.some(
				(label) => typeof label === "string" && label.includes("✎") && label.includes("Edit"),
			),
		).toBe(true);
		expect(
			labels.some(
				(label) => typeof label === "string" && label.includes("↑") && label.includes("Share…"),
			),
		).toBe(true);
	});
});

describe("share: resolver-closure identity + teeth (carried advisory a; 6.4 R01 DEV arms)", () => {
	beforeEach(() => {
		mockRead61.mockReset();
		mockRead61.mockImplementation(async () => null);
		mockProjectShareInputs61.mockClear();
		mockCompose62.mockClear();
		__control.reset();
		runtimeAccess.setStoreRuntime(null);
		jest.spyOn(Share, "share").mockResolvedValue({ action: "sharedAction" });
	});

	afterEach(() => {
		jest.restoreAllMocks();
		__control.reset();
		runtimeAccess.setStoreRuntime(null);
		mockRead61.mockReset();
		mockRead61.mockImplementation(async () => null);
	});

	// R01-1 — identity stability: the options builder's four resolver
	// identities are NOT churned across recomposes. The three data-independent
	// resolvers are module-level constants; the type-aware origin resolver is
	// memoized per stored type (single slot) — so EVERY recorded composer call
	// observes the SAME function identities while the row's stored type is
	// unchanged (target switches, the D10 focus-return re-read).
	test("6.4 R01-1 [P1] resolver-closure identity stability: the four injected resolver identities are stable across target-switch and focus-return recomposes (advisory a)", async () => {
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		expect(mockCompose62.mock.calls.length).toBeGreaterThan(0);
		// A target switch recomposes over the SAME snapshot.
		await user().press(screen.getByTestId("share-target-ai-find-similar"));
		await flushRead61();
		// A genuine focus return re-reads and recomposes (first focus is the
		// guard's no-op; the D10 path owns every later focus).
		await act(async () => __control.focus("root"));
		await flushRead61();
		__control.focus(null);
		await flushRead61();
		await act(async () => __control.focus("root"));
		await flushRead61();
		const calls = mockCompose62.mock.calls;
		expect(calls.length).toBeGreaterThanOrEqual(3);
		const first = calls[0]![2] as Record<string, unknown>;
		for (const call of calls) {
			const options = call[2] as Record<string, unknown>;
			expect(options.typeLabelFor).toBe(first.typeLabelFor);
			expect(options.flavorLabelFor).toBe(first.flavorLabelFor);
			expect(options.dateFor).toBe(first.dateFor);
			expect(options.originLabelFor).toBe(first.originLabelFor);
		}
		// Byte-parity continuity (the W01-R census neighborhood): the injected
		// option VALUES stay the frozen cells across every recorded call.
		for (const call of calls) {
			const options = call[2] as Record<string, unknown>;
			expect(options.shareFriendIntroLoved).toBe(strings.shareFriendIntroLoved);
			expect(options.shareFindSimilarTemplate).toBe(strings.shareFindSimilarTemplate);
		}
	});

	// R01-2 — typeLabelFor teeth against the REAL composer: an unknown
	// nonblank type rides verbatim; `other` resolves to the consumed
	// catalogTypeOther cell.
	test("6.4 R01-2 [P1] typeLabelFor teeth: unknown nonblank type verbatim; other resolves to the catalogTypeOther cell (real composer)", async () => {
		mockRead61.mockResolvedValue(row61({ type: "Mezcal Joven" }));
		__control.setParams({ id: FIXT_ID_61 });
		const unknownArm = render(<EntryShare61 />);
		await flushRead61();
		const unknownPayload = lastComposeReturn63();
		expect(unknownPayload).not.toBeNull();
		expect(unknownPayload).toContain("Mezcal Joven");
		unknownArm.unmount();
		mockRead61.mockResolvedValue(row61({ type: "other" }));
		__control.setParams({ id: FIXT_ID_61 });
		const otherArm = render(<EntryShare61 />);
		await flushRead61();
		const otherPayload = lastComposeReturn63();
		expect(otherPayload).not.toBeNull();
		expect(otherPayload).toContain(strings.catalogTypeOther);
		otherArm.unmount();
	});

	// R01-3 — originLabelFor teeth: an unlisted (retired) origin id rides
	// verbatim via getOriginDisplayLabel; a null origin contributes nothing
	// (the category fill degrades to the type label alone).
	test("6.4 R01-3 [P1] originLabelFor teeth: unlisted origin id verbatim; null origin degrades the category to the type label alone (real composer)", async () => {
		mockRead61.mockResolvedValue(row61({ origin: "nowhere-at-all" }));
		__control.setParams({ id: FIXT_ID_61 });
		const retiredArm = render(<EntryShare61 />);
		await flushRead61();
		const retiredPayload = lastComposeReturn63();
		expect(retiredPayload).not.toBeNull();
		expect(retiredPayload).toContain("nowhere-at-all Scotch");
		retiredArm.unmount();
		mockRead61.mockResolvedValue(row61({ origin: null }));
		__control.setParams({ id: FIXT_ID_61 });
		const nullArm = render(<EntryShare61 />);
		await flushRead61();
		const nullPayload = lastComposeReturn63();
		expect(nullPayload).not.toBeNull();
		expect(nullPayload).toContain("I loved this Scotch:");
		nullArm.unmount();
	});

	// R01-4 — flavorLabelFor teeth: an unresolvable tag id contributes
	// NOTHING while the resolvable tags still fill (the stored-order
	// membership semantics).
	test("6.4 R01-4 [P1] flavorLabelFor teeth: an unresolvable tag id contributes nothing; resolvable tags still fill (real composer)", async () => {
		mockRead61.mockResolvedValue(
			row61({ flavor_tags: JSON.stringify(["flavor-smoke", "ghost-tag"]) }),
		);
		__control.setParams({ id: FIXT_ID_61 });
		const arm = render(<EntryShare61 />);
		await flushRead61();
		const payload = lastComposeReturn63();
		expect(payload).not.toBeNull();
		expect(payload).toContain("Smoke");
		expect(payload).not.toContain("ghost-tag");
		arm.unmount();
	});

	// R01-5 — dateFor teeth: the unnamed friend intro carries the locked UTC
	// day + short month + full year composition. The negative leg (an
	// unparseable logged_at reaching the composer) is UNREACHABLE through the
	// page — the 4.7 readability gate rejects it at the read stage (recorded
	// disposition, never a silent gap): the gate's rejection is pinned by the
	// 6.1 C02-3 unreadable-unparseable-logged-at arm.
	test("6.4 R01-5 [P1] dateFor teeth: the unnamed friend intro carries the locked UTC date composition (real composer)", async () => {
		mockRead61.mockResolvedValue(row61(UNNAMED_61));
		__control.setParams({ id: FIXT_ID_61 });
		const arm = render(<EntryShare61 />);
		await flushRead61();
		const payload = lastComposeReturn63();
		expect(payload).not.toBeNull();
		expect(payload).toContain("30 Jul 2026");
		arm.unmount();
	});
});

describe("share: carried guard dispositions (advisory b DEV arms)", () => {
	beforeEach(() => {
		mockRead61.mockReset();
		mockRead61.mockImplementation(async () => null);
		mockProjectShareInputs61.mockClear();
		mockCompose62.mockClear();
		__control.reset();
		runtimeAccess.setStoreRuntime(null);
		jest.spyOn(Share, "share").mockResolvedValue({ action: "sharedAction" });
	});

	afterEach(() => {
		jest.restoreAllMocks();
		__control.reset();
		runtimeAccess.setStoreRuntime(null);
		mockRead61.mockReset();
		mockRead61.mockImplementation(async () => null);
	});

	// Guard disposition 1 of 2 (recorded at 6.4): the `id === undefined`
	// safety net is KEPT as load-bearing — its pinned behavior is that a
	// paramless mount stays bare chrome, never reaches the store seam, and
	// never crashes. Guard disposition 2 of 2 (the unreachable
	// snapshot/availability fallthrough) is recorded-only per the brief (the
	// dispatch named one guard; the records carry two — the discrepancy is
	// recorded in the story record).
	test("6.4 guard-1 [P1] a paramless mount stays bare chrome, never reaches the store seam, and never crashes (the id === undefined safety net is load-bearing)", async () => {
		const readCallsBefore = mockRead61.mock.calls.length;
		__control.setParams({});
		render(<EntryShare61 />);
		await flushRead61();
		// Bare chrome: the monotonic gate fences the uninitialized state.
		expect(screen.queryByTestId("quiet-error")).toBeNull();
		expect(screen.queryByTestId("share-target-friend")).toBeNull();
		expect(screen.queryByTestId("drill-in-header-title")).not.toBeNull();
		// The store seam was never reached.
		expect(mockRead61.mock.calls.length).toBe(readCallsBefore);
	});
});
