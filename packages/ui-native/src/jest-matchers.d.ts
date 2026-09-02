declare module "@jest/expect" {
	interface Matchers<R extends void | Promise<void>> {
		toHaveAccessibilityState(expected: Record<string, unknown>): R;
	}
}
