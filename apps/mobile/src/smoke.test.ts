import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const appJson = JSON.parse(readFileSync(join(import.meta.dirname, "../app.json"), "utf8"));

test("expo scaffold declares the app identity (placeholder smoke)", () => {
	assert.equal(appJson.expo.slug, "forgetfuldrinker");
	assert.equal(appJson.expo.userInterfaceStyle, "dark");
});
