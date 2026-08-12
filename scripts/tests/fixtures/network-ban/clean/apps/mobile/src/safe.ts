// Comments mentioning banned constructs are NOT violations.
// The app must never call fetch( or new XMLHttpRequest — the gate enforces that.
const doc = "new WebSocket('wss://example.invalid/') and axios stay banned in app code";
const tpl = `fetch( inside a template string is a string literal, not a call`;

export function safe(): string {
	return `${doc} ${tpl}`;
}
