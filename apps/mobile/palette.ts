// Story 1.4 — Palette governance (UX-DR1 dark baseline).
// The adopted dark-baseline palette (the room: warm near-black surfaces; the
// liquid: one scarce amber accent spent only on commitment moments) is now
// governed: this single file owns the derivation of the 12-token color
// baseline plus the 9-token spacing scale and the 9-token type ramp from the
// pinned design-system values. The derivation is pure — same values in, same
// frozen records out, forever — and fails closed (TypeError) on any drifted
// source table: a wrong count, a malformed hex, a duplicate key, a missing
// adopted key, or a non-finite ramp value can never silently become a palette.
//
// Self-contained by contract: this file imports NOTHING (the purity gate scans
// it and names any import specifier as a violation). The design-system values
// below are source-verbatim from
// design-artifacts/D-Design-System/00-design-system.md (ADOPTED 2026-08-02
// colors / 2026-07-31 spacing+type; founder-approved) and are cross-checked
// against the adopted @forgetfuldrinker/design-tokens contract by
// apps/mobile/palette.atdd.test.ts (mirror-sync guard — drift on either side
// is loud).
//
// Consumers import ONLY via the dedicated module alias
// (@forgetfuldrinker/palette, mapped in apps/mobile/tsconfig.json) — never a
// relative path; scripts/gates/check-palette-structure.sh proves the filename,
// layout, exports, and the consumer rule.

/** One adopted design-system color: the CSS token name plus its verbatim hex. */
export interface ColorSourceRow {
	readonly name: string;
	readonly hex: string;
}

/** One adopted design-system numeric token (a spacing or type ramp row). */
export interface NumericSourceRow {
	readonly name: string;
	readonly value: number;
}

/** A caller-injected source table the derivation validates and transforms. */
export interface PaletteSource {
	readonly colors: readonly ColorSourceRow[];
	readonly spacing: readonly NumericSourceRow[];
	readonly typeScale: readonly NumericSourceRow[];
}

/** The governed 12-token dark-baseline color record (camelCase keys). */
export interface PaletteColorTokens {
	readonly bgBase: string;
	readonly bgSurface: string;
	readonly bgRaised: string;
	readonly borderHairline: string;
	readonly textPrimary: string;
	readonly textMuted: string;
	readonly textDisabled: string;
	readonly accent: string;
	readonly accentPress: string;
	readonly onAccent: string;
	readonly trackDim: string;
	readonly error: string;
}

/** The governed 9-token spacing scale (adopted kebab keys, unitless). */
export interface PaletteSpacingTokens {
	readonly "space-3xs": number;
	readonly "space-2xs": number;
	readonly "space-xs": number;
	readonly "space-sm": number;
	readonly "space-md": number;
	readonly "space-lg": number;
	readonly "space-xl": number;
	readonly "space-2xl": number;
	readonly "space-3xl": number;
}

/** The governed 9-token type scale (adopted kebab keys, unitless). */
export interface PaletteTypeScaleTokens {
	readonly "text-3xs": number;
	readonly "text-2xs": number;
	readonly "text-xs": number;
	readonly "text-sm": number;
	readonly "text-md": number;
	readonly "text-lg": number;
	readonly "text-xl": number;
	readonly "text-2xl": number;
	readonly "text-3xl": number;
}

/** The governed palette snapshot: the full dark baseline in one frozen value. */
export interface PaletteSnapshot {
	readonly colors: PaletteColorTokens;
	readonly spacing: PaletteSpacingTokens;
	readonly typeScale: PaletteTypeScaleTokens;
}

// Source-verbatim adopted design-system values (see the file contract above).
const COLOR_SOURCE: readonly ColorSourceRow[] = [
	{ name: "color-bg-base", hex: "#14100D" },
	{ name: "color-bg-surface", hex: "#1E1813" },
	{ name: "color-bg-raised", hex: "#26201A" },
	{ name: "color-border-hairline", hex: "#2E2620" },
	{ name: "color-text-primary", hex: "#F2EAE0" },
	{ name: "color-text-muted", hex: "#A89884" },
	{ name: "color-text-disabled", hex: "#6B5F53" },
	{ name: "color-accent", hex: "#E8A33D" },
	{ name: "color-accent-press", hex: "#C9852A" },
	{ name: "color-on-accent", hex: "#1A1208" },
	{ name: "color-track-dim", hex: "#3A302A" },
	{ name: "color-error", hex: "#D97B6C" },
];
const SPACING_SOURCE: readonly NumericSourceRow[] = [
	{ name: "space-3xs", value: 2 },
	{ name: "space-2xs", value: 4 },
	{ name: "space-xs", value: 8 },
	{ name: "space-sm", value: 12 },
	{ name: "space-md", value: 16 },
	{ name: "space-lg", value: 24 },
	{ name: "space-xl", value: 32 },
	{ name: "space-2xl", value: 48 },
	{ name: "space-3xl", value: 64 },
];
const TYPE_SOURCE: readonly NumericSourceRow[] = [
	{ name: "text-3xs", value: 10 },
	{ name: "text-2xs", value: 11 },
	{ name: "text-xs", value: 12 },
	{ name: "text-sm", value: 14 },
	{ name: "text-md", value: 16 },
	{ name: "text-lg", value: 18 },
	{ name: "text-xl", value: 20 },
	{ name: "text-2xl", value: 24 },
	{ name: "text-3xl", value: 30 },
];

const ADOPTED_COLOR_COUNT = 12;
const ADOPTED_RAMP_COUNT = 9;
const CSS_COLOR_PREFIX = "color-";
const HEX_PATTERN = /^#[0-9A-Fa-f]{6}$/;

/** `color-bg-base` → `bgBase` (strip the adopted CSS prefix, camelize the stem). */
function colorTokenKey(cssName: string): string {
	const stem = cssName.slice(CSS_COLOR_PREFIX.length);
	let key = "";
	let upperNext = false;
	for (const character of stem) {
		if (character === "-") {
			upperNext = true;
			continue;
		}
		key += upperNext ? character.toUpperCase() : character;
		upperNext = false;
	}
	return key;
}

function requireSourceObject(source: unknown): void {
	if (source === null || typeof source !== "object" || Array.isArray(source)) {
		throw new TypeError("palette source must be a plain object");
	}
}

function requireArrayRows(rows: unknown, label: string): asserts rows is readonly unknown[] {
	if (!Array.isArray(rows)) {
		throw new TypeError(`${label} must be an array of source rows`);
	}
}

/** Pulls one adopted token out of a validated map; a missing key fails closed. */
function requireToken(
	map: Readonly<Record<string, string | undefined>>,
	key: string,
	label: string,
): string {
	const value = map[key];
	if (typeof value !== "string") {
		throw new TypeError(`${label} is missing the adopted token "${key}"`);
	}
	return value;
}

/** Pulls one adopted numeric token out of a validated map; missing fails closed. */
function requireNumber(
	map: Readonly<Record<string, number | undefined>>,
	key: string,
	label: string,
): number {
	const value = map[key];
	if (typeof value !== "number") {
		throw new TypeError(`${label} is missing the adopted token "${key}"`);
	}
	return value;
}

/**
 * The palette governance derivation: pure static transforms over the pinned
 * design-system values. Every output is frozen; every drift fails closed.
 * The class shape is contractual (Story 1.4: one governed Derivation class of
 * pure static functions — never a namespace or a loose const record).
 */
// biome-ignore lint/complexity/noStaticOnlyClass: the single governed class of pure static functions is the Story 1.4 contract, not an incidental namespace.
export class Derivation {
	/** Validates a source table fail-closed and derives the frozen palette snapshot. */
	static fromSource(source: unknown): PaletteSnapshot {
		requireSourceObject(source);
		const table = source as PaletteSource;
		return Object.freeze({
			colors: Derivation.deriveColors(table.colors),
			spacing: Derivation.deriveSpacing(table.spacing),
			typeScale: Derivation.deriveTypeScale(table.typeScale),
		});
	}

	/** The governed 12-token dark-baseline color record. */
	static colors(): PaletteColorTokens {
		return Derivation.palette().colors;
	}

	/** The governed 9-token spacing scale. */
	static spacing(): PaletteSpacingTokens {
		return Derivation.palette().spacing;
	}

	/** The governed 9-token type scale. */
	static typeScale(): PaletteTypeScaleTokens {
		return Derivation.palette().typeScale;
	}

	/** The governed palette snapshot: colors, spacing, and type ramp in one value. */
	static palette(): PaletteSnapshot {
		return Derivation.fromSource({
			colors: COLOR_SOURCE,
			spacing: SPACING_SOURCE,
			typeScale: TYPE_SOURCE,
		});
	}

	/** Validates the color rows fail-closed, then emits the governed 12-key record. */
	private static deriveColors(rows: unknown): PaletteColorTokens {
		requireArrayRows(rows, "palette color source");
		if (rows.length !== ADOPTED_COLOR_COUNT) {
			throw new TypeError(
				`expected exactly ${ADOPTED_COLOR_COUNT} adopted color tokens, got ${rows.length}`,
			);
		}
		const derived: Record<string, string> = {};
		const seenNames = new Set<string>();
		for (const row of rows) {
			if (row === null || typeof row !== "object") {
				throw new TypeError("palette color source rows must be plain objects");
			}
			const candidate = row as ColorSourceRow;
			if (typeof candidate.name !== "string" || !candidate.name.startsWith(CSS_COLOR_PREFIX)) {
				throw new TypeError(`palette color source row name must start with "${CSS_COLOR_PREFIX}"`);
			}
			if (typeof candidate.hex !== "string" || !HEX_PATTERN.test(candidate.hex)) {
				throw new TypeError(
					`palette color source row "${candidate.name}" carries a malformed hex value`,
				);
			}
			if (seenNames.has(candidate.name)) {
				throw new TypeError(`palette color source carries duplicate key "${candidate.name}"`);
			}
			seenNames.add(candidate.name);
			derived[colorTokenKey(candidate.name)] = candidate.hex;
		}
		// The count, prefix, hex, name, and duplicate checks above validate the
		// source; the governed record below fails closed per adopted key.
		return Object.freeze({
			bgBase: requireToken(derived, "bgBase", "palette colors"),
			bgSurface: requireToken(derived, "bgSurface", "palette colors"),
			bgRaised: requireToken(derived, "bgRaised", "palette colors"),
			borderHairline: requireToken(derived, "borderHairline", "palette colors"),
			textPrimary: requireToken(derived, "textPrimary", "palette colors"),
			textMuted: requireToken(derived, "textMuted", "palette colors"),
			textDisabled: requireToken(derived, "textDisabled", "palette colors"),
			accent: requireToken(derived, "accent", "palette colors"),
			accentPress: requireToken(derived, "accentPress", "palette colors"),
			onAccent: requireToken(derived, "onAccent", "palette colors"),
			trackDim: requireToken(derived, "trackDim", "palette colors"),
			error: requireToken(derived, "error", "palette colors"),
		});
	}

	/** Validates a numeric ramp fail-closed and returns its derived key→value map. */
	private static validatedRamp(
		rows: unknown,
		prefix: string,
		label: string,
	): Record<string, number> {
		requireArrayRows(rows, label);
		if (rows.length !== ADOPTED_RAMP_COUNT) {
			throw new TypeError(
				`expected exactly ${ADOPTED_RAMP_COUNT} ${label} tokens, got ${rows.length}`,
			);
		}
		const derived: Record<string, number> = {};
		const seenNames = new Set<string>();
		for (const row of rows) {
			if (row === null || typeof row !== "object") {
				throw new TypeError(`${label} rows must be plain objects`);
			}
			const candidate = row as NumericSourceRow;
			if (typeof candidate.name !== "string" || !candidate.name.startsWith(prefix)) {
				throw new TypeError(`${label} row name must start with "${prefix}"`);
			}
			if (
				typeof candidate.value !== "number" ||
				!Number.isFinite(candidate.value) ||
				candidate.value <= 0
			) {
				throw new TypeError(
					`${label} row "${candidate.name}" carries a non-positive or non-finite value`,
				);
			}
			if (seenNames.has(candidate.name)) {
				throw new TypeError(`${label} carries duplicate key "${candidate.name}"`);
			}
			seenNames.add(candidate.name);
			derived[candidate.name] = candidate.value;
		}
		return derived;
	}

	/** Validates the spacing rows fail-closed, then emits the governed 9-key record. */
	private static deriveSpacing(rows: unknown): PaletteSpacingTokens {
		const ramp = Derivation.validatedRamp(rows, "space-", "palette spacing scale");
		return Object.freeze({
			"space-3xs": requireNumber(ramp, "space-3xs", "palette spacing scale"),
			"space-2xs": requireNumber(ramp, "space-2xs", "palette spacing scale"),
			"space-xs": requireNumber(ramp, "space-xs", "palette spacing scale"),
			"space-sm": requireNumber(ramp, "space-sm", "palette spacing scale"),
			"space-md": requireNumber(ramp, "space-md", "palette spacing scale"),
			"space-lg": requireNumber(ramp, "space-lg", "palette spacing scale"),
			"space-xl": requireNumber(ramp, "space-xl", "palette spacing scale"),
			"space-2xl": requireNumber(ramp, "space-2xl", "palette spacing scale"),
			"space-3xl": requireNumber(ramp, "space-3xl", "palette spacing scale"),
		});
	}

	/** Validates the type rows fail-closed, then emits the governed 9-key record. */
	private static deriveTypeScale(rows: unknown): PaletteTypeScaleTokens {
		const ramp = Derivation.validatedRamp(rows, "text-", "palette type scale");
		return Object.freeze({
			"text-3xs": requireNumber(ramp, "text-3xs", "palette type scale"),
			"text-2xs": requireNumber(ramp, "text-2xs", "palette type scale"),
			"text-xs": requireNumber(ramp, "text-xs", "palette type scale"),
			"text-sm": requireNumber(ramp, "text-sm", "palette type scale"),
			"text-md": requireNumber(ramp, "text-md", "palette type scale"),
			"text-lg": requireNumber(ramp, "text-lg", "palette type scale"),
			"text-xl": requireNumber(ramp, "text-xl", "palette type scale"),
			"text-2xl": requireNumber(ramp, "text-2xl", "palette type scale"),
			"text-3xl": requireNumber(ramp, "text-3xl", "palette type scale"),
		});
	}
}
