// UNIT-LEVEL (mocked expo-router + store bridges) — never cited as native navigation/routing proof.
//
// ATDD Story 2.4 — AC1 S2 drill-in chrome (settings) — Coverage Plan S2-drillin-chrome:
// the ⚙ door's landing page. Renders the REAL settings route DIRECTLY (no group
// wrapper) ⇒ back-only DrillInHeader with EXACTLY ONE leading exit; NO
// BottomBar/GlobalHeader; the string-keyed placeholder body (2.2/2.3 Quiet Error
// + voice-rule infrastructure; E7 replaces the body, the doorway + chrome stay).
// The SOLE-DOOR contract (⚙ = the only navigation-chrome settings entry) is
// pinned statically by the S3-settings-door L1 arm (exactly one /settings push
// site); this arm proves the landing page its shape.
// RED at baseline 8f218cb: app/settings.tsx absent — ERR_MODULE_NOT_FOUND names
// the route module.

import { render, screen } from "@testing-library/react-native";
import { describe, expect, test } from "@jest/globals";

import { strings } from "../src/strings/en.ts";
// Baseline 8f218cb: the route module below is the ATDD red — jest names the missing module
// at suite load (file-level red, 2.3 precedent).
import Settings from "./settings.tsx";

describe("S2-drillin chrome: settings (unit-level)", () => {
	test("back-only DrillInHeader with EXACTLY ONE leading exit; NO BottomBar/GlobalHeader; the string-keyed placeholder body", () => {
		
		render(<Settings />);
		expect(screen.queryByTestId("drill-in-header")).toBeTruthy();
		expect(screen.getAllByTestId("drill-in-header-exit")).toHaveLength(1);
		expect(screen.queryByTestId("global-bottom-bar")).toBeNull();
		expect(screen.queryByTestId("global-header")).toBeNull();
		expect(screen.queryByText(strings.settingsPlaceholderBody)).toBeTruthy();
	});
});
