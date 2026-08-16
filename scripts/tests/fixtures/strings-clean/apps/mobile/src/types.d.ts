// Exclusion discipline proof: .d.ts files are never scanned (design §B).
declare module "fixture-ambient" {
	const leftLabel: "Go left";
	const rightLabel: "Go right";
	export { leftLabel, rightLabel };
}
