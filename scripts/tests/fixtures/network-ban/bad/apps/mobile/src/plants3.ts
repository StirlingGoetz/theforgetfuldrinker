// Template-interpolation plant (BH-2): the banned call hides inside a ${}
// body — masked away by a naive tokenizer-based ban.
export function build(): string {
	const url = `${fetch("https://example.invalid/interp")}`;
	return url;
}

// Unprefixed core-module plant (EC-5): https instead of node:https.
import { get } from "https";

export { get };
