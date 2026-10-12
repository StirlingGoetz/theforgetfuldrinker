// Story 6.4 (test-design-story-6-4 §L1b 6.4-UNIT-001 + 6.4-NODE-002; DEV
// Tasks 4–6; E6-R07): the share SEND's failure-stage and outcome decisions as
// a pure plain-Node seam, plus the error-vocabulary absence regression pins.
// No store/RN/IO claims: the module under test is copy-free/store-free by
// construction and the vocabulary arms ride the public @forgetfuldrinker/domain
// entry + a production-source census (the W01/CPIN house precedent).
//
// V01 note (recorded correction, explicit reason — never silent): the brief's
// V01-1 wording says "exactly the seven locked codes", but the repository's
// RECORDED vocabulary state at this HEAD is the flagged D-25-3 shape-A set of
// EIGHT codes (packages/domain/src/errors.ts header + errors.test.ts AC1; the
// eighth member ERR_TAXONOMY_LOAD_FAILED is the founder-flagged extension in
// motion). The byte-green vocabulary is what 6.4 must pin: this suite asserts
// the locked set EXACTLY (all eight recorded spellings, no ninth member) and
// the AD-9 absence — the story adds no code and removes none.

import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";

import * as domain from "@forgetfuldrinker/domain";

import {
	RESOLVE_SHARE_ERROR_ARM_STAGE_VALUES,
	resolveShareErrorArm,
	resolveShareSendOutcome,
	SHARE_FAILURE_STAGES,
	SHARE_SEND_REJECTION_OUTCOME,
} from "./share-send-decisions.ts";

describe("share-send: failure-stage + outcome decisions (6.4-UNIT-001)", () => {
	test("U01-1 the stage-partition decision: read-stage classes map to the entry-not-found arm, compose-stage classes map to the compose-failed arm — never crossed", () => {
		assert.equal(resolveShareErrorArm("read"), "entry-not-found");
		assert.equal(resolveShareErrorArm("compose"), "compose-failed");
		// The arms are DISTINCT (NFR-9 one code per surface): no stage maps to
		// both arms and the two arm values never collide.
		const arms = SHARE_FAILURE_STAGES.map((stage) => resolveShareErrorArm(stage));
		assert.equal(new Set(arms).size, SHARE_FAILURE_STAGES.length, "arms never collide");
		assert.ok(arms.includes("entry-not-found"), "the read-stage arm stays pinned");
		assert.ok(arms.includes("compose-failed"), "the compose-stage arm stays pinned");
	});

	test("U01-2 the outcome decision: sharedAction -> navigate-back; dismissedAction -> stay-calm; a rejected promise -> the SAME stay-calm arm (no error, no toast in every arm)", () => {
		assert.equal(resolveShareSendOutcome("sharedAction"), "navigate-back");
		assert.equal(resolveShareSendOutcome("dismissedAction"), "stay-calm");
		// The rejection arm is the stay-calm constant — a send-path rejection
		// can never become the compose-failure error (AD-9: no ERR code exists
		// for the send path).
		assert.equal(SHARE_SEND_REJECTION_OUTCOME, "stay-calm");
		// The outcomes are DISTINCT: a completed send never routes the calm arm.
		assert.notEqual(resolveShareSendOutcome("sharedAction"), SHARE_SEND_REJECTION_OUTCOME);
	});

	test("U01-3 decision purity: consumes only its declared inputs (no store/RN/IO), deterministic, malformed inputs fail closed", () => {
		// Deterministic: the same input always yields the same decision.
		for (const stage of SHARE_FAILURE_STAGES) {
			assert.equal(resolveShareErrorArm(stage), resolveShareErrorArm(stage));
		}
		assert.equal(resolveShareSendOutcome("sharedAction"), resolveShareSendOutcome("sharedAction"));
		// Malformed inputs fail closed (TypeError, house norm) — never a guessed
		// arm or outcome, never undefined.
		for (const bad of [undefined, null, "READ", "Compose", "", 42, {}]) {
			assert.throws(() => resolveShareErrorArm(bad), TypeError);
			assert.throws(() => resolveShareSendOutcome(bad), TypeError);
		}
		// The declared input domain is exactly the two stage literals.
		assert.deepEqual([...SHARE_FAILURE_STAGES], ["read", "compose"]);
		assert.deepEqual(RESOLVE_SHARE_ERROR_ARM_STAGE_VALUES, SHARE_FAILURE_STAGES);
	});
});

describe("share-send: error-vocabulary absence (6.4-NODE-002 V01)", () => {
	/** The locked vocabulary EXACTLY as recorded at this HEAD (errors.ts header). */
	const LOCKED_CODES = [
		"ERR_ENTRY_WRITE_FAILED",
		"ERR_ENTRY_NOT_FOUND",
		"ERR_PALATE_DERIVE_FAILED",
		"ERR_SHARE_COMPOSE_FAILED",
		"ERR_BACKUP_FAILED",
		"ERR_RESTORE_INVALID",
		"ERR_STORE_READ_FAILED",
		"ERR_TAXONOMY_LOAD_FAILED",
	] as const;

	/** Production source roots swept for the forbidden token (never test files). */
	const PRODUCTION_ROOTS = [
		join(import.meta.dirname, "../../app"),
		join(import.meta.dirname, "../../src"),
		join(import.meta.dirname, "../../../../packages/domain/src"),
	] as const;

	function collectProductionFiles(): string[] {
		const files: string[] = [];
		for (const root of PRODUCTION_ROOTS) {
			for (const entry of readdirSync(root, { recursive: true })) {
				const path = String(entry);
				if (!/\.(ts|tsx)$/.test(path)) continue;
				if (/\.test\.(ts|tsx)$/.test(path)) continue;
				files.push(join(root, path));
			}
		}
		return files;
	}

	/**
	 * Comments are STRIPPED before the token sweep: the locked vocabulary's own
	 * files legitimately DOCUMENT the absence in comments (the errors.ts AD-9
	 * header stands by contract), so the honest scan target is production CODE,
	 * never prose. Line-comment stripping keeps `://` sequences intact.
	 */
	function stripComments(source: string): string {
		return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/[^\n]*/g, "$1");
	}

	test("V01-1 the locked error vocabulary is UNCHANGED by 6.4: exactly the recorded codes, ERR_SHARE_COMPOSE_FAILED present, no ninth member", () => {
		const codes = Object.values(domain as Record<string, unknown>).filter(
			(value): value is string => typeof value === "string" && /^ERR_[A-Z_]+$/.test(value),
		);
		assert.deepEqual([...codes].sort(), [...LOCKED_CODES].sort());
		assert.equal(codes.length, LOCKED_CODES.length, "counter guard: no ninth member added");
		assert.ok(codes.includes("ERR_SHARE_COMPOSE_FAILED"), "the compose-failure code stays");
	});

	test("V01-2 the token ERR_SHARE_SEND_FAILED is absent from every production source and every vocabulary export (AD-9)", () => {
		// The vocabulary export surface: no export key and no serialized export
		// value carries the forbidden token.
		const exports = Object.entries(domain as Record<string, unknown>);
		assert.ok(exports.length > 0, "the vocabulary export sweep must inspect exports");
		assert.ok(
			exports.some(([key]) => key === "ERR_SHARE_COMPOSE_FAILED"),
			"the expected compose-failure export anchors this sweep",
		);
		for (const [key, value] of exports) {
			assert.notEqual(key, "ERR_SHARE_SEND_FAILED");
			assert.ok(
				!String(value).includes("ERR_SHARE_SEND_FAILED"),
				`export "${key}" must never embed the forbidden token`,
			);
		}
		// Every production source under the swept roots (tests excluded), with
		// comments stripped — the scan target is production CODE.
		const files = collectProductionFiles();
		assert.ok(files.length > 0, "non-vacuity: the production sweep found sources");
		let swept = 0;
		for (const file of files) {
			const source = stripComments(readFileSync(file, "utf8"));
			assert.ok(
				!source.includes("ERR_SHARE_SEND_FAILED"),
				`the forbidden token must never appear in production code: ${file}`,
			);
			swept += 1;
		}
		console.log(`[share-send] V01: ${swept} production sources swept, token absent`);
	});
});
