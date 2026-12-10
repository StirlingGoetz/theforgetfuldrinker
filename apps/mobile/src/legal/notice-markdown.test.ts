import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";
import { parseNoticeMarkdown } from "./notice-markdown.ts";
import { THIRD_PARTY_NOTICES_TEXT } from "./third-party-notices.generated.ts";

const REPO = join(import.meta.dirname, "../../../..");
const NOTICE = readFileSync(join(REPO, "apps/mobile/THIRD_PARTY_NOTICES.md"), "utf8");

describe("in-app third-party notice delivery", () => {
	test("the generated app text is byte-identical to the canonical notice", () => {
		assert.equal(THIRD_PARTY_NOTICES_TEXT, NOTICE);
	});

	test("the delivered text includes the five declared-only packages and native inputs", () => {
		for (const identity of [
			"@expo/sdk-runtime-versions@1.0.0",
			"@expo/ws-tunnel@2.0.0",
			"@expo/xcpretty@4.4.4",
			"client-only@0.0.1",
			"server-only@0.0.1",
		])
			assert.ok(THIRD_PARTY_NOTICES_TEXT.includes(identity), `MISSING ${identity}`);
		for (const native of ["SQLCipher 4.7.0", "OpenSSL 3.3.2", "DoubleConversion 1.1.6"])
			assert.ok(THIRD_PARTY_NOTICES_TEXT.includes(native), `MISSING ${native}`);
	});

	test("the display projection keeps headings, bullets, tables and prose readable", () => {
		const blocks = parseNoticeMarkdown(
			[
				"# Title",
				"",
				"Intro with **bold** and [project](https://example.test).",
				"",
				"## Inventory",
				"",
				"- [pkg@1.0.0](#n001) — `MIT`; [project](https://example.test/pkg).",
				"",
				"| Declared | Count |",
				"|---|---:|",
				"| MIT | 2 |",
				"",
				"~~~~text",
				"License line one",
				"  **not emphasis**",
				"~~~~",
			].join("\n"),
		);
		assert.deepEqual(blocks, [
			{ kind: "heading", level: 1, text: "Title" },
			{ kind: "paragraph", text: "Intro with bold and project (https://example.test)." },
			{ kind: "heading", level: 2, text: "Inventory" },
			{
				kind: "bullet",
				text: "pkg@1.0.0 (#n001) — MIT; project (https://example.test/pkg).",
			},
			{ kind: "paragraph", text: "Declared · Count" },
			{ kind: "paragraph", text: "MIT · 2" },
			{ kind: "code", text: "License line one\n  **not emphasis**" },
		]);
	});

	test("the canonical notice projects to nonempty readable blocks without anchor lines", () => {
		const blocks = parseNoticeMarkdown(NOTICE);
		assert.ok(blocks.length > 1000, "NOTICE-BLOCK-CENSUS-EMPTY");
		assert.ok(
			blocks.every((block) => block.text.length > 0),
			"NOTICE-EMPTY-BLOCK",
		);
		assert.ok(
			blocks.every((block) => !block.text.startsWith('<a id="')),
			"NOTICE-ANCHOR-LEAK",
		);
		const code = blocks.find((block) => block.kind === "code");
		assert.ok(code && code.kind === "code" && code.text.includes("MIT License"));
	});
});
