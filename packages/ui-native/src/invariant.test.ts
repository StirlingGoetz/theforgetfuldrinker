import assert from "node:assert/strict";
import { test } from "node:test";

import { requireNonEmpty } from "./invariant.ts";

test("requireNonEmpty passes through a real string", () => {
	assert.equal(requireNonEmpty("Settings", "test label"), "Settings");
});

test("requireNonEmpty throws on empty, whitespace-only, and non-string inputs (EC-11)", () => {
	for (const bad of ["", "   ", "\t\n", undefined, null, 0 as unknown]) {
		assert.throws(
			() => requireNonEmpty(bad as string, "test label"),
			/non-empty string/,
			`input ${JSON.stringify(bad)} must throw`,
		);
	}
	console.log("[invariant] 6 bad inputs rejected by name");
});
