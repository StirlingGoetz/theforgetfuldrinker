import assert from "node:assert/strict";
import { test } from "node:test";

import { colors } from "./index.ts";

// AC3 groundwork — WCAG AA contrast on the dark baseline (NFR-12).
// Ratios are recomputed independently from the token hex values (pure function,
// no renderer involved). Interactive pairs must meet 4.5:1; the disabled pair
// is asserted < 4.5:1 BY DESIGN — documenting its AA-exempt, non-interactive
// status (token table: "non-interactive signal only"; fallback #7D6F61 if too
// faint on OLED — monitor entry, OQ-2).

function channel(c: number): number {
	const s = c / 255;
	return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(hex: string): number {
	const m = /^#([0-9a-f]{6})$/i.exec(hex);
	assert.ok(m, `token hex must be #RRGGBB, got ${hex}`);
	const n = Number.parseInt(m[1] as string, 16);
	return (
		0.2126 * channel((n >> 16) & 0xff) +
		0.7152 * channel((n >> 8) & 0xff) +
		0.0722 * channel(n & 0xff)
	);
}

export function contrastRatio(a: string, b: string): number {
	const la = relativeLuminance(a);
	const lb = relativeLuminance(b);
	const [l1, l2] = la >= lb ? [la, lb] : [lb, la];
	return (l1 + 0.05) / (l2 + 0.05);
}

const interactivePairs: Array<[keyof typeof colors, keyof typeof colors, string]> = [
	["textPrimary", "bgBase", "primary text on page background"],
	["textMuted", "bgBase", "muted text on page background"],
	["accent", "bgBase", "amber affordances on page background"],
	["onAccent", "accent", "text/glyphs on amber"],
	["error", "bgBase", "quiet red on page background"],
];

test("all interactive pairs meet WCAG AA 4.5:1 on the dark baseline", () => {
	let checked = 0;
	for (const [fg, bg, label] of interactivePairs) {
		const ratio = contrastRatio(colors[fg], colors[bg]);
		assert.ok(ratio >= 4.5, `${label}: ${fg}/${bg} ratio ${ratio.toFixed(2)}:1 must be >= 4.5:1`);
		console.log(`[contrast] ${fg}/${bg} = ${ratio.toFixed(2)}:1 (>= 4.5 ✓)`);
		checked += 1;
	}
	assert.equal(checked, 5, "expected exactly 5 interactive pairs evaluated");
});

test("text-disabled/base is documented AA-exempt (< 4.5:1, non-interactive signal only)", () => {
	const ratio = contrastRatio(colors.textDisabled, colors.bgBase);
	assert.ok(ratio < 4.5, `text-disabled/base expected exempt (< 4.5:1), got ${ratio.toFixed(2)}:1`);
	console.log(`[contrast] textDisabled/bgBase = ${ratio.toFixed(2)}:1 (AA-exempt, documented)`);
});
