// AC5 (+ Story 2.1 AC1) — packages/domain, packages/validation and packages/design-tokens stay plain-Node testable:
// intra-package relative imports + node: builtins allowed (founder-ratified AA-4
// carve-out, 2026-08-11); npm packages DECLARED in the scanned package's own
// package.json `dependencies` allowed — exact match or subpath (founder-ratified
// correct-course narrowing for zod-in-validation, 2026-08-15; decision record:
// docs/decisions/dr-2026-08-14-zod-in-validation-purity-narrowing-DRAFT.md).
// Still banned: Expo / React Native imports (even if declared), undeclared npm
// packages (incl. devDependencies), cross-package imports, relative escapes,
// absolute paths. A missing package.json declares nothing (strictest reading —
// keeps planted fixture trees honest). Whole package scanned (tools/scripts can't
// hide deps outside src/); vacuity guard: ≥1 source file required.
import fs from "node:fs";
import path from "node:path";
import { collectSpecifiers, makeReporter, walkSources } from "./scan.mjs";

const root = path.resolve(process.argv[2] ?? ".");
const r = makeReporter("purity");

// Expo/RN class is categorically banned in plain-Node packages — declaration does
// NOT excuse it (ratified DR: these packages must stay runnable under plain Node).
const ALWAYS_BANNED = ["expo", "@expo/", "react-native", "@react-native/"];
const matchesClass = (spec, cls) =>
	spec === cls || spec.startsWith(`${cls}/`) || (!cls.endsWith("/") && spec.startsWith(`${cls}-`));

function declaredDeps(pkgRoot) {
	try {
		const parsed = JSON.parse(fs.readFileSync(path.join(pkgRoot, "package.json"), "utf8"));
		const deps = parsed?.dependencies;
		return deps && typeof deps === "object" && deps !== null ? Object.keys(deps) : [];
	} catch {
		return []; // no (or unreadable) package.json → nothing declared
	}
}

// Scanned set (additive, Story 2.1 AC1): design-tokens is framework-neutral and
// plain-Node testable alongside domain/validation — same rules, zero deps by design.
for (const pkgName of ["domain", "validation", "design-tokens"]) {
	const pkgRoot = path.join(root, "packages", pkgName);
	const srcDir = path.join(pkgRoot, "src");
	if (!fs.existsSync(srcDir)) {
		r.add(
			`packages/${pkgName}/src`,
			"pure package source directory missing (purity must hold from the first commit)",
		);
		continue;
	}
	const declared = declaredDeps(pkgRoot);
	let filesScanned = 0;
	let srcFilesScanned = 0;
	for (const file of walkSources(pkgRoot)) {
		filesScanned += 1;
		if (file.startsWith(srcDir + path.sep) || file === srcDir) srcFilesScanned += 1;
		const rel = path.relative(root, file);
		for (const spec of collectSpecifiers(file)) {
			if (spec.startsWith("node:")) continue; // plain-Node builtins: allowed
			if (!spec.startsWith(".")) {
				if (ALWAYS_BANNED.some((cls) => matchesClass(spec, cls))) {
					r.add(
						rel,
						`forbidden import "${spec}" — Expo/React Native is categorically banned in packages/${pkgName} (plain-Node testability)`,
					);
					continue;
				}
				if (declared.some((dep) => spec === dep || spec.startsWith(`${dep}/`))) continue;
				r.add(
					rel,
					`forbidden import "${spec}" — not declared in packages/${pkgName}/package.json dependencies (devDependencies do not count)`,
				);
				continue;
			}
			const resolved = path.resolve(path.dirname(file), spec);
			const inside = resolved === pkgRoot || resolved.startsWith(pkgRoot + path.sep);
			if (!inside)
				r.add(rel, `forbidden import "${spec}" — relative import escapes packages/${pkgName}`);
		}
	}
	// Vacuity is judged on the package's own src tree (EC-12): a package whose
	// src/ exists but carries no sources is unacceptable even if auxiliary files
	// (configs) elsewhere keep the whole-package count non-zero.
	if (srcFilesScanned === 0) {
		r.add(
			`packages/${pkgName}/src`,
			`no source files found in packages/${pkgName}/src — gate would pass vacuously (${filesScanned} non-src files do not count)`,
		);
	}
}

r.finish(
	"domain/validation/design-tokens purity: node: + declared deps only, Expo/RN banned, no escapes",
);
