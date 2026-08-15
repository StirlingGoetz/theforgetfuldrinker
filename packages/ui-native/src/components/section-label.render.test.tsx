import { typeScale } from "@forgetfuldrinker/design-tokens";
import { describe, expect, test } from "@jest/globals";
import { render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { SectionLabel } from "../index.ts";

// Mode matrix: design-artifacts/D-Design-System/components/content/section-label.md
// text-xs caps · tracking wide · weight 600 · exposed as heading · quiet (no punctuation).

describe("SectionLabel — mode matrix (DS components/content/section-label)", () => {
	test("renders caller copy with caps treatment: text-xs (12), tracking wide, weight 600", () => {
		render(<SectionLabel label="AUTOMATIC BACKUP" />);
		const el = screen.getByTestId("section-label");
		expect(el).toHaveTextContent("AUTOMATIC BACKUP");
		const flat = StyleSheet.flatten(el.props.style) as Record<string, unknown>;
		expect(flat.fontSize).toBe(typeScale["text-xs"]);
		expect(flat.fontWeight).toBe("600");
		expect(flat.letterSpacing as number).toBeGreaterThan(0);
		expect(flat.textTransform).toBe("uppercase");
	});

	test("exposed as a heading to assistive tech", () => {
		render(<SectionLabel label="EXPORT / RESTORE" />);
		expect(screen.getByRole("header")).toHaveTextContent("EXPORT / RESTORE");
	});

	test("space-md below to its controls (DS spacing rule — BH-2)", () => {
		render(<SectionLabel label="AUTOMATIC BACKUP" />);
		const flat = StyleSheet.flatten(screen.getByTestId("section-label").props.style) as Record<
			string,
			unknown
		>;
		expect(flat.marginBottom).toBe(16);
	});

	test("testID prop honored (component is multi-instance per DS birth — BH-8)", () => {
		render(<SectionLabel label="EXPORT / RESTORE" testID="section-label-export" />);
		expect(screen.getByTestId("section-label-export")).toBeTruthy();
		expect(screen.queryByTestId("section-label")).toBeNull();
	});
});
