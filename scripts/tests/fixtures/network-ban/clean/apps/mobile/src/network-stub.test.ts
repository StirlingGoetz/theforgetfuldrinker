// Hardening non-violation (step 6): test files are out of the app-code ban
// scope (they may declare mock network stubs for unit tests). This file must
// NEVER be flagged by check-network-ban.sh.
const stub = { fetch };
export function mockResponse(): void {
	void stub;
	void fetch("https://example.invalid/");
}
