// AC1 — skeleton shape + exact foundation pins.
import fs from "node:fs";
import path from "node:path";
import { makeReporter, readJson } from "./scan.mjs";

const root = process.argv[2];
const r = makeReporter("shape");

const REQUIRED_PACKAGES = [
	"domain",
	"validation",
	"design-tokens",
	"ui-native",
	"config-typescript",
	"test-utils",
];

if (!root || !fs.existsSync(root)) {
	console.error(`VIOLATION: shape: ${root}: target root does not exist`);
	process.exit(1);
}

// Required directories
for (const pkg of REQUIRED_PACKAGES) {
	if (!fs.existsSync(path.join(root, "packages", pkg, "package.json"))) {
		r.add(`packages/${pkg}`, `required package missing (expected packages/${pkg})`);
	}
}
if (!fs.existsSync(path.join(root, "apps", "mobile", "package.json"))) {
	r.add("apps/mobile", "required app missing (expected apps/mobile)");
}

// Forbidden directories (AD-2)
if (fs.existsSync(path.join(root, "apps", "web")))
	r.add("apps/web", "forbidden directory exists (AD-2: apps/mobile only)");
if (fs.existsSync(path.join(root, "convex")))
	r.add("convex/", "forbidden directory exists (AD-2: no convex/)");

// No nested lockfiles (single root lockfile)
for (const group of ["apps", "packages"]) {
	const base = path.join(root, group);
	if (!fs.existsSync(base)) continue;
	for (const entry of fs.readdirSync(base)) {
		if (fs.existsSync(path.join(base, entry, "pnpm-lock.yaml"))) {
			r.add(
				path.join(group, entry, "pnpm-lock.yaml"),
				"nested lockfile — single root pnpm-lock.yaml only",
			);
		}
	}
}

// Exact pins
const rootManifestPath = path.join(root, "package.json");
if (!fs.existsSync(rootManifestPath)) {
	r.add("package.json", "root manifest missing");
} else {
	const m = readJson(rootManifestPath);
	const pins = [
		["packageManager", "pnpm@11.15.0"],
		["engines.node", "24.x"],
		["devDependencies.typescript", "7.0.2"],
		["devDependencies.drizzle-orm", "0.45.2"],
		["devDependencies.drizzle-kit", "0.31.10"],
	];
	for (const [key, expected] of pins) {
		const actual = key.split(".").reduce((o, k) => (o ? o[k] : undefined), m);
		if (actual !== expected) {
			r.add(
				"package.json",
				`"${key}" must be exactly "${expected}", found ${JSON.stringify(actual)}`,
			);
		}
	}
}

// Node version files on the 24 line
for (const f of [".nvmrc", ".node-version"]) {
	const p = path.join(root, f);
	if (!fs.existsSync(p)) {
		r.add(f, "Node version file missing (Node 24 Active LTS declaration)");
	} else {
		const first = fs.readFileSync(p, "utf8").trim().split(/\s+/)[0] ?? "";
		if (!first.startsWith("24")) r.add(f, `must declare Node 24 Active LTS, found "${first}"`);
	}
}

r.finish("skeleton shape + foundation pins verified");
