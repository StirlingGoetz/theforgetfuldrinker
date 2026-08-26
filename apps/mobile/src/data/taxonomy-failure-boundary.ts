// Story 2.5 (AC1 And; spec D-25-2/D-25-3 shape A) — the boot-time taxonomy-load failure
// boundary: a bundled reference-data artifact failing validation at boot raises the domain
// public-entry code and renders through the 2.2 QuietError full-page with the SHAPE-A key
// pair (errorTaxonomyLoad / errorTaxonomyLoadAction, additive strings cells) — never a crash,
// never a blank screen; the internal code is NEVER rendered (the tree carries no ERR_ literal).
// The code below is CONSUMED from the domain public entry — never string-produced in this module
// (same discipline as init-failure-boundary.ts; static-corpus §G convention). TSX-free by pin:
// .ts name + createElement composition. THE bounded flip note: if Stirling orders fallback shape B,
// the eighth domain code + these strings cells are removed and this module is deleted with its
// dispatch branch in app/_layout.tsx (recorded in the story rulings ledger as part of the
// LIVE_SHAPE flip — the view contract itself is exercised for both shapes by B3 regardless).

import { ERR_TAXONOMY_LOAD_FAILED } from "@forgetfuldrinker/domain";
import { QuietError } from "@forgetfuldrinker/ui-native";
import { createElement } from "react";
import { strings } from "../strings/en.ts";

/** The taxonomy-load failure code, exact-matching the locked domain vocabulary (AD-11). */
export const taxonomyLoadFailureCode = ERR_TAXONOMY_LOAD_FAILED;

export interface TaxonomyLoadFailureViewProps {
	/** The recovery seam: re-invokes the boot retry — stage-keyed inside the factory (the taxonomy
	 * stage re-validates WITHOUT store re-init, §E). */
	onRetry: () => Promise<void> | void;
}

/** Full-page Quiet Error for taxonomy-load failure — shape-A key pair only, one recovery action. */
export function TaxonomyLoadFailureView({ onRetry }: TaxonomyLoadFailureViewProps) {
	return createElement(QuietError, {
		variant: "full-page",
		message: strings.errorTaxonomyLoad,
		action: { label: strings.errorTaxonomyLoadAction, onPress: () => void onRetry() },
	});
}
