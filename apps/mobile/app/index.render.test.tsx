// UNIT-LEVEL (mocked expo-router + store bridges) — never cited as native navigation/routing proof.
//
// ATDD Story 2.4 — AC2 B3 boot surface (spec D-24-2: `app/index.tsx` becomes the
// BOOT SURFACE — app background only, no content, no spinner; the parent layout
// router.replace()s away — Coverage Plan B3 "RETIRED placeholder NO MORE").
// The baseline index.tsx is the 1.2 placeholder screen rendering the seeded
// appTitle copy — the baseline-INVERTED red: the arm asserts the placeholder is
// ABSENT from the rendered tree; at baseline it is PRESENT (named), and post
// step-5 the bare background is all that renders.
// The expo-router auto-mock loads automatically for this file's import graph only
// (it does not — the baseline index imports no router module at all; the mock is
// inert here, which is exactly the R-009 non-bleed shape).
// RED at baseline: T1 + T3 name the rendered placeholder text; T2/T4 are honest
// green halves (no spinner today; a styled bare root exists) — classified.

import { render, screen } from "@testing-library/react-native";
import { describe, expect, test } from "@jest/globals";

import { strings } from "../src/strings/en.ts";
import Index from "./index.tsx";

describe("B3-index: the boot surface is bare (placeholder RETIRED, FR-1 absolute)", () => {
	test("T1 (baseline-inverted): the seeded appTitle placeholder is ABSENT from the rendered tree", () => {
		
		render(<Index />);
		const flat = JSON.stringify(screen.toJSON());
		expect(flat).not.toContain(
			strings.appTitle,
			`the 1.2 placeholder screen is NOT YET retired — "${strings.appTitle}" is still rendered by app/index.tsx (step 5 replaces the screen with the bare boot surface; spec D-24-2: the parent layout router.replace()s away)`,
		);
		expect(screen.queryByText(strings.appTitle)).toBeNull();
	});

	test("T2 (GREEN GUARD): NO ActivityIndicator anywhere in the boot surface render (FR-1 absolute)", () => {
		
		render(<Index />);
		expect(JSON.stringify(screen.toJSON())).not.toContain(
			"ActivityIndicator",
			"a spinner in the boot surface is an FR-1 absolute violation (the in-flight window is ms-scale — this is the R-004 creep)",
		);
	});

	test("T3 (baseline-inverted): the boot surface has NO content — the rendered tree carries no non-empty text", () => {
		
		render(<Index />);
		const texts = collectTexts(screen.toJSON());
		expect(texts).toEqual(
			[],
			`the boot surface is not bare — rendered text: ${JSON.stringify(texts)} (D-24-2: background only, no content, no title; the parent layout routes away)`,
		);
	});

	test("T4 (GREEN GUARD): a styled bare root renders (the app background view exists — non-vacuous tree)", () => {
		// The styling MECHANISM is DEV-final (design §G pins the OUTCOME — a bare
		// app-background surface — not how it is painted): accept a style prop OR
		// a token className (the baseline 1.2 scaffold paints via uniwind
		// className). Pinning one mechanism false-reds a legitimate implementation.
		const { toJSON } = render(<Index />);
		const tree = toJSON();
		expect(tree).not.toBeNull();
		const root = tree as { type?: unknown; props?: { style?: unknown; className?: string } };
		expect(root.type).toBeTruthy();
		expect(root.props?.style ?? root.props?.className).toBeTruthy();
	});
});

function collectTexts(node: unknown): string[] {
	if (node === null || node === undefined) return [];
	if (typeof node === "string") return [node];
	if (Array.isArray(node)) return node.flatMap(collectTexts);
	const el = node as { children?: unknown; props?: { children?: unknown } };
	return collectTexts(el.props?.children ?? el.children);
}
