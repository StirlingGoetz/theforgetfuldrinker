// UNIT-LEVEL (mocked expo-router + store bridges) — never cited as native navigation/routing proof.
//
// ATDD Story 2.4 — AC1 S2 home route (test-design-story-2-4.md Coverage Plan
// S2-home-chrome route half; design §Not in Scope: home-route arms assert chrome +
// the placeholder line ONLY — content/states belong to E4). Renders the REAL
// (tabs)/catalog route module directly:
//   - it renders (a component, non-empty tree — non-vacuous);
//   - its placeholder body line is the key-anchored strings value (NON-EMPTY,
//     value-final under the voice rules — the arm asserts the keyed value, and
//     the existing voice/content node suites auto-cover the new key);
//   - it renders NO chrome of its own (BottomBar/GlobalHeader live in the GROUP
//     layout — S1-chrome-place pins the import boundary statically; here the
//     rendered tree carries no chrome testIDs).
// RED at baseline 8f218cb: app/(tabs)/catalog.tsx absent — ERR_MODULE_NOT_FOUND
// names the route module (the honest red; the arm bodies are the post-DEV contract).

import { render, screen } from "@testing-library/react-native";
import { describe, expect, test } from "@jest/globals";

import { strings } from "../../src/strings/en.ts";
// Baseline 8f218cb: the route module below is the ATDD red — jest names the missing module
// at suite load (file-level red, 2.3 precedent).
import { default as Catalog } from "./catalog.tsx";

describe("S2-home route (tabs)/catalog (unit-level)", () => {
	test("renders a non-empty tree with the string-keyed placeholder body line (key-anchored, non-empty)", () => {
		
		const { toJSON } = render(<Catalog />);
		const tree = toJSON();
		expect(tree).not.toBeNull();
		const texts = collectTexts(tree);
		expect(texts.length).toBeGreaterThan(0);
		expect(texts).toContain(
			strings.catalogPlaceholderBody,
			`the catalog placeholder line (strings.catalogPlaceholderBody = ${JSON.stringify(strings.catalogPlaceholderBody)}) is not rendered — the 2.4 flow single-sources its value (M4 extractor) and the voice/content suites cover it`,
		);
	});

	test("renders NO chrome of its own (the group layout owns BottomBar + GlobalHeader)", () => {
		
		render(<Catalog />);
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
