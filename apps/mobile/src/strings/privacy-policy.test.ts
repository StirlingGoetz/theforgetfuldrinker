import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { describe, test } from "node:test";
import { fileURLToPath, URL } from "node:url";
import { strings } from "./en.ts";
import {
	ABOUT,
	CONTACT,
	POLICY,
	POLICY_TEXT,
	PRIVACY_LINK,
} from "./privacy-policy.test.helpers.ts";

const root = new URL("../../../../", import.meta.url);
const read = (path: string) => readFileSync(fileURLToPath(new URL(path, root)), "utf8");
const optional = (path: string) =>
	existsSync(fileURLToPath(new URL(path, root))) ? read(path) : "";
const actual = strings as Record<string, string>;

describe("R5 bundled privacy and honest policy", () => {
	test("R5-P01 About replaces universal location claim with one exact JSON-files body", () => {
		assert.equal(actual.settingsAboutPrivacyStatement, ABOUT);
		assert.equal(actual.settingsAboutPrivacyLink, PRIVACY_LINK);
		assert.equal(actual.settingsAboutSectionLabel, "ABOUT");
		assert.equal(actual.settingsAboutFeedbackLink, "Send feedback →");
	});
	for (const [key, value] of POLICY) {
		test(`R5-P01/P07/P08/P09/P11 full independent policy cell ${key}`, () => {
			// Never expose CONTACT-1 in expected/received or mock snapshots.
			if (key === "privacyContactAddress") assert.ok(actual[key] === CONTACT, "CONTACT-1 mismatch");
			else assert.equal(actual[key], value);
		});
	}
	test("R5-P12 hosting artifact has exact ordered heading and paragraph bytes", () => {
		const body = optional("docs/privacy-policy.md");
		assert.ok(body.length > 0, "offline-equivalent hosting policy is absent");
		const rawBlocks = body.replace(/^(?:\r?\n)+|(?:\r?\n)+$/g, "").split(/\r?\n\s*\r?\n/);
		const blocks = rawBlocks.map((block) => block.replace(/^#{1,2} /, ""));
		assert.equal(blocks.length, POLICY_TEXT.length, "policy block count");
		assert.ok(
			blocks.every((block, i) => block === POLICY_TEXT[i]),
			"ordered full policy bytes or CONTACT-1 mismatch",
		);
		const expectedBlocks = POLICY.map(
			([key, value]) =>
				`${key === "privacyPolicyTitle" ? "# " : key.endsWith("Heading") ? "## " : ""}${value}`,
		);
		assert.ok(
			rawBlocks.every((block, i) => block === expectedBlocks[i]),
			"Markdown heading/paragraph structure or CONTACT-1 mismatch",
		);
		assert.ok(!/<script|https?:|effective date|published on/i.test(body));
	});
	test("R5-P08/P09 no forensic guarantee, no recipient erase, no undo/trash promise", () => {
		const body = POLICY.map(([key]) => actual[key] ?? "").join("\n");
		assert.ok(body.includes("Local deletion is not a guarantee of forensic erasure."));
		assert.ok(body.includes("The journal cannot control or delete those copies."));
		assert.ok(
			!/delete (?:a|one|individual) (?:pour|entry)|trash|undo|guaranteed erasure|device.only/i.test(
				body,
			),
		);
		// Owner-authorized disclosure amendment (2026-11-25, founder authorization):
		// PR751 per-pour deletion is present in this candidate, so the policy discloses
		// the shipped in-app Delete path. The no-guarantee/recipient-erase/no-undo-or-trash
		// negatives above stay load-bearing; every other policy sentence is byte-verbatim.
		assert.ok(
			body.includes("Delete on an entry's detail screen removes that pour from your local record."),
		);
		assert.equal(
			existsSync(
				fileURLToPath(new URL("src/data/entry-delete.ts", new URL("../../", import.meta.url))),
			),
			true,
			"per-pour deletion ships in this candidate; the 2026-11-25 owner-authorized disclosure amendment records it in the policy and docs/privacy-claims.md",
		);
	});
	test("R5-P10 SEC05 deferral uses numeric installed constants and identifies misleading string assertion", () => {
		const d = optional("docs/security-remediation/sec-05-ios-deferral.md");
		assert.ok(d.length > 0, "SEC05 later-iOS deferral documentation absent");
		for (const token of [
			"KeychainAccessibilityConstant",
			"WHEN_UNLOCKED_THIS_DEVICE_ONLY",
			"SecureStoreOptions",
			"numeric",
			"MEDIUM",
			"iOS",
			"secure-store-options.render.test.tsx",
		])
			assert.ok(d.includes(token), `SEC05 missing ${token}`);
		assert.match(d, /(?:not an Android blocker|does not block Android)/i);
		assert.match(d, /string/i);
		assert.match(d, /native/i);
	});
	test("R5-P10 installed SDK really declares numeric accessibility, unlike frozen legacy string assertion", () => {
		const require = createRequire(import.meta.url);
		const declaration = readFileSync(
			fileURLToPath(
				new URL(
					"build/SecureStore.d.ts",
					`file://${require.resolve("expo-secure-store/package.json")}`,
				),
			),
			"utf8",
		);
		assert.match(declaration, /type KeychainAccessibilityConstant = number;/);
		assert.match(
			declaration,
			/const WHEN_UNLOCKED_THIS_DEVICE_ONLY: KeychainAccessibilityConstant;/,
		);
		assert.match(declaration, /keychainAccessible\?: KeychainAccessibilityConstant;/);
		const legacy = read("apps/mobile/src/data/secure-store-options.render.test.tsx");
		assert.ok(legacy.includes('expect(typeof options?.keychainAccessible).toBe("string")'));
		assert.ok(legacy.includes('endsWith("THIS_DEVICE_ONLY")'));
	});
	test("R5-P14 INF02 changes sharpening wording only", () => {
		assert.equal(actual.palateSharpeningLine, "Patterns reflect the pours already in your record.");
	});
});
