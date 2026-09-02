// Story 3.2 (AC1; test-design-story-3-2 Contract Pin-Down A.1–A.2) — the bundled
// distillery adapter. Mirrors origin-options.ts exactly: ONE static JSON import,
// ONE validation pass through the 2.5 DistilleriesSchema boundary at module load,
// and a pure type-filtered lookup — no network, no runtime file I/O, and no direct
// screen access to the raw artifact. The strict runtime boundary REJECTS malformed
// or vacuous (empty-corpus) payloads before they can become trusted adapter data;
// Spirit Type `other` (zero bundled records, ratified decision 3) and unknown type
// keys resolve to an EMPTY corpus, never an error — the picker composes pins and
// the "Other" free-text path over it without a dead UI.
import { DistilleriesSchema } from "@forgetfuldrinker/validation";
import distilleriesArtifact from "../assets/data/distilleries.json" with { type: "json" };

/** The strict runtime boundary for bundled distillery payloads (2.5 validation ownership). */
export function parseDistilleriesArtifact(value: unknown) {
	const parsed = DistilleriesSchema.parse(value);
	if (parsed.distilleries.length === 0) {
		throw new Error(
			"bundled distillery artifact rejected: an empty corpus is never trusted adapter data",
		);
	}
	return parsed;
}

const bundledDistilleries = parseDistilleriesArtifact(distilleriesArtifact).distilleries;

/**
 * Returns the validated, bundled distillery NAME corpus for a Spirit Type in artifact
 * order. `other` (zero bundled records) and unknown type keys resolve empty — never an
 * error (the picker still offers own-record pins and the "Other" free-text path).
 */
export function getDistilleriesForType(type: string): readonly string[] {
	return bundledDistilleries
		.filter((record) => (record.types as readonly string[]).includes(type))
		.map((record) => record.name);
}
