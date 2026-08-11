import assert from "node:assert/strict";
import { test } from "node:test";

import { PACKAGE_NAME } from "./index.ts";

test("test-utils public entry loads in plain Node", () => {
	assert.equal(PACKAGE_NAME, "test-utils");
});
