// Story 1.4 — Palette governance ATDD (node lane; plain-Node per purity canon).
// Pins the governed palette surface exactly:
//   AC1  apps/mobile/palette.ts is ONE self-contained pure Derivation class —
//        zero imports of any kind (the purity gate names any specifier).
//   AC2  The derivation emits the adopted 12/9/9 dark baseline (colors,
//        spacing, type ramp) frozen and deterministic, byte-equal to the
//        adopted @forgetfuldrinker/design-tokens contract (mirror-sync guard,
//        global-css-tokens precedent — drift on either side is loud).
//   AC3  The derivation fails closed (TypeError) on a drifted source table.
//   AC4  Consumers reach the module only through the dedicated module alias
//        (@forgetfuldrinker/palette in apps/mobile/tsconfig.json) — never a
//        relative path; the structure gate demonstrates its planted arms.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";

const HERE = import.meta.dirname;
const REPO = join(HERE, "../..");

/** Comment-stripped view of a TS source: block and line comments out (code only). */
function stripComments(source: string): string {
	const withoutBlocks = source.replace(/\/\*[\s\S]*?\*\//g, " ");
	return withoutBlocks
		.split("\n")
		.map((line) => {
			const marker = line.indexOf("//");
			return marker >= 0 ? line.slice(0, marker) : line;
		})
		.join("\n");
}

/** Minimal JSONC parse: comments + trailing commas stripped, strings preserved. */
function parseJsonc(source: string): unknown {
	const stripped = stripComments(source).replace(/,(\s*[}\]])/g, "$1");
	return JSON.parse(stripped) as unknown;
}

const moduleExists = existsSync(join(HERE, "palette.ts"));
const paletteSource = moduleExists
	? stripComments(readFileSync(join(HERE, "palette.ts"), "utf8"))
	: "";

describe("story 1.4 — palette governance", () => {
	test("AC1 — the governed module is self-contained: zero imports of any kind", () => {
		assert.equal(moduleExists, true, "apps/mobile/palette.ts is missing");
		assert.doesNotMatch(paletteSource, /\bimport\b/, "import declarations are banned");
		assert.doesNotMatch(paletteSource, /\brequire\s*\(/, "require() is banned");
		assert.doesNotMatch(paletteSource, /\bfrom\s+["']/, "export ... from re-exports are banned");
	});

	test("AC2 — the derivation emits the adopted 12/9/9 dark baseline, frozen and deterministic", async () => {
		const { Derivation } = await import("./palette.ts");
		assert.equal(typeof Derivation, "function", "Derivation must be an exported class");
		for (const name of ["colors", "spacing", "typeScale", "fromSource", "palette"] as const) {
			assert.equal(
				typeof (Derivation as unknown as Record<string, unknown>)[name],
				"function",
				`Derivation.${name} must be a pure static function`,
			);
		}
		const colors = Derivation.colors();
		assert.deepEqual(colors, {
			bgBase: "#14100D",
			bgSurface: "#1E1813",
			bgRaised: "#26201A",
			borderHairline: "#2E2620",
			textPrimary: "#F2EAE0",
			textMuted: "#A89884",
			textDisabled: "#6B5F53",
			accent: "#E8A33D",
			accentPress: "#C9852A",
			onAccent: "#1A1208",
			trackDim: "#3A302A",
			error: "#D97B6C",
		});
		assert.equal(Object.keys(colors).length, 12, "exactly 12 adopted color tokens");
		assert.equal(Object.isFrozen(colors), true, "the color record is frozen");
		const spacing = Derivation.spacing();
		assert.deepEqual(spacing, {
			"space-3xs": 2,
			"space-2xs": 4,
			"space-xs": 8,
			"space-sm": 12,
			"space-md": 16,
			"space-lg": 24,
			"space-xl": 32,
			"space-2xl": 48,
			"space-3xl": 64,
		});
		assert.equal(Object.keys(spacing).length, 9, "exactly 9 adopted spacing tokens");
		assert.equal(Object.isFrozen(spacing), true, "the spacing record is frozen");
		const typeScale = Derivation.typeScale();
		assert.deepEqual(typeScale, {
			"text-3xs": 10,
			"text-2xs": 11,
			"text-xs": 12,
			"text-sm": 14,
			"text-md": 16,
			"text-lg": 18,
			"text-xl": 20,
			"text-2xl": 24,
			"text-3xl": 30,
		});
		assert.equal(Object.keys(typeScale).length, 9, "exactly 9 adopted type tokens");
		assert.equal(Object.isFrozen(typeScale), true, "the type record is frozen");
		const snapshotA = Derivation.palette();
		const snapshotB = Derivation.palette();
		assert.deepEqual(snapshotA, snapshotB, "the derivation is deterministic");
		assert.equal(
			JSON.stringify(snapshotA),
			JSON.stringify(snapshotB),
			"the derivation is byte-deterministic across calls",
		);
		assert.equal(Object.isFrozen(snapshotA), true, "the snapshot wrapper is frozen");
		assert.equal(Object.isFrozen(snapshotA.colors), true, "snapshot colors are frozen");
		assert.equal(Object.isFrozen(snapshotA.spacing), true, "snapshot spacing is frozen");
		assert.equal(Object.isFrozen(snapshotA.typeScale), true, "snapshot type scale is frozen");
	});

	test("AC2 — the governed records stay mirror-synced with the adopted design tokens", async () => {
		const { Derivation } = await import("./palette.ts");
		const adopted = await import("@forgetfuldrinker/design-tokens");
		assert.deepEqual(
			Derivation.colors(),
			adopted.colors,
			"palette colors must equal the adopted design-tokens colors",
		);
		assert.deepEqual(
			Derivation.spacing(),
			adopted.spacing,
			"palette spacing must equal the adopted design-tokens spacing",
		);
		assert.deepEqual(
			Derivation.typeScale(),
			adopted.typeScale,
			"palette type scale must equal the adopted design-tokens typeScale",
		);
	});

	test("AC3 — the derivation fails closed on a drifted source table", async () => {
		const { Derivation } = await import("./palette.ts");
		const nineSpacing = [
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
		const nineType = [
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
		const fullColors = [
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
		assert.throws(
			() => Derivation.fromSource(undefined as unknown as never),
			TypeError,
			"a missing source table fails closed",
		);
		assert.throws(
			() =>
				Derivation.fromSource({
					colors: fullColors.slice(0, 11),
					spacing: nineSpacing,
					typeScale: nineType,
				}),
			TypeError,
			"eleven color tokens fail closed",
		);
		assert.throws(
			() =>
				Derivation.fromSource({
					colors: [...fullColors, { name: "color-extra", hex: "#000000" }],
					spacing: nineSpacing,
					typeScale: nineType,
				}),
			TypeError,
			"a thirteenth color token fails closed",
		);
		assert.throws(
			() =>
				Derivation.fromSource({
					colors: fullColors.map((row) =>
						row.name === "color-accent" ? { name: row.name, hex: "#E8A33" } : row,
					),
					spacing: nineSpacing,
					typeScale: nineType,
				}),
			TypeError,
			"a malformed hex fails closed",
		);
		assert.throws(
			() =>
				Derivation.fromSource({
					colors: fullColors.map((row) =>
						row.name === "color-accent" ? { name: "color-misnamed", hex: row.hex } : row,
					),
					spacing: nineSpacing,
					typeScale: nineType,
				}),
			TypeError,
			"a color row outside the adopted vocabulary fails closed",
		);
		assert.throws(
			() =>
				Derivation.fromSource({
					colors: fullColors.map((row) =>
						row.name === "color-accent" ? { name: "color-bg-base", hex: row.hex } : row,
					),
					spacing: nineSpacing,
					typeScale: nineType,
				}),
			TypeError,
			"duplicate color keys fail closed",
		);
		assert.throws(
			() =>
				Derivation.fromSource({
					colors: fullColors,
					spacing: nineSpacing.slice(0, 8),
					typeScale: nineType,
				}),
			TypeError,
			"an eight-token spacing scale fails closed",
		);
		assert.throws(
			() =>
				Derivation.fromSource({
					colors: fullColors,
					spacing: nineSpacing.map((row) =>
						row.name === "space-md" ? { name: row.name, value: Number.NaN } : row,
					),
					typeScale: nineType,
				}),
			TypeError,
			"non-finite ramp values fail closed",
		);
		assert.throws(
			() =>
				Derivation.fromSource({
					colors: fullColors,
					spacing: nineSpacing.map((row) =>
						row.name === "space-md" ? { name: row.name, value: 0 } : row,
					),
					typeScale: nineType,
				}),
			TypeError,
			"non-positive ramp values fail closed",
		);
		assert.throws(
			() =>
				Derivation.fromSource({
					colors: fullColors,
					spacing: nineSpacing.map((row) =>
						row.name === "space-md" ? { name: "space-misnamed", value: row.value } : row,
					),
					typeScale: nineType,
				}),
			TypeError,
			"a spacing row outside the adopted vocabulary fails closed",
		);
		assert.throws(
			() =>
				Derivation.fromSource({
					colors: fullColors,
					spacing: nineSpacing,
					typeScale: nineType.map((row) =>
						row.name === "text-md" ? { name: "text-misnamed", value: row.value } : row,
					),
				}),
			TypeError,
			"a type row outside the adopted vocabulary fails closed",
		);
	});

	test("AC4 — the structure gate demonstrates its planted arms with named violations", () => {
		const probe = (args: string[]) => {
			const child = spawnSync(
				"bash",
				[join(REPO, "scripts/gates/check-palette-structure.sh"), ...args],
				{
					encoding: "utf8",
				},
			);
			return { status: child.status, output: `${child.stdout ?? ""}${child.stderr ?? ""}` };
		};
		const selftest = probe(["--selftest"]);
		assert.equal(selftest.status, 0, "the structure gate selftest must pass");
		assert.match(selftest.output, /checked=10/, "the selftest prints its positive case counter");
		const moduleImport = probe(["--plant", "import"]);
		assert.notEqual(
			moduleImport.status,
			0,
			"the planted module-import arm IS the red demonstration and must exit non-zero",
		);
		assert.match(moduleImport.output, /VIOLATION:/, "the planted arm names a violation");
		assert.match(
			moduleImport.output,
			/@forgetfuldrinker\/design-tokens/,
			"the planted module import is named, never the sanctioned surface",
		);
		const consumer = probe(["--plant", "consumer"]);
		assert.notEqual(
			consumer.status,
			0,
			"the planted relative-consumer arm IS the red demonstration and must exit non-zero",
		);
		assert.match(consumer.output, /VIOLATION:/, "the planted arm names a violation");
		assert.match(
			consumer.output,
			/dedicated module alias/,
			"the planted relative consumer import is named, never the sanctioned surface",
		);
	});

	test("AC4 — consumers reach the governed module only through the dedicated alias", () => {
		const tsconfig = parseJsonc(readFileSync(join(HERE, "tsconfig.json"), "utf8")) as {
			compilerOptions?: { paths?: Record<string, string[]> };
		};
		assert.deepEqual(
			tsconfig?.compilerOptions?.paths?.["@forgetfuldrinker/palette"],
			["./palette.ts"],
			"the dedicated module alias must map @forgetfuldrinker/palette to ./palette.ts",
		);
		assert.equal(moduleExists, true, "the alias target must exist");
	});
});
