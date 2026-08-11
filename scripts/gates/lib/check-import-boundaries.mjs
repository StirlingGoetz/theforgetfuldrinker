// AC4 — public-entry-point imports only: no deep subpath imports into @forgetfuldrinker/*
// packages, no relative imports escaping the importing package's root.
import path from "node:path";
import { collectSpecifiers, makeReporter, walkSources, workspacePackages } from "./scan.mjs";

const root = process.argv[2];
const r = makeReporter("import-boundaries");

const pkgs = workspacePackages(root);
if (pkgs.length === 0) {
	r.add(
		root,
		"no workspace package.json found under apps/ or packages/ — gate would pass vacuously",
	);
	r.finish("");
}

let filesScanned = 0;
for (const pkg of pkgs) {
	// Containment is judged by path.resolve comparisons.
	for (const file of walkSources(pkg.absDir)) {
		filesScanned += 1;
		for (const spec of collectSpecifiers(file)) {
			const rel = path.relative(root, file);
			const deep = /^@forgetfuldrinker\/[^/]+\/.+/.test(spec);
			if (deep) {
				r.add(
					rel,
					`deep cross-package import "${spec}" — public entry point only (@forgetfuldrinker/<pkg>)`,
				);
				continue;
			}
			if (spec.startsWith(".")) {
				const resolved = path.resolve(path.dirname(file), spec);
				const inside = resolved === pkg.absDir || resolved.startsWith(pkg.absDir + path.sep);
				if (!inside) r.add(rel, `relative import escapes package root: "${spec}"`);
			}
		}
	}
}

if (filesScanned === 0)
	r.add(root, "no source files found in any workspace package — gate would pass vacuously");
r.finish("all cross-package imports use public entry points");
