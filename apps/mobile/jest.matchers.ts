import { expect } from "@jest/globals";
// Eagerly load RNTL in the setupFilesAfterEnv phase so its auto-cleanup
// registers its afterEach while the test framework is active (jest 30 rejects a
// hook registered inside a test, which the lazy load in test-utils' render
// helper would otherwise trigger).
import "@testing-library/react-native";

expect.extend({
	toHaveAccessibilityState(
		received: { props?: { accessibilityState?: Record<string, unknown> } },
		expected: Record<string, unknown>,
	) {
		const actual = received.props?.accessibilityState ?? {};
		const pass = Object.entries(expected).every(([key, value]) => this.equals(actual[key], value));
		return {
			pass,
			message: () =>
				`expected accessibilityState ${this.utils.printReceived(actual)} ${
					pass ? "not " : ""
				}to contain ${this.utils.printExpected(expected)}`,
		};
	},
});
