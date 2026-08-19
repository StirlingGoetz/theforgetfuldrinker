import assert from "node:assert/strict";
import { test } from "node:test";

// ATDD Story 2.4 — AC2 B2 boot orchestration (spec D-24-2; test-design-story-2-4.md
// §G TD-3 factory; Coverage Plan B2-boot-ok / B2-boot-fail). Risk R-004 (spinner
// creep into the in-flight window) is policed by B4/B5 statically + the L2 B3
// mount journey; this suite proves the ORCHESTRATION STATE MACHINE with a
// late-resolvable initStore double (deterministic — no real-timer race, R-004
// honest-limitation note in the design).
// THE pinned factory (TD-3, refined — design assumption 3: the module boundary is
// the recommended shape; the CONTRACTS are the pins):
//   createBoot({ initStore, meta, readDraftRow, router }) →
//     { start(): Promise<BootOutcome>; retry(): Promise<BootOutcome> }
//   BootOutcome = { kind: "replaced"; destination: string; branch: "firstEver"|"draftResume"|"catalog" }
//              | { kind: "failed";   code: string }
//   — the return type is refined from TD-3's Promise<void> so the THIN MOUNT
//     (app/_layout.tsx) can render the in-flight / failure / recovered states from
//     the same pure module the L1 suite exercises (recorded refinement, not a
//     contract change: destinations, branches, the failure journey and the
//     in-flight bareness stay exactly as §G pins them).
//   initStore = the 2.3 seam outcome shape ({ ok:true, runtime } | { ok:false, code });
//   meta = the 2.3 MetaStore seam (marker read/commit rides on it via first-open);
//   router = a minimal RouterLike ({ replace(destination): void } — recording-double friendly).
// RED at baseline: src/navigation/ absent — ERR_MODULE_NOT_FOUND names ./boot.ts.

const ERR = "ERR_STORE_READ_FAILED"; // the 2.2-locked domain code, exact-match (AD-11)

interface Deps {
	initStore: () => Promise<{ ok: true; runtime: unknown } | { ok: false; code: string }>;
	meta: {
		get: (key: string) => Promise<string | null>;
		set: (key: string, value: string) => Promise<void>;
	};
	readDraftRow: () => Promise<unknown>;
	router: { replace: (destination: string) => void };
}

const load = () => import("./boot.ts");

function makeDeps(o: { marker: string | null; draft: "none" | "non-empty"; failInit?: boolean }) {
	const events: string[] = [];
	const meta = {
		async get(key: string): Promise<string | null> {
			events.push(`meta.get:${key}`);
			return key === "first_open_done" ? o.marker : null;
		},
		async set(key: string, value: string): Promise<void> {
			events.push(`meta.set:${key}=${value}`);
		},
	};
	return {
		events,
		deps: {
			initStore: async () => {
				if (o.failInit) {
					events.push("init:fail");
					return { ok: false, code: ERR } as const;
				}
				events.push("init:ok");
				return { ok: true, runtime: meta } as const;
			},
			meta,
			readDraftRow: async () => {
				events.push(`draft.read:${o.draft}`);
				return o.draft === "non-empty"
					? { id: 1, draftEntry: { pour: "fixture" }, updatedAt: "2026-08-19T00:00:00Z" }
					: null;
			},
			router: {
				replace(destination: string) {
					events.push(`replace:${destination}`);
				},
			},
		} as Deps,
	};
}

test("B2-boot-ok first-ever: init {ok} + no marker ⇒ replace('/log/new'), marker committed once AFTER the decision", async () => {
	const { createBoot } = await load();
	const { events, deps } = makeDeps({ marker: null, draft: "none" });
	const boot = createBoot(deps);
	const outcome = await boot.start();
	assert.equal(
		outcome.kind,
		"replaced",
		"init {ok} resolves a replaced outcome (the layout routes away)",
	);
	const o = outcome as { kind: "replaced"; destination: string; branch: string };
	assert.equal(o.destination, "/log/new", "first-ever launches to the log flow");
	assert.equal(o.branch, "firstEver", "branch discriminator (TD-2)");
	assert.ok(
		events.includes("replace:/log/new"),
		"the router replace seam is invoked with /log/new",
	);
	const sets = events.filter((e) => e.startsWith("meta.set:"));
	assert.equal(sets.length, 1, "the first-open marker commits EXACTLY ONCE");
	assert.equal(
		sets[0],
		"meta.set:first_open_done=1",
		'TD-9: the marker row is (first_open_done, "1")',
	);
	const rIx = events.indexOf("replace:/log/new");
	const sIx = events.indexOf("meta.set:first_open_done=1");
	assert.ok(
		rIx >= 0 && sIx > rIx,
		`commit order (D-24-1): replace @${rIx} before marker set @${sIx}`,
	);
});

test("B2-boot-ok resume: init {ok} + marker + non-empty draft ⇒ replace('/log/new') via draftResume, marker NOT re-written", async () => {
	const { createBoot } = await load();
	const { events, deps } = makeDeps({ marker: "1", draft: "non-empty" });
	const outcome = await createBoot(deps).start();
	const o = outcome as { kind: "replaced"; destination: string; branch: string };
	assert.equal(o.kind, "replaced");
	assert.equal(o.destination, "/log/new", "a persisted draft resumes the log flow (FR-18)");
	assert.equal(
		o.branch,
		"draftResume",
		"branch discriminator separates resume from first-ever (TD-2)",
	);
	assert.equal(
		events.filter((e) => e.startsWith("meta.set:")).length,
		0,
		"the marker is never re-written on a non-first boot (B8 at the boot level)",
	);
});

test("B2-boot-fail: init {ok:false, code: ERR_STORE_READ_FAILED} (EXACT domain code) ⇒ NO replace; the failed outcome surfaces the code", async () => {
	const { createBoot } = await load();
	const { events, deps } = makeDeps({ marker: null, draft: "none", failInit: true });
	const outcome = await createBoot(deps).start();
	const f = outcome as { kind: "failed"; code: string };
	assert.equal(
		f.kind,
		"failed",
		"a failed init surfaces a failed outcome (the view contract — the L2 B3 mount renders it)",
	);
	assert.equal(
		f.code,
		ERR,
		`AD-11: the raised code exact-matches the locked domain code ${ERR} (never string-produced)`,
	);
	assert.ok(
		!events.some((e) => e.startsWith("replace:")),
		"NO router replace on init failure (the app stays on the boot surface until recovery)",
	);
});

test("B2-boot-fail retry: retry() re-invokes the init seam; a 2nd {ok} ⇒ the replace proceeds (the recovery journey at unit level)", async () => {
	const { createBoot } = await load();
	let call = 0;
	// makeDeps's shared events array records the double-side events (meta/draft/
	// replace) — this arm's replace evidence rides on it (the init events are
	// pushed into the SAME shared array below, so order is comparable).
	const { deps, events } = makeDeps({ marker: null, draft: "none" });
	const initStore: Deps["initStore"] = async () => {
		call += 1;
		if (call === 1) {
			events.push("init:fail");
			return { ok: false, code: ERR } as const;
		}
		events.push("init:ok");
		return { ok: true, runtime: null } as const;
	};
	const boot = createBoot({ ...deps, initStore });
	const first = (await boot.start()) as { kind: string };
	assert.equal(first.kind, "failed", "attempt 1 fails");
	const second = (await boot.retry()) as { kind: "replaced"; destination: string; branch: string };
	assert.equal(call, 2, "retry() re-invokes the init seam (2nd call)");
	assert.equal(second.kind, "replaced", "retry success routes (the journey recovers)");
	assert.equal(
		second.destination,
		"/log/new",
		"recovered boot completes the first-ever launch routing",
	);
	assert.ok(
		events.includes("replace:/log/new"),
		"the replace happens on the recovered attempt, not the failed one",
	);
	assert.ok(
		events.indexOf("replace:/log/new") > events.indexOf("init:ok"),
		`the replace is recorded AFTER the recovered init {ok} (the failed attempt left no replace behind; replace @${events.indexOf("replace:/log/new")}, init:ok @${events.indexOf("init:ok")})`,
	);
});
