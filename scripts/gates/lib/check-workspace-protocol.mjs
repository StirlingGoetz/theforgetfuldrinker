// AC2 — internal cross-package deps: workspace:* protocol only, exactly "workspace:*",
// must resolve to an existing workspace package. No file:/link:/portal: specs anywhere.

import path from "node:path";
import { DEP_SECTIONS, makeReporter, workspacePackages } from "./scan.mjs";

const root = path.resolve(process.argv[2] ?? ".");
const r = makeReporter("protocol");

const pkgs = workspacePackages(root);
for (const p of pkgs) {
	if (p.parseError) r.add(`${p.relDir}/package.json`, `unparseable manifest (${p.parseError})`);
}
if (r.violations.length > 0) r.finish("");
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
			if (typeof spec !== "string") {
				r.add(`${pkg.relDir}/package.json`, `dep "${dep}" has a non-string specifier (${section})`);
				continue;
			}
			if (/^(file|link|portal):/.test(spec)) {
				r.add(
					`${pkg.relDir}/package.json`,
					`local-path specifier "${spec}" on "${dep}" is forbidden — workspace:* only for internal code (${section})`,
				);
				continue;
			}
			if (spec.startsWith("workspace:")) {
				if (spec !== "workspace:*") {
					r.add(
						`${pkg.relDir}/package.json`,
						`workspace protocol of internal dep "${dep}" must be exactly "workspace:*", found "${spec}" (${section})`,
					);
				} else if (!internalNames.has(dep)) {
					r.add(
						`${pkg.relDir}/package.json`,
						`workspace:* dep "${dep}" does not resolve to any workspace package (${section})`,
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
