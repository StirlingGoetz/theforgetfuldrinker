// AC5/AC6 — package consistency: uniform script names, @forgetfuldrinker/ naming,
// config-typescript extends chain, single root Biome config, root turbo.json wiring.
import fs from "node:fs";
import path from "node:path";
import { makeReporter, readJson, readJsonc, workspacePackages } from "./scan.mjs";

const root = process.argv[2];
const r = makeReporter("consistency");

const REQUIRED_SCRIPTS = ["lint", "typecheck", "test", "build"];

function hasExtendsThroughConfigTypeScript(tsconfigPath) {
	if (!fs.existsSync(tsconfigPath)) return "missing";
	let cfg;
	try {
		cfg = readJsonc(tsconfigPath);
	} catch {
		return "unparseable";
	}
	const list = Array.isArray(cfg.extends) ? cfg.extends : cfg.extends ? [cfg.extends] : [];
	return list.some(
		(e) => typeof e === "string" && e.includes("@forgetfuldrinker/config-typescript"),
	)
		? "ok"
		: "absent";
}

const pkgs = workspacePackages(root);
if (pkgs.length === 0) {
	r.add(
		root,
		"no workspace package.json found under apps/ or packages/ — gate would pass vacuously",
	);
	r.finish("");
}

for (const pkg of pkgs) {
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
	if (dirName === "config-typescript") {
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

	if (dirName !== "config-typescript") {
		const state = hasExtendsThroughConfigTypeScript(path.join(pkg.absDir, "tsconfig.json"));
		if (state !== "ok") {
			r.add(
				`${pkg.relDir}/tsconfig.json`,
				state === "missing"
					? "tsconfig.json missing — must extend @forgetfuldrinker/config-typescript base"
					: "extends chain does not include @forgetfuldrinker/config-typescript base",
			);
		}
	}
}

// Single root Biome config
if (!fs.existsSync(path.join(root, "biome.json")))
	r.add("biome.json", "single root Biome config missing");
for (const group of ["apps", "packages"]) {
	const base = path.join(root, group);
	if (!fs.existsSync(base)) continue;
	for (const entry of fs.readdirSync(base)) {
		for (const name of ["biome.json", "biome.jsonc"]) {
			if (fs.existsSync(path.join(base, entry, name))) {
				r.add(path.join(group, entry, name), "nested biome.json — single root Biome config only");
			}
		}
	}
}

// No ESLint remnants (single linting stack: Biome)
for (const name of [
	".eslintrc",
	".eslintrc.json",
	".eslintrc.js",
	"eslint.config.js",
	"eslint.config.mjs",
]) {
	for (const group of ["apps", "packages"]) {
		const base = path.join(root, group);
		if (!fs.existsSync(base)) continue;
		for (const entry of fs.readdirSync(base)) {
			if (fs.existsSync(path.join(base, entry, name))) {
				r.add(
					path.join(group, entry, name),
					"ESLint config found — Biome is the single linting stack",
				);
			}
		}
	}
}

// Root turbo.json wiring (explicit task deps + caches)
const turboPath = path.join(root, "turbo.json");
if (!fs.existsSync(turboPath)) {
	r.add("turbo.json", "root Turborepo pipeline config missing");
} else {
	const turbo = readJson(turboPath);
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

r.finish(
	"package scripts, naming, tsconfig chain, single Biome config and turbo pipeline verified",
);
