import { expect } from "@jest/globals";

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
