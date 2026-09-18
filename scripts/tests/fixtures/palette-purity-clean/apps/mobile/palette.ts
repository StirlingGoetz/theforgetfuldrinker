// Story 1.4 governed-palette purity fixture: the zero-import derivation shape
// (structurally representative of apps/mobile/palette.ts; the specifier scan
// is the judged unit).
export interface PaletteSnapshot {
	readonly colors: Readonly<Record<string, string>>;
}

export class Derivation {
	static palette(): PaletteSnapshot {
		return Object.freeze({ colors: Object.freeze({ bgBase: "#14100D" }) });
	}
}
