import { OriginOptionsSchema, PRESELECT_MAP } from "@forgetfuldrinker/validation";
import originOptionsArtifact from "../assets/data/origin-options.json" with { type: "json" };

export function parseOriginOptionsArtifact(value: unknown) {
	return OriginOptionsSchema.parse(value);
}

const originOptionsByType = parseOriginOptionsArtifact(originOptionsArtifact).types;

/** Returns the validated, bundled Origin corpus for a Spirit Type in artifact order. */
export function getOriginOptionsForType(type: string): readonly string[] {
	const record = originOptionsByType[type as keyof typeof originOptionsByType];
	const options: readonly unknown[] = record?.options ?? [];
	return options.flatMap((option) => {
		if (typeof option !== "object" || option === null || !("name" in option)) return [];
		return typeof option.name === "string" ? [option.name] : [];
	});
}

/**
 * Returns the founder-pinned pre-selected Origin country for a Spirit Type
 * (EXACTLY irish→Ireland, japanese→Japan, canadian→Canada per the exported
 * PRESELECT_MAP), or null for every other/unknown type key.
 */
export function getPreselectedOriginForType(type: string): string | null {
	return PRESELECT_MAP[type] ?? null;
}
