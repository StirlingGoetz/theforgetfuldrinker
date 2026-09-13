import { OriginOptionsSchema, PRESELECT_MAP } from "@forgetfuldrinker/validation";
import originOptionsArtifact from "../assets/data/origin-options.json" with { type: "json" };

export function parseOriginOptionsArtifact(value: unknown) {
	return OriginOptionsSchema.parse(value);
}

const originOptionsByType = parseOriginOptionsArtifact(originOptionsArtifact).types;

/** Stable wire id written by capture; labels remain presentation-only. */
export function originIdFromLabel(label: string): string {
	return label
		.toLowerCase()
		.replaceAll(/[^a-z0-9]+/g, "-")
		.replaceAll(/(^-|-$)/g, "");
}

/** Returns the validated, bundled Origin corpus for a Spirit Type in artifact order. */
export function getOriginOptionsForType(type: string): readonly string[] {
	const record = Object.hasOwn(originOptionsByType, type)
		? originOptionsByType[type as keyof typeof originOptionsByType]
		: undefined;
	const options: readonly unknown[] = record?.options ?? [];
	return options.flatMap((option) => {
		if (typeof option !== "object" || option === null || !("name" in option)) return [];
		return typeof option.name === "string" ? [option.name] : [];
	});
}

/** Resolve a stored Origin id through the validated bundled catalog; preserve retired values. */
export function getOriginDisplayLabel(type: string, storedOrigin: string | null): string | null {
	const wireValue = storedOrigin?.trim() ?? "";
	if (wireValue.length === 0) return null;
	const label = getOriginOptionsForType(type).find(
		(option) => originIdFromLabel(option) === wireValue,
	);
	return label ?? wireValue;
}

/**
 * Returns the founder-pinned pre-selected Origin country for a Spirit Type
 * (EXACTLY irish→Ireland, japanese→Japan, canadian→Canada per the exported
 * PRESELECT_MAP), or null for every other/unknown type key.
 *
 * Advisory remediation ADV-3.4-04 (FCR-3.4-01-ADV): the own-property check
 * keeps Object-prototype members ('toString', 'constructor', …) resolving null
 * instead of a built-in — PRESELECT_MAP is a plain literal over string lookup.
 */
export function getPreselectedOriginForType(type: string): string | null {
	// tsconfig target/lib ES2022 — Object.hasOwn is in the shipped surface.
	return Object.hasOwn(PRESELECT_MAP, type) ? (PRESELECT_MAP[type] ?? null) : null;
}
