// AC1 — skeleton shape + exact foundation pins.
// Shape: exact package set, apps/ allowlist (mobile only), no convex/, one root
// application lockfile plus exact isolated tooling locks, Node 24 files.
import fs from "node:fs";
import path from "node:path";
import { makeReporter, readJson, walkAllFiles } from "./scan.mjs";

const root = path.resolve(process.argv[2] ?? ".");
const r = makeReporter("shape");

const REQUIRED_PACKAGES = [
	"domain",
	"validation",
	"design-tokens",
	"ui-native",
	"config-typescript",
	"test-utils",
];
const LOCKFILE_NAMES = new Set(["pnpm-lock.yaml", "yarn.lock", "package-lock.json"]);
const ALLOWED_NONROOT_LOCKFILES = new Set([
	".devcontainer/tools/pnpm-lock.yaml",
	".opencode/package-lock.json",
]);
const TOOLING_MANIFEST_BY_LOCKFILE = new Map([
	[".devcontainer/tools/pnpm-lock.yaml", ".devcontainer/tools/package.json"],
	[".opencode/package-lock.json", ".opencode/package.json"],
]);

if (!fs.existsSync(root)) {
	console.error(`VIOLATION: shape: ${root}: target root does not exist`);
	process.exit(1);
}

// Required package dirs + apps/mobile
for (const pkg of REQUIRED_PACKAGES) {
	if (!fs.existsSync(path.join(root, "packages", pkg, "package.json"))) {
		r.add(`packages/${pkg}`, `required package missing (expected packages/${pkg})`);
	}
}
if (!fs.existsSync(path.join(root, "apps", "mobile", "package.json"))) {
	r.add("apps/mobile", "required app missing (expected apps/mobile)");
}

// apps/ allowlist: mobile is the ONLY app (AD-2). Forbid convex/ at root.
const appsDir = path.join(root, "apps");
if (fs.existsSync(appsDir)) {
	for (const entry of fs.readdirSync(appsDir)) {
		if (entry !== "mobile")
			r.add(
				`apps/${entry}`,
				"unexpected app directory (AD-2: apps/mobile only — no apps/web, no others)",
			);
	}
}
if (fs.existsSync(path.join(root, "convex")))
	r.add("convex/", "forbidden directory exists (AD-2: no convex/)");

// The application workspace has one root lockfile. Only these exact isolated tooling locks are separate.
if (!fs.existsSync(path.join(root, "pnpm-lock.yaml"))) {
	r.add("pnpm-lock.yaml", "root application lockfile missing");
}
for (const abs of walkAllFiles(root)) {
	const rel = path.relative(root, abs).split(path.sep).join("/");
	// Planted-violation fixture trees are intentional and excluded from gate sweeps.
	if (rel.startsWith(`scripts/tests/fixtures/`)) continue;
	const base = path.basename(abs);
	const toolingManifest = TOOLING_MANIFEST_BY_LOCKFILE.get(rel);
	const isOwnedToolingLock =
		ALLOWED_NONROOT_LOCKFILES.has(rel) &&
		toolingManifest !== undefined &&
		fs.existsSync(path.join(root, toolingManifest));
	if (
		LOCKFILE_NAMES.has(base) &&
		rel !== "pnpm-lock.yaml" &&
		!isOwnedToolingLock
	) {
		r.add(rel, "non-root lockfile is not an exact manifest-backed tooling lock");
	}
}

// Exact pins
const rootManifestPath = path.join(root, "package.json");
if (!fs.existsSync(rootManifestPath)) {
	r.add("package.json", "root manifest missing");
} else {
	let m = null;
	try {
		m = readJson(rootManifestPath);
	} catch (e) {
		r.add("package.json", `unparseable manifest (${e.message})`);
	}
	if (m) {
		const pins = [
			["packageManager", "pnpm@11.27.1+sha512.a81d4c21b9b09a4b0aebf90ef5e527d4262bdda322d26082978cb549023ac6d9cafc98b19fffaa5c71db438a65f70224edb78d7311187861ff96480d1cdca23c"],
			["engines.node", "24.x"],
			["devDependencies.@types/node", "26.6.2"],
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
}

// Node version files on the 24 line (tolerate nvm's canonical leading "v")
for (const f of [".nvmrc", ".node-version"]) {
	const p = path.join(root, f);
	if (!fs.existsSync(p)) {
		r.add(f, "Node version file missing (Node 24 Active LTS declaration)");
	} else {
		const first = (fs.readFileSync(p, "utf8").trim().split(/\s+/)[0] ?? "").replace(/^v/, "");
		if (!first.startsWith("24")) r.add(f, `must declare Node 24 Active LTS, found "${first}"`);
	}
}

r.finish("skeleton shape + foundation pins verified");
