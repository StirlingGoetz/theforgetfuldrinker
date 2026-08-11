// AC5/AC6 — package consistency: uniform script names, @forgetfuldrinker/ naming,
// verified tsconfig extends chain INTO config-typescript (exact package identity +
// base-file existence, direct extends only), single root Biome config, no ESLint
// remnants ANYWHERE, root turbo.json wiring.
import fs from "node:fs";
import path from "node:path";
import { makeReporter, readJson, readJsonc, walkAllFiles, workspacePackages } from "./scan.mjs";

const root = path.resolve(process.argv[2] ?? ".");
const r = makeReporter("consistency");

const REQUIRED_SCRIPTS = ["lint", "typecheck", "test", "build"];
const EXTENDS_RE = /^@forgetfuldrinker\/config-typescript\/(.+)$/;

function checkExtendsChain(pkg) {
	const tsconfigPath = path.join(pkg.absDir, "tsconfig.json");
	const scope = "@forgetfuldrinker/config-typescript";
	if (!fs.existsSync(tsconfigPath)) {
		r.add(`${pkg.relDir}/tsconfig.json`, `tsconfig.json missing — must extend ${scope} base`);
		return;
	}
	let cfg;
	try {
		cfg = readJsonc(tsconfigPath);
	} catch (e) {
		r.add(
			`${pkg.relDir}/tsconfig.json`,
			`unparseable tsconfig (${e.message}) — must extend ${scope} base`,
		);
		return;
	}
	const list = Array.isArray(cfg.extends) ? cfg.extends : cfg.extends ? [cfg.extends] : [];
	let valid = false;
	for (const entry of list) {
		if (typeof entry !== "string") continue;
		const m = entry.match(EXTENDS_RE);
		if (m && fs.existsSync(path.join(root, "packages", "config-typescript", m[1]))) valid = true;
	}
	if (!valid) {
		r.add(
			`${pkg.relDir}/tsconfig.json`,
			`no valid direct extends of an existing ${scope} base (exact package + file required, e.g. "${scope}/base.json")`,
		);
	}
}

// Single-root helpers: recursive sweeps
function sweepRemnants() {
	for (const abs of walkAllFiles(root)) {
		const rel = path.relative(root, abs);
		// Planted-violation fixture trees are intentional and excluded from gate sweeps.
		if (rel.startsWith(`scripts/tests/fixtures/`)) continue;
		const base = path.basename(abs);
		if (
			/(^|\/)(biome\.json|biome\.jsonc)$/.test(rel) &&
			rel !== "biome.json" &&
			rel !== "biome.jsonc"
		) {
			r.add(rel, "nested biome.json — single root Biome config only");
		}
		if (/^\.eslintrc/.test(base) || /^eslint\.config\./.test(base)) {
			r.add(rel, "ESLint config found — Biome is the single linting stack");
		}
	}
}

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

for (const pkg of pkgs) {
	if (!pkg.manifest) continue;
	const isApp = pkg.relDir.startsWith("apps/");
	const dirName = path.basename(pkg.absDir);

	if (isApp) {
		if (pkg.manifest.name !== "mobile") {
			r.add(
				`${pkg.relDir}/package.json`,
				`app package name must be "mobile", found ${JSON.stringify(pkg.manifest.name)}`,
			);
		}
	} else if (pkg.manifest.name !== `@forgetfuldrinker/${dirName}`) {
		r.add(
			`${pkg.relDir}/package.json`,
			`package name must be "@forgetfuldrinker/${dirName}", found ${JSON.stringify(pkg.manifest.name)}`,
		);
	}

	const scripts = pkg.manifest.scripts ?? {};
	if (dirName === "config-typescript" && !isApp) {
		if (!scripts.lint)
			r.add(
				`${pkg.relDir}/package.json`,
				`missing script "lint" (config-typescript: other scripts not applicable)`,
			);
	} else {
		for (const s of REQUIRED_SCRIPTS) {
			if (!scripts[s])
				r.add(`${pkg.relDir}/package.json`, `missing script "${s}" (uniform script names)`);
		}
	}

	if (dirName !== "config-typescript" || isApp) checkExtendsChain(pkg);
}

if (!fs.existsSync(path.join(root, "biome.json")))
	r.add("biome.json", "single root Biome config missing");
sweepRemnants();

const turboPath = path.join(root, "turbo.json");
if (!fs.existsSync(turboPath)) {
	r.add("turbo.json", "root Turborepo pipeline config missing");
} else {
	let turbo = null;
	try {
		turbo = readJson(turboPath);
	} catch (e) {
		r.add("turbo.json", `unparseable turbo.json (${e.message})`);
	}
	if (turbo) {
		const tasks = turbo.tasks ?? turbo.pipeline ?? {};
		for (const t of ["build", "lint", "typecheck", "test"]) {
			if (!tasks[t]) r.add("turbo.json", `task "${t}" missing from Turborepo pipeline`);
		}
		const build = tasks.build ?? {};
		if (!(build.dependsOn ?? []).includes("^build"))
			r.add("turbo.json", 'task "build" must declare explicit dependency "^build"');
		if (!Array.isArray(build.outputs) || build.outputs.length === 0)
			r.add("turbo.json", 'task "build" must declare cache outputs (caching)');
	}
}

r.finish(
	"package scripts, naming, tsconfig chain, single Biome config and turbo pipeline verified",
);
