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

// F006 (H5): the 6.2/6.3/6.4 + advisory describes split from
// share.render.test.tsx into this focused file (whole describes,
// assertions byte-preserved). ALL module-scope code of the original —
// the harness header, every jest.mock registration (incl. the mid-file
// @forgetfuldrinker/domain factory), and every inter-describe col-0 def
// (fixtures, doubles, helpers like user()/row61()) — is present here
// VERBATIM, minus only the three kept-side describes; the render lane's
// `.render.test.tsx` suffix rule names the sibling.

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
		expect(previewTexts63().filter((text) => text.includes(payload63))).toEqual([payload63]);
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
		expect(previewTexts63().filter((text) => text.includes(payload63))).toEqual([payload63]);
		expect(payload63.includes(PREVIEW_LABEL_BYTES_63)).toBe(false);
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
