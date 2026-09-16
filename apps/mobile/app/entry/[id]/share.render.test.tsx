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

import { describe, expect, jest, test } from "@jest/globals";
import { render, screen } from "@testing-library/react-native";
import type { ComponentType } from "react";
import { Text } from "react-native";

import { __control } from "../../../src/__mocks__/expo-router.ts";
import { strings } from "../../../src/strings/en.ts";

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
