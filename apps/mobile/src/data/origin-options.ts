import originOptionsArtifact from "../assets/data/origin-options.json" with { type: "json" };

interface OriginOptionRecord {
	name: string;
}

interface OriginTypeRecord {
	options: OriginOptionRecord[];
}

const originOptionsByType = originOptionsArtifact.types as Record<string, OriginTypeRecord>;

/** Returns the validated, bundled Origin corpus for a Spirit Type in artifact order. */
export function getOriginOptionsForType(type: string): readonly string[] {
	return originOptionsByType[type]?.options.map(({ name }) => name) ?? [];
}
