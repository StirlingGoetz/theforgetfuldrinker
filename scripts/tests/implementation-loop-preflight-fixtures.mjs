// Shared fixture helpers for the preflight validator suites.
// Split out of the former single implementation-loop-preflight.test.mjs so each
// subject suite (hierarchy, catalog, readiness) stays reviewable and can share
// the tracked-config fixtures without re-reading or re-parsing them.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
	CONCRETE_ROUTES,
	CONTRACT_FILES,
	NATIVE_LAYER,
	REQUIRED_SKILLS,
	TASK_MODELS,
} from "../implementation-loop-preflight.mjs";

export const root = fileURLToPath(new URL("../../", import.meta.url));
export const config = JSON.parse(fs.readFileSync(path.join(root, "opencode.json"), "utf8"));
export const nativeConfig = JSON.parse(fs.readFileSync(path.join(root, NATIVE_LAYER), "utf8"));
export const codexConfig = fs.readFileSync(path.join(root, ".codex/config.toml"), "utf8");
export const copy = (value) => JSON.parse(JSON.stringify(value));
// Every active native binding is a provider-owned alias. `TASK_MODELS` retains
// legacy-root identity for leaf compatibility, while the route table adds the
// two orchestrators; their native alias selections are the catalog requirement.
export const REQUIRED_ROUTES = [...new Set(Object.values(TASK_MODELS))];
export const CONCRETE_CATALOG_ROUTES = [
	...new Set(Object.values(CONCRETE_ROUTES).map((route) => route.nativeModel)),
];
export const versionFor = (tool) =>
	({
		node: "v24.18.0",
		pnpm: "11.15.0",
		codex: "codex-cli 0.159.2",
		opencode: "1.18.33",
		git: "git version 2.47.0",
		bash: "GNU bash, version 5.2.15",
		timeout: "timeout (GNU coreutils) 9.1",
		gh: "gh version 2.74.0",
	})[tool];

export function fixture(t, catalogLines = CONCRETE_CATALOG_ROUTES) {
	const directory = fs.mkdtempSync(path.join(os.tmpdir(), "015-loop-preflight-"));
	t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
	const repo = path.join(directory, "repo");
	const common = path.join(repo, ".git");
	fs.mkdirSync(common, { recursive: true });
	fs.writeFileSync(path.join(common, "index"), "index");
	for (const file of new Set(CONTRACT_FILES)) {
		const target = path.join(repo, file);
		fs.mkdirSync(path.dirname(target), { recursive: true });
		fs.writeFileSync(
			target,
			file === "opencode.json" ? JSON.stringify(config) : "fixture",
		);
	}
	fs.writeFileSync(path.join(repo, NATIVE_LAYER), JSON.stringify(nativeConfig));
	fs.writeFileSync(
		path.join(repo, ".codex/config.toml"),
		fs.readFileSync(path.join(root, ".codex/config.toml"), "utf8"),
	);
	fs.writeFileSync(
		path.join(repo, ".devcontainer/Dockerfile"),
		"ARG NODE_VERSION=24.18.0\nARG PNPM_VERSION=11.15.0\nARG CODEX_VERSION=0.159.2\nARG OPENCODE_VERSION=1.18.33\n",
	);
	for (const skill of REQUIRED_SKILLS) {
		const target = path.join(repo, ".agents/skills", skill, "SKILL.md");
		fs.mkdirSync(path.dirname(target), { recursive: true });
		fs.writeFileSync(target, `${skill} fixture`);
	}
	for (const file of [
		"_bmad/method/scripts/tickets.py",
		".agents/skills/bmod-method/scripts/tickets.py",
		"_bmad/scripts/resolve_config.py",
		".agents/skills/bmad/scripts/resolve_config.py",
	]) {
		fs.mkdirSync(path.dirname(path.join(repo, file)), { recursive: true });
		fs.writeFileSync(path.join(repo, file), "# fixture");
	}
	const calls = [];
	const runner = (command, args) => {
		calls.push([command, ...args]);
		if (command === "git" && args[0] === "rev-parse") {
			const stdout = args.includes("--show-toplevel")
				? repo
				: args.includes("--git-common-dir")
					? common
					: path.join(common, "index");
			return { status: 0, stdout: `${stdout}\n` };
		}
		if (args[0] === "--check") return { status: 0, stdout: "" };
		if (command === "opencode" && args[0] === "models" && args[1] === "--standalone")
			return { status: 0, stdout: catalogLines.join("\n") };
		// The unsupported legacy positional provider filter must never be used.
		if (command === "opencode" && args[0] === "models")
			return { status: 1, stdout: "" };
		return { status: 0, stdout: versionFor(command) };
	};
	return { directory, repo, common, calls, runner };
}
