// AC3 — no circular dependencies between workspace packages (names the cycle).
// Also rejects duplicate package names (they silently collapse the dep graph).

import path from "node:path";
import { DEP_SECTIONS, makeReporter, workspacePackages } from "./scan.mjs";

const root = path.resolve(process.argv[2] ?? ".");
const r = makeReporter("circular-deps");

const pkgs = workspacePackages(root);
for (const p of pkgs) {
	if (p.parseError) r.add(`${p.relDir}/package.json`, `unparseable manifest (${p.parseError})`);
}
if (r.violations.length === 0 && pkgs.length === 0) {
	r.add(
		root,
		"no workspace package.json found under apps/ or packages/ — gate would pass vacuously",
	);
}

const byName = new Map();
for (const pkg of pkgs) {
	if (!pkg.manifest || !pkg.name) continue;
	if (byName.has(pkg.name)) {
		r.add(
			pkg.relDir,
			`duplicate workspace package name "${pkg.name}" (also at ${byName.get(pkg.name).relDir}) — names must be unique`,
		);
	} else {
		byName.set(pkg.name, pkg);
	}
}

const graph = new Map(); // name -> internal dep names
for (const pkg of pkgs) {
	if (!pkg.manifest || !pkg.name) continue;
	const edges = new Set();
	for (const section of DEP_SECTIONS) {
		const deps = pkg.manifest[section] ?? {};
		for (const [dep, spec] of Object.entries(deps)) {
			if (typeof spec === "string" && spec.startsWith("workspace:") && byName.has(dep))
				edges.add(dep);
		}
	}
	graph.set(pkg.name, [...edges]);
}

// DFS over the internal graph; every back edge yields one cycle (deduped by canonical rotation).
const inStack = new Map(); // name -> stack index, or -1 once fully explored
const seenCycles = new Set();

function canonicalRotation(cycle) {
	const rots = cycle.map((_, i) => [...cycle.slice(i), ...cycle.slice(0, i)].join("->"));
	return rots.sort()[0];
}

function dfs(node, stack) {
	inStack.set(node, stack.length - 1);
	for (const next of graph.get(node) ?? []) {
		const pos = inStack.get(next);
		if (pos === -1) continue; // already fully explored
		if (pos === undefined) {
			dfs(next, [...stack, next]);
			continue;
		}
		const cycle = stack.slice(pos);
		const key = canonicalRotation(cycle);
		if (!seenCycles.has(key)) {
			seenCycles.add(key);
			r.add("dependency-graph", `cycle: ${[...cycle, cycle[0]].join(" -> ")}`);
		}
	}
	inStack.set(node, -1);
}

for (const name of graph.keys()) {
	if (!inStack.has(name)) dfs(name, [name]);
}

r.finish("workspace dependency graph is acyclic and names unique");
