import { Stack, router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";

import "../global.css";
import { initStore } from "../src/data/connection.ts";
import { readDraftRow } from "../src/data/draft-read.ts";
import { StoreInitFailureView, storeInitFailureCode } from "../src/data/init-failure-boundary.ts";
import { createStoreQuery, getStoreRuntime, setStoreRuntime } from "../src/data/runtime-access.ts";
import { createBoot, type BootDeps, type BootOutcome } from "../src/navigation/boot.ts";

// Story 2.4 (AC2; spec D-24-2 + TD-3) — the THIN boot mount (module-binding per
// the design: the orchestration is the pure `src/navigation/boot.ts` factory,
// this layout only renders the journey states it returns).
//   in-flight : the bare app background (FR-1 absolute: NO spinner, NO title,
//               NO content — the in-flight window is ms-scale local init,
//               never a network wait, NFR-3; the structural alarm is the
//               B4 spinner-absence guard over this file)
//   {ok:false} : the REAL 2.3 StoreInitFailureView full-page with its retry
//               wiring to the factory's retry() (the D-ii dissent closes here)
//   {ok}      : the factory has read marker + draft and router.replace'd the
//               destination; the layout records the runtime for the route-level
//               read seams (AD-14 single connection) and renders the Stack
//
// Node-safe graph: this file imports the pure boot factory; every native seam
// is behind the 2.3 connection module's deferred require (the B11 closure arm
// polices the zero-network invariant over this whole graph).

type Phase =
	| { state: "inflight" }
	| { state: "failed"; code: string }
	| { state: "ready" };

function settlePhase(outcome: BootOutcome): Phase {
	return outcome.kind === "failed" ? { state: "failed", code: outcome.code } : { state: "ready" };
}

export default function RootLayout() {
	const [phase, setPhase] = useState<Phase>({ state: "inflight" });
	const bootRef = useRef<ReturnType<typeof createBoot> | null>(null);

	useEffect(() => {
		// TD-3 thin mount: the injected deps resolve the runtime LAZILY (it exists
		// only once initStore has resolved ok — the wrapper records it on success).
		// The B3 unit double carries a PARTIAL runtime (empty objects): the driver
		// surface absent then resolves to an ABSENT draft row (draft absent => the
		// decision table is unaffected); production initStore always returns the
		// full driver surface.
		const deps: BootDeps = {
			initStore: async () => {
				const outcome = await initStore();
				if (outcome.ok) setStoreRuntime(outcome.runtime);
				return outcome;
			},
			meta: {
				get: (key) =>
					(getStoreRuntime()?.meta.get(key) ?? Promise.resolve(null)) as Promise<string | null>,
				set: (key, value) => {
					const meta = getStoreRuntime()?.meta;
					return meta ? meta.set(key, value) : Promise.resolve();
				},
			},
			readDraftRow: () => {
				const db = getStoreRuntime()?.database;
				if (!db || typeof db.getAllAsync !== "function") return Promise.resolve(null);
				return readDraftRow(createStoreQuery());
			},
			router,
		};
		const boot = createBoot(deps);
		bootRef.current = boot;
		let cancelled = false;
		void boot.start().then(
			(outcome) => {
				if (!cancelled) setPhase(settlePhase(outcome));
			},
			() => {
				// Defensive: initStore catches its own domain failures; an
				// unexpected rejection still surfaces the 2.3 failure journey.
				if (!cancelled) setPhase(settlePhase({ kind: "failed", code: storeInitFailureCode }));
			},
		);
		return () => {
			cancelled = true;
		};
	}, []);

	const retry = () => {
		void bootRef.current?.retry().then(
			(outcome) => setPhase(settlePhase(outcome)),
			() => setPhase(settlePhase({ kind: "failed", code: storeInitFailureCode })),
		);
	};

	return (
		<>
			<Stack screenOptions={{ headerShown: false }} />
			<StatusBar style="light" />
			{phase.state === "inflight" ? <View className="flex-1 bg-bg-base" /> : null}
			{phase.state === "failed" ? <StoreInitFailureView retryInit={retry} /> : null}
		</>
	);
}
