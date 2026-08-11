import assert from "node:assert/strict";
import { test } from "node:test";

import { uiKitVersion } from "./index.ts";

test("ui-native resolves design-tokens via the public entry point in plain Node", () => {
	assert.match(uiKitVersion(), /ui-native@0\.0\.0-placeholder \(tokens 0\.0\.0-placeholder\)/);
});
