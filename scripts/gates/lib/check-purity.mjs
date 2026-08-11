// AC5 — packages/domain and packages/validation import NOTHING outside themselves
// (no npm deps, no cross-package imports, no relative escapes, no absolute paths).
// Whole package scanned (tools/scripts can't hide deps outside src/); node: builtins
// allowed — they are the definition of plain-Node testability (decision record:
// story 1.2 + docs/monorepo.md).
import fs from "node:fs";
import path from "node:path";
import { collectSpecifiers, makeReporter, walkSources } from "./scan.mjs";

const root = path.resolve(process.argv[2] ?? ".");
const r = makeReporter("purity");

for (const pkgName of ["domain", "validation"]) {
	const pkgRoot = path.join(root, "packages", pkgName);
	const srcDir = path.join(pkgRoot, "src");
	if (!fs.existsSync(srcDir)) {
		r.add(
			`packages/${pkgName}/src`,
			"pure package source directory missing (purity must hold from the first commit)",
		);
		continue;
	}
	let filesScanned = 0;
	for (const file of walkSources(pkgRoot)) {
		filesScanned += 1;
		const rel = path.relative(root, file);
		for (const spec of collectSpecifiers(file)) {
			if (spec.startsWith("node:")) continue; // plain-Node builtins: allowed
			if (!spec.startsWith(".")) {
				r.add(
					rel,
					`forbidden import "${spec}" — packages/${pkgName} imports nothing outside itself`,
				);
				continue;
			}
			const resolved = path.resolve(path.dirname(file), spec);
			const inside = resolved === pkgRoot || resolved.startsWith(pkgRoot + path.sep);
			if (!inside)
				r.add(rel, `forbidden import "${spec}" — relative import escapes packages/${pkgName}`);
		}
	}
	if (filesScanned === 0) {
		r.add(`packages/${pkgName}`, "no source files found in package — gate would pass vacuously");
	}
}

r.finish("domain and validation import nothing outside themselves");
