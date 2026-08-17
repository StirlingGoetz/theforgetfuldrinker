// Story 2.3 (AC2/AC3; test-design contract pin-down §G) — the boot-time
// store-init failure boundary. Initialization failure raises the domain
// public-entry code and renders through the 2.2 QuietError full-page with the
// SEEDED errorStoreRead pair — never a crash, never a blank screen, and never
// new user-facing copy (2.2↔2.3 parity, NFR-10/UX-DR6; the internal code is
// never rendered — the tree carries no ERR_ literal, guarded by the L2 suite).
//
// The code below is CONSUMED from the domain public entry (2.2 Amendment #1
// edge) — never string-produced in this module (static-corpus §G arm guards
// both halves: exactly one exact specifier, zero literal occurrences).
// Mounting at the app shell is 2.4's forward-consumer contract ("Store init at
// boot"); this module ships the boundary machinery + code + view as 2.3's
// deliverable (Task 4: the typed seams, not the route tree).
//
// TSX-free by pin: the module name is .ts (static-corpus pin), so composition
// uses createElement — behavior identical to JSX (the L2 RNTL suite renders it).

import { ERR_STORE_READ_FAILED } from "@forgetfuldrinker/domain";
import { QuietError } from "@forgetfuldrinker/ui-native";
import { createElement } from "react";
import { strings } from "../strings/en.ts";

/** The init-failure code, exact-matching the locked domain vocabulary (AD-11). */
export const storeInitFailureCode = ERR_STORE_READ_FAILED;

export interface StoreInitFailureViewProps {
	/** The recovery seam: re-invokes store initialization (2.4 mounts the boot call). */
	retryInit: () => Promise<void> | void;
}

/** Full-page Quiet Error for store-init failure — seeded pair only, one recovery action. */
export function StoreInitFailureView({ retryInit }: StoreInitFailureViewProps) {
	return createElement(QuietError, {
		variant: "full-page",
		message: strings.errorStoreRead,
		action: { label: strings.errorStoreReadAction, onPress: () => void retryInit() },
	});
}
