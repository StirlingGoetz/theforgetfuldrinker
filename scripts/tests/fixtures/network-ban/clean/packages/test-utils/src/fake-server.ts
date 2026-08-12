// Hardening non-violation (step 6): packages/test-utils is dev/test tooling,
// excluded from the app-code ban scope. Must NEVER be flagged.
export async function fakeServer(): Promise<Response> {
	return fetch("https://example.invalid/");
}
