// AC2 — Story 2.1 token-only styling: packages/ui-native/src sources contain no raw
// color/length values.
//
// Violations (each prints a VIOLATION line naming file + offending value):
//   1. Hex-like runs inside ANY string literal (#ABC through #123456789…) — colors
//      come from the 12 tokens only. (Comments are masked by the tokenizer and
//      never fire.)
//   2. Color functions (rgb/rgba/hsl/hsla) inside ANY string literal, and CSS
//      named colors assigned to color-class properties (bare or quoted keys).
//   3. Raw numeric literals (decimal, .5/1./01 forms, 1e3 scientific, 0x hex) bound
//      to length-style properties in ANY position: bare key, quoted/computed key
//      ("padding": 12), JSX attribute (height={56}), or template interpolation
//      (paddingTop: `${13}`). Exact 0 is allowed on length props (space-zero
//      flush). Case variants (PADDING) reported — RN ignores them, i.e. broken code.
//   4. Raw numeric ANYTHING bound to color-class properties (0xFFE8A33D,
//      4281931576 — RN's processColor int channel is a raw-color bypass).
//   5. className arbitrary values carrying raw content: hex runs, color functions,
//      named colors, unit casts (px|pt|rem|em|dp|vh|vw), or unitless numbers.
//      (% stays legal — relative; 8px-grid numeric utilities unbracketed are the
//      sanctioned scale.)
//
// Property sets are denylists with intent: LENGTH_PROPS covers RN's length-bearing
// style surface; `elevation` is included deliberately — the palette is
// intentionally flat (DS hub) so non-zero elevation is a design-language
// violation, and its raw dp value is banned like any length. COLOR_PROPS covers
// RN's color slots. Denylist gaps are constitution-level decisions.
//
// Vacuity contract: zero scanned source files = violation naming the emptiness;
// counters (files scanned, string literals checked) always printed so a real but
// thin corpus is VISIBLE rather than silently green (EC-13 decision: comment-only
// or style-free files are honestly clean when counters say so).
//
// Recorded evasion surface (owned by constitution + PR review, per network-ban
// precedent): raw values smuggled through string CONCATENATION
// ("bg-[#E8" + "A33D]"), the shared tokenizer's regex-literal/JSX-apostrophe
// phantom-string class (EC-5 — pre-existing in scan.mjs, shared with the
// network-ban and purity tokenizers), nested template interpolation bodies
// deeper than one level, and values arriving via runtime variables (untrackable
// statically by design). Adding to these sets is a constitution decision.
import fs from "node:fs";
import path from "node:path";
import { classifySource, makeReporter, walkSources } from "./scan.mjs";

const root = path.resolve(process.argv[2] ?? ".");
const r = makeReporter("token-only-styling");

const LENGTH_PROPS = new Set(
	(
		"width height minWidth minHeight maxWidth maxHeight flexBasis " +
		"padding paddingTop paddingRight paddingBottom paddingLeft paddingHorizontal paddingVertical paddingStart paddingEnd " +
		"margin marginTop marginRight marginBottom marginLeft marginHorizontal marginVertical marginStart marginEnd " +
		"top bottom left right start end gap rowGap columnGap " +
		"borderWidth borderTopWidth borderRightWidth borderBottomWidth borderLeftWidth borderStartWidth borderEndWidth " +
		"borderRadius borderTopLeftRadius borderTopRightRadius borderBottomLeftRadius borderBottomRightRadius " +
		"borderTopStartRadius borderTopEndRadius borderBottomStartRadius borderBottomEndRadius " +
		"inset insetBlock insetBlockStart insetBlockEnd insetInline insetInlineStart insetInlineEnd " +
		"fontSize lineHeight letterSpacing translateX translateY shadowRadius elevation"
	)
		.split(" ")
		.map((p) => p.toLowerCase()),
);
const COLOR_PROPS = new Set(
	(
		"color backgroundColor borderColor borderTopColor borderRightColor borderBottomColor borderLeftColor borderStartColor borderEndColor " +
		"tintColor shadowColor placeholderTextColor selectionColor thumbColor trackColor underlayColor overlayColor textDecorationColor"
	)
		.split(" ")
		.map((p) => p.toLowerCase()),
);
const NAMED_COLORS =
	/^(?:red|blue|green|black|white|gray|grey|yellow|orange|purple|pink|brown|cyan|magenta|transparent)$/i;

// Numeric forms: 12 · -8 · .5 · -.5 · 1. · 01 · 1e3 · -2e-2 · 0x10/0xFFE8A33D
const NUM_SRC = "-?(?:0x[0-9a-fA-F]+|(?:\\d+\\.?\\d*|\\.\\d+)(?:[eE][+-]?\\d+)?)";
const HEX_RUN = /#[0-9a-fA-F]{3,}\b/g;
const COLOR_FN = /\b(?:rgb|rgba|hsl|hsla)\s*\(/g;
const BARE_PROP_NUM_RE = new RegExp(`([A-Za-z]+)\\s*:\\s*(${NUM_SRC})\\b`, "g");
const QUOTED_PROP_NUM_RE = new RegExp(
	`(?:["']([A-Za-z]+)["'](?:\\s*\\])?|([A-Za-z]+))\\s*:\\s*(["']?)(${NUM_SRC})\\b\\3`,
	"g",
);
const QUOTED_PROP_NAMED_RE =
	/(?:["']([A-Za-z]+)["'](?:\s*\])?|([A-Za-z]+))\s*:\s*(["'])([A-Za-z]+)\3/g;
const JSX_ATTR_NUM_RE = new RegExp(`([A-Za-z]+)\\s*=\\s*\\{\\s*(${NUM_SRC})\\s*\\}`, "g");
const BRACKET_RE = /\[([^\]]*)\]/;
const BRACKET_RAW_SIMPLE_RE =
	/(#[0-9a-fA-F]{3,}|\b(?:rgb|rgba|hsl|hsla)\s*\(|-?(?:0x[0-9a-fA-F]+|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)(?:px|pt|rem|em|dp|vh|vw)\b|-?(?:0x[0-9a-fA-F]+|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)(?!%)\b)/;

const srcDir = path.join(root, "packages", "ui-native", "src");
if (!fs.existsSync(srcDir)) {
	r.add("packages/ui-native/src", "ui-native source directory missing (gate would pass vacuously)");
	console.log("scanned 0 source files, 0 string literals checked");
	r.finish("ui-native token-only styling verified");
}

function isLength(prop) {
	return prop != null && LENGTH_PROPS.has(prop.toLowerCase());
}
function isColor(prop) {
	return prop != null && COLOR_PROPS.has(prop.toLowerCase());
}

let filesScanned = 0;
let stringsChecked = 0;
if (fs.existsSync(srcDir)) {
	for (const file of walkSources(srcDir)) {
		const base = path.basename(file);
		if (/\.test\.|\.render\.test\./.test(base)) continue; // tests are not styling sources
		filesScanned += 1;
		const rel = path.relative(root, file);
		const src = fs.readFileSync(file, "utf8");
		const { code, strings } = classifySource(file);
		// Comments-masked, strings-visible channel (quoted keys / named-color values
		// need quote context; comments still can never fire).
		const chanChars = code.split("");
		for (const s of strings) {
			// strings.end indexes the CLOSING quote — restore it too, else quoted
			// keys split in two ("padding :  7) and quoted-key rules never match.
			for (let i = s.start; i <= s.end; i++) chanChars[i] = src[i];
		}
		const chan = chanChars.join("");

		// R2a: bare numeric literal on a length/color property (code channel).
		for (const m of code.matchAll(BARE_PROP_NUM_RE)) {
			const prop = m[1];
			const num = m[2];
			if (isColor(prop)) {
				r.add(
					rel,
					`raw numeric color value ${num} on color property '${prop}' — the 12 color tokens only`,
				);
			} else if (isLength(prop) && Number(num) !== 0) {
				r.add(
					rel,
					`raw length literal ${num} on length property '${prop}' — token spacing / platformConstants only (annotated token math uses identifiers)`,
				);
			}
		}

		// R2b: quoted/computed keys + named-color values (comments-masked, strings-visible).
		for (const m of chan.matchAll(QUOTED_PROP_NUM_RE)) {
			if (m[1] == null) continue; // unquoted key — already covered by the bare rule
			const prop = m[1];
			const num = m[4];
			if (isColor(prop)) {
				r.add(
					rel,
					`raw numeric color value ${num} on color property '${prop}' — the 12 color tokens only`,
				);
			} else if (isLength(prop) && Number(num) !== 0) {
				r.add(
					rel,
					`raw length literal ${num} on length property '${prop}' (quoted key) — token spacing / platformConstants only`,
				);
			}
		}
		for (const m of chan.matchAll(QUOTED_PROP_NAMED_RE)) {
			const prop = m[1] ?? m[2];
			const value = m[4];
			if (isColor(prop) && NAMED_COLORS.test(value)) {
				r.add(
					rel,
					`raw named color "${value}" on color property '${prop}' — the 12 color tokens only`,
				);
			}
		}

		// R2c: JSX attribute numeric values (height={56}, width={200}) — code channel.
		for (const m of code.matchAll(JSX_ATTR_NUM_RE)) {
			const prop = m[1];
			const num = m[2];
			if (isColor(prop)) {
				r.add(
					rel,
					`raw numeric color value ${num} on color attribute '${prop}' — the 12 color tokens only`,
				);
			} else if (isLength(prop) && Number(num) !== 0) {
				r.add(
					rel,
					`raw length literal ${num} on length attribute '${prop}' — token spacing / platformConstants only`,
				);
			}
		}

		for (const s of strings) {
			stringsChecked += 1;
			// R1: hex-like runs inside string literals (any length — overlong runs included).
			for (const h of s.content.matchAll(HEX_RUN)) {
				r.add(rel, `raw hex color literal "${h[0]}" in string literal — the 12 color tokens only`);
			}
			// R1b: color functions inside string literals.
			for (const f of s.content.matchAll(COLOR_FN)) {
				r.add(
					rel,
					`raw color function "${f[0].trimEnd()}" in string literal — the 12 color tokens only`,
				);
			}
			// R3: className arbitrary tokens with raw values.
			for (const token of s.content.split(/\s+/)) {
				const b = BRACKET_RE.exec(token);
				if (!b) continue;
				const inner = b[1];
				if (
					HXOF(inner, NAMED_COLORS) ||
					COLOR_FN_ONCE(inner) ||
					BRACKET_RAW_SIMPLE_RE.test(inner)
				) {
					r.add(rel, `raw value inside className arbitrary token "${token}" — token classes only`);
				}
			}
			// R2d: template interpolations bound to a prop slot, containing a raw numeral.
			if (s.quote === "`") {
				const tail = code.slice(Math.max(0, s.start - 64), s.start);
				const pm = /([A-Za-z]+)\s*:\s*$/.exec(tail);
				const prop = pm ? pm[1] : null;
				if (prop && (isLength(prop) || isColor(prop))) {
					for (const b of s.content.matchAll(/\$\{([^}]*)\}/g)) {
						for (const n of b[1].matchAll(new RegExp(`(?<![\\w$.])(${NUM_SRC})\\b`, "g"))) {
							r.add(
								rel,
								`raw literal ${n[1]} inside template interpolation bound to '${prop}' — token refs only`,
							);
						}
					}
				}
			}
		}
	}
	if (filesScanned === 0) {
		r.add("packages/ui-native/src", "no scannable source files (gate would pass vacuously)");
	}
}

function HXOF(inner, namedRe) {
	const v = inner.trim();
	return namedRe.test(v);
}
function COLOR_FN_ONCE(inner) {
	return /\b(?:rgb|rgba|hsl|hsla)\s*\(/.test(inner);
}

console.log(`scanned ${filesScanned} source files, ${stringsChecked} string literals checked`);
r.finish("ui-native token-only styling verified");
