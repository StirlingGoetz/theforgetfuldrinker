// UNIT-LEVEL (mocked expo-router + store bridges) — never cited as native navigation/routing proof.
//
// ATDD Story 2.4 — AC1 S2 drill-in chrome (log/new) — Coverage Plan S2-drillin-chrome:
// render the REAL log/new route DIRECTLY (no group wrapper) ⇒
//   - DrillInHeader present with EXACTLY ONE leading exit (back — 2.1: the exit is
//     the `drill-in-header-exit` testID; back-only: no secondary exit, no trailing
//     action — the 2.1 component matrix pins this shape);
//   - BottomBar ABSENT and GlobalHeader ABSENT (chrome visibility by construction —
//     drill-ins live OUTSIDE the (tabs) group);
//   - the placeholder flow body line (strings.logPlaceholderBody, key-anchored —
//     E3 replaces the body, the chrome contract stays).
// RED at baseline 8f218cb: app/log/new.tsx absent — ERR_MODULE_NOT_FOUND names
// the route module.

import { render, screen } from "@testing-library/react-native";
import { describe, expect, test } from "@jest/globals";

import { strings } from "../../src/strings/en.ts";
// Baseline 8f218cb: the route module below is the ATDD red — jest names the missing module
// at suite load (file-level red, 2.3 precedent).
import LogNew from "./new.tsx";

describe("S2-drillin chrome: log/new (unit-level)", () => {
	test("back-only DrillInHeader with EXACTLY ONE leading exit; NO BottomBar/GlobalHeader; the string-keyed placeholder body", () => {
		
		render(<LogNew />);
		// DrillInHeader present with exactly one exit
		expect(screen.queryByTestId("drill-in-header")).toBeTruthy();
		expect(screen.getAllByTestId("drill-in-header-exit")).toHaveLength(1);
		// chrome contract: the bottom bar and the global header are ABSENT on drill-ins
		expect(screen.queryByTestId("global-bottom-bar")).toBeNull();
		expect(screen.queryByTestId("global-header")).toBeNull();
		// placeholder body (E3 replaces the body; the key + chrome stay)
		expect(screen.queryByText(strings.logPlaceholderBody)).toBeTruthy();
	});
});
