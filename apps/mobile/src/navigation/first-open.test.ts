import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";

// ATDD Story 2.4 — AC2 B7 first-open marker (spec D-24-1) + B8 marker idempotence
// (test-design-story-2-4.md §D; Coverage Plan B7-marker-registry, B8-marker-idempotence).
// The marker: a NEW device-local `meta` key (proposed name `first_open_done` — KEY
// NAME is DEV-final within the device-local class; the VALUE is pinned "1", TD-9),
// written EXACTLY ONCE, when the first launch's routing decision commits
// (post-decision — event order replace < set); a crash between decision and write
// stays first-ever (the accepted semantics, asserted via the boot factory, B8).
// L1 (node --test): the static arms are fs-only (run without node_modules);
// the module arms import ./first-open.ts + ./boot.ts (TD-3 factory) —
// RED at baseline for the NAMED missing module / missing key, never a config crash.

const REPO = join(import.meta.dirname, "../../../..");

/** The 2.3 registry comment block (schema.ts header) — the founder-ruled ownership split. */
const schemaText = readFileSync(join(REPO, "apps/mobile/src/data/schema.ts"), "utf8");
assert.ok(
	schemaText.length > 0,
	"schema.ts: haystack non-empty guard (the registry block must exist to be extended)",
);
const META_SEED = readFileSync(join(REPO, "apps/mobile/src/data/meta.ts"), "utf8");
assert.ok(META_SEED.length > 0, "meta.ts: haystack non-empty guard");

// F074 (M4): the file's arms grouped under one module subject
// (suite-level failure label; interleaved harness defs ride inside the
// describe scope; assertions byte-preserved, nothing moved).
describe("first-open marker + registry + GREEN guards (B7/B8)", () => {
	test("B7-registry: the new device-local key is classified DEVICE-LOCAL in the meta registry comment (D-24-1)", () => {
		// The registry block MUST name the new key inside its DEVICE-LOCAL class, so 7.2's
		// snapshot serializer and 7.5's restore compose on the split (never back it up).
		// Baseline: the block lists only the 2.3 keys (backup folder ref, last-backup ts,
		// taxonomy versions) — the new key is ABSENT (named red). If DEV renames the key
		// within the device-local class, this arm re-anchors in the same pass (recorded).
		const KEY = "first_open_done";
		assert.ok(
			schemaText.includes(KEY),
			`schema.ts registry block: device-local key "${KEY}" (proposed name; DEV-final within the class) must be documented — absent at baseline (D-24-1 registry extension pending)`,
		);
		const blockStart = schemaText.indexOf("Meta ownership split");
		const deviceLocalLine = schemaText
			.split("\n")
			.find((l) => l.includes("Device-local") && l.includes(KEY));
		assert.ok(
			blockStart >= 0,
			"registry comment block present (haystack guard — the split comment is the 2.3 contract)",
		);
		assert.ok(
			deviceLocalLine !== undefined,
			`registry block must classify "${KEY}" on the DEVICE-LOCAL line (never travels in backup snapshots) — classification needle not found`,
		);
		// The record-owned split text stays intact (the extension is additive, not a rewrite).
		assert.ok(
			schemaText.includes("Record-owned (travels in backup snapshots)"),
			"registry block: the record-owned class text is intact (additive-only extension)",
		);
		console.log(`[B7-registry] schema.ts lines scanned: ${schemaText.split("\n").length}`);
	});

	test("B7-seedrows (GREEN guard): META_SEED_ROWS stays [] (2.3 invariant — the key is a runtime write, never a seed row)", () => {
		assert.ok(
			META_SEED.includes("META_SEED_ROWS: readonly MetaSeedRow[] = []") ||
				META_SEED.includes("META_SEED_ROWS: readonly MetaSeedRow[]="),
			"meta.ts: META_SEED_ROWS must stay [] (2.3 seeded-empty invariant — the first-open marker is written at boot, never seeded)",
		);
		console.log("[B7-seedrows] META_SEED_ROWS = [] held (guard; honestly green at baseline)");
	});

	test('B7-module: first-open.ts exports isFirstOpen + markFirstOpenDone; the marker VALUE is pinned "1" (TD-9)', async () => {
		const mod = await import("./first-open.ts");
		assert.equal(
			typeof mod.isFirstOpen,
			"function",
			"first-open.ts: exported seam `isFirstOpen(meta)` absent",
		);
		assert.equal(
			typeof mod.markFirstOpenDone,
			"function",
			"first-open.ts: exported seam `markFirstOpenDone(meta)` absent",
		);
		// A key constant export must exist (name DEV-final within the device-local class).
		const keyExports = Object.entries(mod).filter(([, v]) => typeof v === "string" && v.length > 0);
		assert.ok(keyExports.length >= 1, "first-open.ts: a key constant export (string) is expected");
		// TD-9 value pin: the marker is written with value exactly "1" (recorded double).
		const sets: [string, string][] = [];
		const meta = {
			async get(): Promise<string | null> {
				return null;
			},
			async set(key: string, value: string): Promise<void> {
				sets.push([key, value]);
			},
			// Story 7.5's ADDITIVE MetaStore.delete member — a no-op on this
			// recording double (first-open never deletes).
			async delete(): Promise<void> {},
		};
		await mod.markFirstOpenDone(meta);
		assert.equal(
			sets.length,
			1,
			"markFirstOpenDone writes EXACTLY ONE meta row (idempotence at the seam level)",
		);
		assert.equal(
			sets[0]![1],
			"1",
			`TD-9: marker value pinned exactly "1" (got ${JSON.stringify(sets[0]![1])})`,
		);
		// isFirstOpen semantics on the recorded double.
		const absent = {
			async get(): Promise<string | null> {
				return null;
			},
			async set(): Promise<void> {},
			async delete(): Promise<void> {},
		} as typeof meta;
		const present = {
			async get(): Promise<string | null> {
				return "1";
			},
			async set(): Promise<void> {},
			async delete(): Promise<void> {},
		} as typeof meta;
		assert.equal(await mod.isFirstOpen(absent), true, "marker absent ⇒ first-open is true");
		assert.equal(await mod.isFirstOpen(present), false, "marker present ⇒ first-open is false");
	});

	test("B8-idempotence: two orchestrated boots — marker written EXACTLY ONCE, on the first-ever boot, AFTER the decision (D-24-1)", async () => {
		const { createBoot } = await import("./boot.ts");
		const events: string[] = [];

		// Recording meta seam (the marker rides on it; B8 counts the sets).
		const makeMeta = (seeded: string | null) => {
			const store = new Map<string, string>(seeded === null ? [] : [["first_open_done", "1"]]);
			return {
				async get(key: string): Promise<string | null> {
					events.push(`meta.get:${key}`);
					return store.has(key) ? (store.get(key) as string) : null;
				},
				async set(key: string, value: string): Promise<void> {
					events.push(`meta.set:${key}=${value}`);
					store.set(key, value);
				},
				// Story 7.5's ADDITIVE MetaStore.delete member — a no-op recording
				// arm (boot never deletes).
				async delete(key: string): Promise<void> {
					events.push(`meta.delete:${key}`);
					store.delete(key);
				},
			};
		};
		const recorderRouter = () => {
			const replace = (destination: string) => {
				events.push(`replace:${destination}`);
			};
			return { replace, log: () => events.length };
		};
		const okOutcome = {
			ok: true,
			runtime: null as unknown, // the runtime is unused by these arms — the meta seam is the observation channel
		};

		// Boot 1: marker ABSENT (fresh install) → first-ever → replace, THEN the marker commit.
		const boot1 = createBoot({
			initStore: async () => {
				events.push("init:ok");
				return okOutcome;
			},
			meta: makeMeta(null),
			readDraftRow: async () => null,
			router: recorderRouter(),
		} as Parameters<typeof createBoot>[0]);
		const outcome1 = await boot1.start();
		const setsAfterBoot1 = events.filter((e) => e.startsWith("meta.set:"));
		assert.equal(
			setsAfterBoot1.length,
			1,
			"boot 1 (marker absent): the marker is written EXACTLY ONCE",
		);
		assert.equal(
			outcome1.kind,
			"replaced",
			"boot 1 resolves a replaced outcome (destination routed)",
		);
		const replaceIx = events.findIndex((e) => e.startsWith("replace:"));
		const setIx = events.findIndex((e) => e.startsWith("meta.set:"));
		assert.ok(
			replaceIx >= 0 && setIx > replaceIx,
			`D-24-1 commit order: marker set AFTER the routing decision (replace @${replaceIx}, set @${setIx}) — a crash between the two still re-routes first-ever, which is the accepted semantics`,
		);
		events.length = 0;

		// Boot 2: marker PRESENT (restored or second launch) → reads it, writes ZERO times.
		const boot2 = createBoot({
			initStore: async () => {
				events.push("init:ok");
				return okOutcome;
			},
			meta: makeMeta("1"),
			readDraftRow: async () => null,
			router: recorderRouter(),
		} as Parameters<typeof createBoot>[0]);
		const outcome2 = await boot2.start();
		const setsAfterBoot2 = events.filter((e) => e.startsWith("meta.set:"));
		assert.equal(
			setsAfterBoot2.length,
			0,
			"boot 2 (marker present): the marker is NEVER re-written",
		);
		assert.equal(outcome2.kind, "replaced", "boot 2 still routes (catalog at no draft)");
		console.log(
			"[B8-idempotence] marker sets across two boots: 1 (boot 1) + 0 (boot 2) — exactly-once proven",
		);
	});
});
