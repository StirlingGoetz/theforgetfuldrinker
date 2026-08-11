// AC2 — internal cross-package deps use workspace:* protocol only.
import { DEP_SECTIONS, makeReporter, workspacePackages } from "./scan.mjs";

const root = process.argv[2];
const r = makeReporter("protocol");

const pkgs = workspacePackages(root);
if (pkgs.length === 0) {
	r.add(
		root,
		"no workspace package.json found under apps/ or packages/ — gate would pass vacuously",
	);
	r.finish("");
}

const internalNames = new Set(pkgs.map((p) => p.name));

for (const pkg of pkgs) {
	for (const section of DEP_SECTIONS) {
		const deps = pkg.manifest[section] ?? {};
		for (const [dep, spec] of Object.entries(deps)) {
			if (spec.startsWith("workspace:")) {
				if (spec !== "workspace:*") {
					r.add(
						`${pkg.relDir}/package.json`,
						`workspace protocol of internal dep "${dep}" must be exactly "workspace:*", found "${spec}" (${section})`,
					);
				}
			} else if (internalNames.has(dep)) {
				r.add(
					`${pkg.relDir}/package.json`,
					`internal dep "${dep}" must use workspace:* protocol, found "${spec}" (${section})`,
				);
			}
		}
	}
}

r.finish("all internal deps use workspace:* protocol");
