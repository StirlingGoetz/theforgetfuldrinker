// Story 2.5 (AC1 And; test-design-story-2-5.md §D loader contract) — the app-internal
// taxonomy loader: validates the three statically-imported bundled artifacts and returns
// a TYPED result — it NEVER throws into the app (a propagated throw is a contract
// violation and an arm failure; L1–L4 wrap every call). Every Zod rejection maps to a
// typed fail naming the failing artifact; the surfaced code is the LIVE D-25-3 shape's
// pin (live-shape-pin.ts — Stirling's step-10 ruling is the only flip trigger, B4 live pin).
//
// Validation surface (N3 public-entry-only): distilleries + flavorLexicon through their
// STRICT Zod schemas, including OriginOptionsSchema. Parsed values, rather than cast input,
// cross this boundary so malformed same-key taxonomy data cannot become trusted domain data.
// Boundary note (§C-concern 2): inputs are already-parsed static-import values; byte-level
// corruption throws at bundle time, outside this contract's reach by construction (CI build +
// the D-25-6 fingerprint gate net it upstream). Zero network: no import here is network-capable
// (N1 three-guarded scan over this module + its relative closure); zero runtime I/O beyond the
// app bundle (AD-1/NFR-3). Node-safe under type stripping (no expo/RN import — the L1 home rule).

import {
	DistilleriesSchema,
	FlavorLexiconSchema,
	OriginOptionsSchema,
	taxonomyVersionMap,
} from "@forgetfuldrinker/validation";
import { LIVE_SHAPE, SHAPES } from "../navigation/live-shape-pin.ts";

/** The three bundled artifacts as statically-imported values (unknown until validated). */
export interface TaxonomyTrio {
	distilleries: unknown;
	flavorLexicon: unknown;
	originOptions: unknown;
}

/** The loader's typed result union (§D): ok carries parsed data + the D-25-4 version map. */
export type LoadTaxonomyResult =
	| { ok: true; taxonomy: TaxonomyTrio; versions: Record<string, number> }
	| { ok: false; code: string; artifact: "distilleries" | "flavorLexicon" | "originOptions" };

/**
 * Validate the three bundled taxonomy artifacts. Async per the boot seam shape (§E); pure —
 * no I/O, no network. NEVER throws: every failure path (including an unexpected internal
 * escape) resolves to a typed fail with the LIVE_SHAPE code naming a failing artifact.
 */
export async function loadTaxonomy(artifacts: TaxonomyTrio): Promise<LoadTaxonomyResult> {
	const code = SHAPES[LIVE_SHAPE].code;
	try {
		if (typeof artifacts !== "object" || artifacts === null) {
			return { ok: false, code, artifact: "distilleries" };
		}
		const distilleries = DistilleriesSchema.safeParse(artifacts.distilleries);
		if (!distilleries.success) return { ok: false, code, artifact: "distilleries" };
		const flavorLexicon = FlavorLexiconSchema.safeParse(artifacts.flavorLexicon);
		if (!flavorLexicon.success) return { ok: false, code, artifact: "flavorLexicon" };
		const originOptions = OriginOptionsSchema.safeParse(artifacts.originOptions);
		if (!originOptions.success) return { ok: false, code, artifact: "originOptions" };
		const taxonomy = {
			distilleries: distilleries.data,
			flavorLexicon: flavorLexicon.data,
			originOptions: originOptions.data,
		};
		return { ok: true, taxonomy, versions: taxonomyVersionMap(taxonomy) };
	} catch (e) {
		void e; // defense-in-depth: the contract is never-throws + a typed fail, not a precise cause for unexpected escapes
		return { ok: false, code, artifact: "distilleries" };
	}
}
