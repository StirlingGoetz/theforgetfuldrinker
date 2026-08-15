import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { colors } from "@forgetfuldrinker/design-tokens";

// AD-8 single-source guard: global.css @theme mirrors packages/design-tokens —
// the TS package is the source of truth; this test fails the moment either side
// drifts (exact token name → kebab-case CSS var + exact hex).

const kebab = (s: string) => s.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();

const cssPath = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "global.css");
const css = readFileSync(cssPath, "utf8");

test("global.css @theme carries all 12 UX-DR1 color tokens verbatim (design-tokens sync)", () => {
	let checked = 0;
	for (const [name, hex] of Object.entries(colors)) {
		const needle = `--color-${kebab(name)}: ${hex};`;
		assert.ok(css.includes(needle), `global.css missing ${needle} (design-tokens ${name})`);
		checked += 1;
	}
	assert.equal(checked, 12, "expected exactly 12 sync assertions evaluated");
	console.log(`[global-css-tokens] tokens in sync: ${checked}/12`);
});
