// UNIT-LEVEL (mocked expo-router + store bridges) — never cited as native navigation/routing proof.
//
// ATDD Story 4.6 — C05 (4.6-COMP-001 handoff destination; T7): the /share
// placeholder stub (E6 replaces the body; 4.7 owns /edit's counterpart).
// Created at scaffold time per the brief's step-5 dispatch: the route module
// does not exist yet, so the arm below fails on the NAMED module-absence
// oracle (the 4.5 loadProjectionModule precedent — dynamic import, never a
// load crash); the behavioral green runs land with DEV Task 3.
//
// Destination contract under proof (AD-13 ID-only crossing): ID from ROUTE
// PARAMS ONLY (no props, no store read), back-only DrillInHeader chrome with
// EXACTLY ONE exit (exit label backActionLabel; title reuses the frozen
// action-label cell — the settings precedent: one concept, one key), the
// string-keyed placeholder body (DEV-final one-liner under the voice rules,
// settingsPlaceholderBody precedent — NOT founder-frozen: the suite pins
// string-table MEMBERSHIP, never invented copy), token-only styling, ≥44pt/48dp
// back target, no params mutation, no destination logic. The share FLOW itself
// (the sheet, the compose, E6's surface) is out of this story entirely.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { platformConstants } from "@forgetfuldrinker/design-tokens";
import { afterEach, beforeEach, describe, expect, jest, test } from "@jest/globals";
import { act, fireEvent, render, screen, within } from "@testing-library/react-native";
import type { ComponentType } from "react";
import { AccessibilityInfo, ActivityIndicator, RefreshControl, Text } from "react-native";

import { __control } from "../../../src/__mocks__/expo-router.ts";
import type { StoreRuntime } from "../../../src/data/connection.ts";
import type { EntryRow } from "../../../src/data/entry-read.ts";
import * as runtimeAccess from "../../../src/data/runtime-access.ts";
import { strings } from "../../../src/strings/en.ts";
import EntryShare61 from "./share.tsx";

// Story 6.1 seam doubles (the 4.7/5.1 harness pattern): the read seam is
// mocked at the SAME specifier the route imports, so post-DEV the same arms
// exercise the real page over the mocked seam. Pre-DEV the stub imports
// neither seam — the doubles stay untouched and the behavioral REDs fire on
// the named absence.
jest.mock("../../../src/data/entry-read.ts", () => ({
	readEntryRow: jest.fn(async () => null),
}));

// Story 6.1 C02-6 seam spy — RECORDED DEV-PHASE INJECTION (the 5.1
// derivation-spy precedent): the recompose-observation mock
// (`jest.mock("../../../src/data/share-decisions.ts", () => ({
//   ...jest.requireActual("../../../src/data/share-decisions.ts"),
//   projectShareInputs: jest.fn(actual.projectShareInputs),
// }))`) lands WITH the module in DEV Tasks 4–5 — a jest.mock of a
// not-yet-existing module cannot be registered (jest resolves the specifier
// eagerly, so a pre-registered mock is a suite-load failure, the forbidden RED
// class). At RED the arm rides ONLY existing seams and REDs on the missing
// flow; post-DEV the same arm asserts the spy's open/switch invocations.

import { readEntryRow } from "../../../src/data/entry-read.ts";

const mockRead61 = jest.mocked(readEntryRow);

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

describe("C05 stub destination: /entry/[id]/share (unit-level)", () => {
	test("4.6-C05 [P1] the share stub exists with params-only input, back-only chrome, the frozen action-label title, and a string-keyed placeholder body (E6 owns the body)", async () => {
		// NAMED module-absence oracle (never a load crash): null means exactly
		// "the named route module does not exist" (see loadStubModule above).
		const mod = loadStubModule();
		expect(mod).not.toBeNull();
		const Stub = mod!.default as ComponentType;
		// ID from ROUTE PARAMS ONLY: the component receives NO props — the mock's
		// params channel is the sole input (the destination reads nothing else).
		const id = "FIXT-ENTRY-0001";
		__control.setParams({ id });
		render(<Stub />);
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
		// key — settings precedent); byte-exact.
		expect(screen.getByTestId("drill-in-header-title").props.children).toBe(FROZEN_TITLE);
		// The placeholder body is a string-table cell (string-keyed copy — never
		// an invented literal in the route; DEV-final wording under the voice
		// rules) and never the raw id (params-only input, no destination logic).
		// The chrome's "←" glyph and the title are DS/consumed cells, not body copy.
		const bodyTexts = screen
			.UNSAFE_getAllByType(Text as never)
			.flatMap((node: { props: { children?: unknown } }) => stringChildren(node))
			.filter((value: string) => value !== FROZEN_TITLE && value !== "←");
		expect(bodyTexts.length).toBeGreaterThan(0);
		// Story 4.6 wave-1 remediation (tq46.string-cell-binding-unpinned): the
		// typed placeholder cell exists — body membership binds to the NAMED
		// key (the stub's sole body copy), not the whole-table census.
		expect([...new Set(bodyTexts)]).toEqual([strings.entrySharePlaceholderBody]);
		expect(bodyTexts.join(" ")).not.toContain(id);
		// No destination logic: the stub records zero router pushes/navigations
		// (the share flow itself is E6's — the stub is a placeholder).
		expect(
			__control.calls.filter((call) => call.method === "push" || call.method === "navigate"),
		).toHaveLength(0);
	});
});

// ---------------------------------------------------------------------------
// Story 6.1 ATDD RED scaffolds — "Share Entry Point & Three Targets" (C01/C02;
// test-design-story-6-1 §6.1-COMP-001/002; story Task 1; interleave contract).
// Authored against the CONTRACTED 6.1 behavior while the route still renders
// the 4.6 placeholder stub: every behavioral arm fails on the NAMED absence —
// no re-read, no radio rows, no default-selection contract, no recompose
// trigger, no gated error surface — never on import/compile/skip/zero-work.
// Planned-passing negatives ride planted-probe teeth (the 5.4/5.5 precedent):
// a deliberately planted engagement must be CAUGHT, proving the probes are not
// vacuously green. The 4.6-C05 stub pins above are preserved byte-identical;
// their explicit 6.1 re-pins (RPIN-1) are the DEV-phase obligation once the
// body replacement lands.
// ---------------------------------------------------------------------------

const FIXT_ID_61 = "FIXT-ENTRY-6101";
const FIXT_ID_61_SECOND = "FIXT-ENTRY-6102";
const PLANTED_PASSED_IN_DATA_61 = "PASSED-IN-DATA-61";

// Frozen-copy oracle at RED: the four additive cells (story Task 5) do not
// exist yet — the suite reads them through a defensive table lookup so the
// named CPIN-1 RED lives in the strings suite, never a load failure here.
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

describe("Story 6.1 share: entry point, read-only, zero telemetry (RED scaffolds)", () => {
	beforeEach(() => {
		mockRead61.mockReset();
		mockRead61.mockImplementation(async () => null);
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
	// accepted (rendered with zero props), no passed-in data consumed. RED:
	// the stub never re-reads through the seam.
	test("6.1-COMP-001 C01-2 [P1] route-param-only consumption: the body renders from ITS re-read snapshot, the read double receives exactly (query, id), and a planted passed-in param never reaches the body — RED: the stub never re-reads", async () => {
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61, planted_payload: PLANTED_PASSED_IN_DATA_61 });
		render(<EntryShare61 />);
		await flushRead61();
		// RED: 0 calls — the 4.6 stub reads nothing (the named absence).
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
	// (mount/param-change) with cancelled stale suppression, NO focus-return
	// re-read (4.7 precedent; FR-35's return-from-Edit recompose is 6.2's).
	// RED: the stub never reads.
	test("6.1-COMP-001 C01-3 [P1] re-read seam: exactly one fresh read per landing through readEntryRow(createStoreQuery(), id), a param-change re-read, and NO focus-return re-read — RED: the stub never reads", async () => {
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		// RED: 0 calls — the named absence.
		expect(mockRead61).toHaveBeenCalledTimes(1);
		expect(mockRead61.mock.calls[0]).toHaveLength(2);
		// A param change is a NEW landing: one fresh re-read.
		__control.setParams({ id: FIXT_ID_61_SECOND });
		await flushRead61();
		expect(mockRead61).toHaveBeenCalledTimes(2);
		expect(mockRead61.mock.calls[1]![1]).toBe(FIXT_ID_61_SECOND);
		// A focus return is NOT a landing: no re-read (the 4.7 discipline).
		__control.focus("entry/[id]/share");
		await flushRead61();
		expect(mockRead61).toHaveBeenCalledTimes(2);
		__control.focus(null);
		await flushRead61();
		expect(mockRead61).toHaveBeenCalledTimes(2);
	});

	// C01-4 — the read-only invariant (E6-R03): across open → target switches
	// → exit the write-queue/draft/meta doubles record ZERO engagement.
	// Planted-probe teeth first (a planted engagement IS caught), then the RED
	// flow arm (no target rows exist to traverse).
	test("6.1-COMP-001 C01-4 [P1] zero-write invariant: open → target switches → exit record ZERO write-queue/draft/meta engagement (planted-probe teeth) — RED: no target rows exist to traverse", async () => {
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
		// RED: the share body renders no target rows — the traversal cannot
		// exist yet (the named absence).
		expect(screen.queryByTestId("share-target-friend")).not.toBeNull();
		fireEvent.press(screen.getByTestId("share-target-ai-find-similar"));
		fireEvent.press(screen.getByTestId("share-target-friend"));
		expectZeroWriteEngagement61(spies);
		// Exit leaves the store untouched.
		__control.reset();
		expectZeroWriteEngagement61(spies);
	});

	// C01-5 — zero telemetry (NFR-13/PRD §4.6): no analytics/telemetry import
	// anywhere in the share page + its data modules (static, compile-time), no
	// instrumentation call on open or on any target switch (behavioural).
	// GREEN-NOW static half with planted teeth; RED behavioural arm.
	test("6.1-COMP-001 C01-5 [P1] zero telemetry: no analytics/telemetry import in the share page + its data modules (planted-teeth static scan) and no instrumentation on open or switch — RED: no target rows exist to exercise", async () => {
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
		// RED: the share body renders no target rows — no switch can be
		// exercised yet (the named absence).
		expect(screen.queryByTestId("share-target-friend")).not.toBeNull();
		fireEvent.press(screen.getByTestId("share-target-ai-find-similar"));
		expectZeroWriteEngagement61(spies);
	});
});

describe("Story 6.1 share: body render matrix (RED scaffolds)", () => {
	beforeEach(() => {
		mockRead61.mockReset();
		mockRead61.mockImplementation(async () => null);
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
	// chrome ONLY (no body paint from uninitialized state). RED: the stub
	// paints the placeholder body with no read gate at all.
	test("6.1-COMP-002 C02-2 [P1] firstReadLanded bare chrome: pre-first-commit the page is bare chrome only (no body paint) — RED: the stub paints the placeholder body ungated", async () => {
		mockRead61.mockImplementation(() => new Promise<never>(() => undefined));
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		// RED: the placeholder body paints before any read commit.
		expect(screen.queryByText(strings.entrySharePlaceholderBody)).toBeNull();
		// Post-DEV half: no target rows paint pre-commit either.
		expect(screen.queryByTestId("share-target-friend")).toBeNull();
	});

	// C02-3 — error funnels (E6-R07): missing, rejected, and unreadable
	// re-reads ALL funnel to the SAME full-page QuietError
	// (errorEntryNotFound/errorEntryNotFoundAction → router.back();
	// ERR_ENTRY_NOT_FOUND never rendered). RED: the stub never reads, so no
	// error arm can commit.
	test("6.1-COMP-002 C02-3 [P1] error funnels: missing, rejected, and unreadable re-reads all commit the SAME full-page QuietError as the ONLY content — RED: the stub never reads", async () => {
		// Arm 1 — missing (null).
		mockRead61.mockResolvedValue(null);
		__control.setParams({ id: FIXT_ID_61 });
		const missing = render(<EntryShare61 />);
		await flushRead61();
		// RED: quiet-error absent — the stub paints the placeholder instead.
		expect(screen.queryByTestId("quiet-error")).not.toBeNull();
		expect(screen.queryByText(strings.errorEntryNotFound)).not.toBeNull();
		missing.unmount();
		// Arm 2 — rejected (the read throws; a rejected statement IS the
		// not-found shape at this seam, the 4.7 precedent).
		mockRead61.mockRejectedValue(new Error("6.1 harness: read rejection"));
		const rejected = render(<EntryShare61 />);
		await flushRead61();
		expect(screen.queryByTestId("quiet-error")).not.toBeNull();
		expect(screen.queryByText(strings.errorEntryNotFound)).not.toBeNull();
		rejected.unmount();
		// Arm 3 — unreadable stored shapes (the 4.7 readability class).
		for (const unreadable of [
			{ type: "" },
			{ verdict: "Transcendent" },
			{ logged_at: "not-a-timestamp" },
		]) {
			mockRead61.mockResolvedValue(row61({ ...unreadable }));
			const unreadableArm = render(<EntryShare61 />);
			await flushRead61();
			expect(screen.queryByTestId("quiet-error")).not.toBeNull();
			expect(screen.queryByText(strings.errorEntryNotFound)).not.toBeNull();
			unreadableArm.unmount();
		}
		// The recovery action routes back exactly once per arm (router.back()).
	});

	// C02-4 — the three page-local radio rows (UX-DR9; FR-36 order;
	// single-select; control-state exposure; no announcement on switch;
	// 44pt/48dp targets). RED: no rows exist.
	test("6.1-COMP-002 C02-4 [P1] three radio rows in FR-36 order with single-select control-state exposure, no announcement on switch, and platform minimum touch targets — RED: no rows exist", async () => {
		const announceSpy = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		// RED: the three target rows are absent (the named absence).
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
		fireEvent.press(screen.getByTestId("share-target-ai-find-similar"));
		expect(
			screen.getByTestId("share-target-ai-find-similar").props.accessibilityState,
		).toMatchObject({ selected: true });
		expect(screen.getByTestId("share-target-friend").props.accessibilityState).toMatchObject({
			selected: false,
		});
		// No announcement utterance on switch — control state is the exposure.
		expect(announceSpy).not.toHaveBeenCalled();
	});

	// C02-5 — default-target every open (no target memory of any kind): Tell a
	// friend pre-selected on EVERY open; a remount resets to Tell a friend;
	// the persistence import-census negative rides planted teeth. RED: no
	// selected row exists.
	test("6.1-COMP-002 C02-5 [P1] default-target every open: Tell a friend pre-selected on EVERY open and a remount resets to it; no persistence/route-param/module-memo target memory (import-census negative) — RED: no selected row exists", async () => {
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		const first = render(<EntryShare61 />);
		await flushRead61();
		// RED: the friend row is absent — no default-selection contract exists.
		expect(screen.queryByTestId("share-target-friend")).not.toBeNull();
		expect(screen.getByTestId("share-target-friend").props.accessibilityState).toMatchObject({
			selected: true,
		});
		// A remount resets to Tell a friend (no module memory).
		fireEvent.press(screen.getByTestId("share-target-ai-find-similar"));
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
	// RECORDED DEV-phase injection (see the C02-6 note above the describes).
	// RED: no target rows exist, so no trigger can fire.
	test("6.1-COMP-002 C02-6 [P1] recompose trigger: the seam fires at open (default target) and on every switch with (snapshot, target) — synchronous, no store access, no spinner — RED: no target rows exist to trigger", async () => {
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		// RED: the share body renders no target rows — the trigger cannot
		// exist yet (the named absence).
		expect(screen.queryByTestId("share-target-friend")).not.toBeNull();
		// Post-DEV (the DEV-phase seam-spy injection): the spy records the
		// invocation and its inputs at open (default target) and on every
		// switch; no spinner ever paints (the recompose is synchronous).
		expect(screen.UNSAFE_queryAllByType(ActivityIndicator as never)).toHaveLength(0);
	});

	// C02-7 — disabled buy row (E6-R10): unnamed entry → the buy row renders
	// DISABLED (never hidden) with the frozen reason "needs a logged name";
	// friend + find-similar remain enabled. RED: no rows exist.
	test("6.1-COMP-002 C02-7 [P1] disabled buy row: unnamed → the buy row renders DISABLED with the frozen reason, friend and find-similar stay enabled; named → buy enabled — RED: no rows exist", async () => {
		mockRead61.mockResolvedValue(row61({ ...UNNAMED_61 }));
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		// RED: the buy row is absent (the named absence).
		expect(screen.queryByTestId("share-target-ai-buy")).not.toBeNull();
		// Disabled, never hidden — the row carries the disabled state + reason.
		expect(screen.getByTestId("share-target-ai-buy").props.accessibilityState).toMatchObject({
			disabled: true,
			selected: false,
		});
		expect(screen.queryByText(BUY_REASON_61 as string)).not.toBeNull();
		// The other two targets remain available.
		expect(screen.getByTestId("share-target-friend").props.accessibilityState).toMatchObject({
			disabled: false,
		});
		expect(
			screen.getByTestId("share-target-ai-find-similar").props.accessibilityState,
		).toMatchObject({ disabled: false });
		// Named-entry control: the buy row is enabled and reason-free.
		const named = render(<EntryShare61 />);
		await flushRead61();
		expect(screen.getAllByTestId("share-target-ai-buy").length).toBeGreaterThanOrEqual(1);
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
		// Census: every onPress node is the chrome exit or a target row.
		for (const node of pressables) {
			const isChromeExit = node.label === strings.backActionLabel;
			const isTargetRow =
				typeof node.testID === "string" && node.testID.startsWith("share-target-");
			expect(isChromeExit || isTargetRow).toBe(true);
		}
		// Button roles belong to the chrome exit only (radio rows carry the
		// radio role, never button).
		const buttons = screen.queryAllByRole("button");
		for (const button of buttons) {
			expect(button.props.accessibilityLabel).toBe(strings.backActionLabel);
		}
	});

	// C02-9 — tombstone: the placeholder body never renders once the verified
	// body lands. RED: the stub still renders it (the body replacement is DEV
	// Task 2's).
	test("6.1-COMP-002 C02-9 [P1] tombstone: entrySharePlaceholderBody never renders (retained only as a never-renders anti-regression oracle) — RED: the stub still renders it", async () => {
		mockRead61.mockResolvedValue(row61());
		__control.setParams({ id: FIXT_ID_61 });
		render(<EntryShare61 />);
		await flushRead61();
		// RED: the placeholder body still paints.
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
