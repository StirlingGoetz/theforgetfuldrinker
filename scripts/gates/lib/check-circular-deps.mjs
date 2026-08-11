// AC3 — no circular dependencies between workspace packages (names the cycle).
import { DEP_SECTIONS, makeReporter, workspacePackages } from "./scan.mjs";

const root = process.argv[2];
const r = makeReporter("circular-deps");

const pkgs = workspacePackages(root);
if (pkgs.length === 0) {
	r.add(
		root,
		"no workspace package.json found under apps/ or packages/ — gate would pass vacuously",
	);
	r.finish("");
}

const internalNames = new Set(pkgs.map((p) => p.name));
const graph = new Map(); // name -> internal dep names
for (const pkg of pkgs) {
	const edges = new Set();
	for (const section of DEP_SECTIONS) {
		const deps = pkg.manifest[section] ?? {};
		for (const [dep, spec] of Object.entries(deps)) {
			if (spec.startsWith("workspace:") && internalNames.has(dep)) edges.add(dep);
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

r.finish("workspace dependency graph is acyclic");
