// Contract invariant for DS chrome components (EC-11): required copy/a11y strings
// are never empty or whitespace — an empty accessible name is a silent a11y black
// hole. Throws at construction so the defect is loud at dev/test time, never UI.

export function requireNonEmpty(value: string, what: string): string {
	if (typeof value !== "string" || value.trim().length === 0) {
		throw new Error(
			`${what} must be a non-empty string (DS chrome contract; empty labels/sr-labels forbidden)`,
		);
	}
	return value;
}
