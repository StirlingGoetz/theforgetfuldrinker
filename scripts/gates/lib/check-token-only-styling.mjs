// AC2 — Story 2.1 token-only styling: packages/ui-native/src sources contain no raw
// color/length values.
//
// Violations (each prints a VIOLATION line naming file + offending value):
//   1. Raw hex color literal inside ANY string literal (StyleSheet values,
//      className strings, template bodies) — colors come from the 12 tokens only.
//      (Comments are masked by the scorer tokenizer — prose never fires.)
//   2. Raw numeric literal bound to a length-style property (padding*, margin*,
//      width/height, gap, borderWidth, borderRadius, fontSize, lineHeight,
//      letterSpacing, translate*, …). Allowed numbers: exactly 0 (space-zero
//      flush semantics) and non-length props (flex*, opacity, zIndex, …).
//      Everything else must be token identifiers or platformConstants — optical
//      adjustments appear only as annotated token math (identifier arithmetic).
//   3. className arbitrary values carrying raw color or length units
//      (bg-[#E8A33D], p-[13px], w-[10rem], …) — only token classes.
//
// platform-constants module discipline: the raw dp/pt constants live in
// packages/design-tokens (platformConstants) and are consumed by identifier —
// this gate never needs an exemption because identifiers are always legal.
// Invariants shared with every gate: optional [target-root]; non-zero exit;
// non-vacuous (zero scanned source files is itself a violation that names the
// emptiness); counters always printed.
import fs from "node:fs";
import path from "node:path";
import { classifySource, makeReporter, walkSources } from "./scan.mjs";

const root = path.resolve(process.argv[2] ?? ".");
const r = makeReporter("token-only-styling");

const LENGTH_PROPS = new Set([
	"width", "height", "minWidth", "minHeight", "maxWidth", "maxHeight",
	"padding", "paddingTop", "paddingRight", "paddingBottom", "paddingLeft",
	"paddingHorizontal", "paddingVertical", "paddingStart", "paddingEnd",
	"margin", "marginTop", "marginRight", "marginBottom", "marginLeft",
	"marginHorizontal", "marginVertical", "marginStart", "marginEnd",
	"top", "bottom", "left", "right", "start", "end",
	"gap", "rowGap", "columnGap",
	"borderWidth", "borderTopWidth", "borderRightWidth", "borderBottomWidth", "borderLeftWidth",
	"borderRadius", "borderTopLeftRadius", "borderTopRightRadius",
	"borderBottomLeftRadius", "borderBottomRightRadius",
	"fontSize", "lineHeight", "letterSpacing", "translateX", "translateY",
]);

const HEX_RE = /#[0-9a-fA-F]{3,8}\b/;
const HEX_GLOBAL = /#[0-9a-fA-F]{3,8}\b/g;
const NUM_PROP_RE = /([A-Za-z]+)\s*:\s*(-?\d+(?:\.\d+)?)\b/g;
const BRACKET_RE = /\[([^\]]*)\]/;
const BRACKET_RAW_RE = /(#[0-9a-fA-F]{3,8})|(-?\d+(?:\.\d+)?)(px|pt|rem|em|dp)/;

const srcDir = path.join(root, "packages", "ui-native", "src");
if (!fs.existsSync(srcDir)) {
	r.add("packages/ui-native/src", "ui-native source directory missing (gate would pass vacuously)");
	console.log("scanned 0 source files, 0 string literals checked");
	r.finish("ui-native token-only styling verified");
}

let filesScanned = 0;
let stringsChecked = 0;
if (fs.existsSync(srcDir)) {
	for (const file of walkSources(srcDir)) {
		const base = path.basename(file);
		if (/\.test\.|\.render\.test\./.test(base)) continue; // tests are not styling sources
		filesScanned += 1;
		const rel = path.relative(root, file);
		const { code, strings } = classifySource(file);

		// Rule 2: raw numeric literal on a length property (code channel —
		// comments and string contents are already masked).
		for (const m of code.matchAll(NUM_PROP_RE)) {
			const prop = m[1];
			const num = m[2];
			if (!LENGTH_PROPS.has(prop)) continue;
			if (Number(num) === 0) continue; // space-zero flush is legal
			r.add(rel, `raw length literal ${num} on length property '${prop}' — token spacing / platformConstants only (annotated token math uses identifiers)`);
		}

		// Rules 1 + 3: string-literal channel (className strings, style values).
		for (const s of strings) {
			stringsChecked += 1;
			for (const h of s.content.matchAll(HEX_GLOBAL)) {
				r.add(rel, `raw hex color literal "${h[0]}" in string literal — the 12 color tokens only`);
			}
			for (const token of s.content.split(/\s+/)) {
				const b = BRACKET_RE.exec(token);
				if (b && BRACKET_RAW_RE.test(b[1])) {
					r.add(rel, `raw value inside className arbitrary token "${token}" — token classes only`);
				}
			}
		}
	}
	if (filesScanned === 0) {
		r.add("packages/ui-native/src", "no scannable source files (gate would pass vacuously)");
	}
}

console.log(`scanned ${filesScanned} source files, ${stringsChecked} string literals checked`);
r.finish("ui-native token-only styling verified");
