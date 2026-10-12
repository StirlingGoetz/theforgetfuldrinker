// Fixture defaults only. Malformed overrides reach the decision seam unchanged.
export function milestoneInput<T extends object>(overrides: T) {
	return {
		readOk: true,
		palateState: "full",
		dismissedValue: null as string | null,
		suppressedValue: null as string | null,
		...overrides,
	};
}
