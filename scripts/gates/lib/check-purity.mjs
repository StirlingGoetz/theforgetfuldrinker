// AC5 — packages/domain and packages/validation import NOTHING outside themselves
// (no npm deps, no cross-package imports, no relative escapes). AD-2/AD-6/AD-9 purity.
import fs from "node:fs";
import path from "node:path";
import { collectSpecifiers, makeReporter, walkSources } from "./scan.mjs";

const root = process.argv[2];
const r = makeReporter("purity");

let scanned = false;
for (const pkgName of ["domain", "validation"]) {
	const srcDir = path.join(root, "packages", pkgName, "src");
	if (!fs.existsSync(srcDir)) {
		r.add(
			`packages/${pkgName}/src`,
			"pure package source directory missing (purity must hold from the first commit)",
		);
		continue;
	}
	scanned = true;
	const pkgRoot = path.join(root, "packages", pkgName);
	for (const file of walkSources(srcDir)) {
		const rel = path.relative(root, file);
		for (const spec of collectSpecifiers(file)) {
			// node: builtins are the definition of plain-Node testability — allowed. Everything
			// else outside the package root is forbidden (npm deps, workspace packages, escapes).
			if (!spec.startsWith(".") && !spec.startsWith("node:")) {
				r.add(
					rel,
					`forbidden import "${spec}" — packages/${pkgName} imports nothing outside itself`,
				);
			} else {
				const resolved = path.resolve(path.dirname(file), spec);
				const inside = resolved === pkgRoot || resolved.startsWith(pkgRoot + path.sep);
				if (!inside)
					r.add(rel, `forbidden import "${spec}" — relative import escapes packages/${pkgName}`);
			}
		}
	}
}
if (!scanned)
	r.add(
		root,
		"neither packages/domain/src nor packages/validation/src exists — gate would pass vacuously",
	);

r.finish("domain and validation import nothing outside themselves");
