import {
	activeTags,
	FLAVOR_FAMILIES,
	FLAVOR_STARTER_10,
	FlavorLexiconSchema,
} from "@forgetfuldrinker/validation";
import flavorLexicon from "../assets/data/flavor-lexicon.json" with { type: "json" };

/** Pure validation boundary; fixtures never mutate the bundled corpus. */
export function parseFlavorOptions(value: unknown) {
	const parsed = FlavorLexiconSchema.parse(value);
	const options = activeTags(parsed).flatMap((tag) =>
		typeof tag.id === "string" && typeof tag.label === "string" && typeof tag.family === "string"
			? [{ id: tag.id, label: tag.label, family: tag.family }]
			: [],
	);
	return {
		options,
		starters: FLAVOR_STARTER_10.flatMap((label) => options.filter((tag) => tag.label === label)),
		families: FLAVOR_FAMILIES.map((family) => ({
			family,
			options: options.filter((tag) => tag.family === family),
		})),
	};
}

/** Parsed once, synchronously; IDs and display copy belong to the active artifact. */
export const flavorOptions = parseFlavorOptions(flavorLexicon);
