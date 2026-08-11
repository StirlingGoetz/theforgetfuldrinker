import assert from "node:assert/strict";
import { test } from "node:test";

import { tokensVersion } from "./index.ts";

test("design-tokens public entry loads in plain Node", () => {
	assert.equal(typeof tokensVersion, "string");
});
