// UNIT-LEVEL (mocked expo-router + store bridges) — never cited as native navigation/routing proof.
//
// ATDD Story 2.4 — AC1 S2 home route (palate) — the palate half of the
// Coverage Plan S2-home-chrome route arms (design §Not in Scope: content/states
// belong to E5; the arm asserts the placeholder line + chrome absence only).
// Same contract shape as the catalog route arm; RED at baseline 8f218cb:
// app/(tabs)/palate.tsx absent — ERR_MODULE_NOT_FOUND names the route module.

import { describe, expect, test } from "@jest/globals";
import { render, screen } from "@testing-library/react-native";

import { strings } from "../../src/strings/en.ts";
// Baseline 8f218cb: the route module below is the ATDD red — jest names the missing module
// at suite load (file-level red, 2.3 precedent).
import { default as Palate } from "./palate.tsx";

describe("S2-home route (tabs)/palate (unit-level)", () => {
	test("renders a non-empty tree with the string-keyed placeholder body line (key-anchored, non-empty)", () => {
		const { toJSON } = render(<Palate />);
		const tree = toJSON();
		expect(tree).not.toBeNull();
		const texts = collectTexts(tree);
		expect(texts.length).toBeGreaterThan(0);
		// (message kept as a comment: @jest/expect@29.7 types both expect() and
		// matchers 1-arg — custom failure messages are untypeable in this lane)
		expect(texts).toContain(strings.palatePlaceholderBody);
	});

	test("renders NO chrome of its own (the group layout owns BottomBar + GlobalHeader)", () => {
		render(<Palate />);
		expect(screen.queryByTestId("global-bottom-bar")).toBeNull();
		expect(screen.queryByTestId("global-header")).toBeNull();
	});
});

function collectTexts(node: unknown): string[] {
	if (node === null || node === undefined) return [];
	if (typeof node === "string") return [node];
	if (Array.isArray(node)) return node.flatMap(collectTexts);
	const el = node as { children?: unknown; props?: { children?: unknown } };
	return collectTexts(el.props?.children ?? el.children);
}
