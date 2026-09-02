import { OriginOptionsSchema } from "@forgetfuldrinker/validation";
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
