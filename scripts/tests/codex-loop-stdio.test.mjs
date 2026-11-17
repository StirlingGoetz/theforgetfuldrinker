import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { inspectCodexLoopStdio } from "../dev/codex-loop-stdio.mjs";

const cwd = resolve(fileURLToPath(new URL("../../", import.meta.url)));
const selected = ["gpt-6.1-sol", "gpt-6.1-terra", "gpt-6-luna", "gpt-6-astra"];
const models = [...selected, "gpt-6-sol"].map((slug) => ({
	slug,
	display_name: slug,
	base_instructions: "synthetic instructions",
	visibility: "list",
	supported_in_api: true,
	shell_type: "unified_exec",
	priority: 0,
	support_verbosity: true,
	experimental_supported_tools: [],
	truncation_policy: { mode: "tokens", limit: 100 },
	supported_reasoning_levels: [{ effort: "high", description: "High" }],
	multi_agent_version: "v2",
}));
const catalogJson = JSON.stringify({ models });
const modelListJson = JSON.stringify({ data: models.map(({ slug }) => ({
	id: slug,
	model: slug,
	multiAgentVersion: "v2",
	supportedReasoningEfforts: [{ reasoningEffort: "high", description: "High" }],
})), nextCursor: null });
const hash = (data) => createHash("sha256").update(data).digest("hex");

async function fixture(t, mutation = "", configMutation = "", startup = "") {
	const scratch = await mkdtemp(join(tmpdir(), "project-015-stdio-test-"));
	t.after(() => rm(scratch, { recursive: true, force: true }));
	const executable = join(scratch, "native-fixture");
	const receipt = join(scratch, "receipt.json");
	const source = "#!" + process.execPath + "\n" + String.raw`
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createInterface } = require("node:readline");
const args = process.argv.slice(2);
assert.equal(args.length, 4);
assert.equal(args[0], "-c");
assert.match(args[1], /^model_catalog_json=/);
assert.deepEqual(args.slice(2), ["app-server", "--stdio"]);
const selector = JSON.parse(args[1].slice("model_catalog_json=".length));
assert.equal(fs.statSync(selector).mode & 0o777, 0o600);
assert.equal(fs.statSync(path.dirname(selector)).mode & 0o777, 0o700);
assert.equal(process.cwd(), EXPECTED_CWD);
const typed = JSON.parse(fs.readFileSync(selector, "utf8"));
assert.deepEqual(typed.models.map(row => row.multi_agent_version), ["v1", "v1", "v1", "v1", "v2"]);
STARTUP
const receipt = RECEIPT;
fs.writeFileSync(receipt + ".pending", JSON.stringify({ selector, pid: process.pid }));
fs.renameSync(receipt + ".pending", receipt);
const name = { type: "project", dotCodexFolder: path.join(process.cwd(), ".codex") };
const config = {
	config: { agents: { max_depth: 2, max_concurrent_threads_per_session: 3 }, model_catalog_json: selector },
	origins: {
		"agents.max_depth": { name },
		"agents.max_concurrent_threads_per_session": { name },
		model_catalog_json: { name: { type: "sessionFlags" } },
	},
};
CONFIG_MUTATION
const list = { data: typed.models.map(row => ({
	id: row.slug,
	model: row.slug,
	multiAgentVersion: row.multi_agent_version,
	supportedReasoningEfforts: [{ reasoningEffort: "high", description: "High" }],
})) };
let index = 0;
const steps = ["initialize", "initialized", "config/read", "model/list"];
const messages = createInterface({ input: process.stdin });
messages.on("line", (line) => {
	const request = JSON.parse(line);
	assert.equal(request.method, steps[index++]);
	if (request.method === "initialized") {
		assert.deepEqual(request, { method: "initialized" });
		return;
	}
	assert.equal(request.id, index === 1 ? 1 : index - 1);
	if (request.method === "config/read") assert.deepEqual(request.params, { cwd: EXPECTED_CWD, includeLayers: false });
	if (request.method === "model/list") assert.deepEqual(request.params, { limit: 100, includeHidden: false });
	const result = { initialize: { userAgent: "synthetic" }, "config/read": config, "model/list": list }[request.method];
	if (request.method === "model/list") { LIST_MUTATION }
	const payload = JSON.stringify({ id: request.id, result }) + "\n";
	process.stdout.write(payload.slice(0, 6));
	process.stdout.write(payload.slice(6));
});
`.replaceAll("EXPECTED_CWD", JSON.stringify(cwd)).replace("RECEIPT", JSON.stringify(receipt))
		.replace("CONFIG_MUTATION", configMutation).replace("LIST_MUTATION", mutation).replace("STARTUP", startup);
	await writeFile(executable, source, { mode: 0o700 });
	return {
		options: { executable, executableSha256: hash(source), cwd, catalogJson, modelListJson, provider: "openai",
			frozenRoutes: [{ model: selected[0], effort: "high" }, { model: selected[1], effort: null }] },
		async cleaned() {
			const { selector, pid } = JSON.parse(await readFile(receipt, "utf8"));
			await assert.rejects(stat(dirname(selector)), { code: "ENOENT" });
			assert.throws(() => process.kill(pid, 0), { code: "ESRCH" });
		},
		receipt,
		scratch,
	};
}

test("inspects only native no-turn methods and closes the owned process and selector", async (t) => {
	const child = await fixture(t);
	assert.deepEqual(await inspectCodexLoopStdio(child.options), {
		executableSha256: child.options.executableSha256,
		scopedCatalogSha256: hash(JSON.stringify({ models: models.map((row) => ({
			...row, multi_agent_version: selected.includes(row.slug) ? "v1" : "v2",
		})) })),
		agentDepth: 2,
		agentCapacity: 3,
	});
	await child.cleaned();
});

test("rejects unbound cwd, executable digest and frozen model or effort before spawn", async (t) => {
	const child = await fixture(t);
	for (const [override, message] of [
		[{ cwd: "/tmp" }, /worktree cwd/],
		[{ executableSha256: "0".repeat(64) }, /digest mismatch/],
		[{ frozenRoutes: [{ model: "gpt-6-sol", effort: "high" }] }, /Frozen route or effort unavailable/],
		[{ frozenRoutes: [{ model: selected[0], effort: "max" }] }, /Frozen route or effort unavailable/],
		[{ modelListJson: modelListJson.replace('"nextCursor":null', '"nextCursor":"unread"') }, /Incomplete ordinary/],
	]) {
		await assert.rejects(inspectCodexLoopStdio({ ...child.options, ...override }), message);
	}
	await assert.rejects(stat(child.receipt), { code: "ENOENT" });
});

for (const [name, mutation, message, configMutation] of [
	["scoped pagination", 'list.nextCursor = "another-page";', /Incomplete scoped/],
	["scoped mode drift", 'list.data[0].multiAgentVersion = "v2";', /identity or mode mismatch/],
	["scoped effort drift", 'list.data[0].supportedReasoningEfforts = [];', /effort mismatch/],
	["duplicate route", 'list.data[1] = list.data[0];', /identity or mode mismatch/],
	["unexpected id", "request.id += 3;", /Unexpected native/],
	["malformed response", 'process.stdout.write("{bad json}\\n"); return;', /Malformed native/],
	["oversized response", 'process.stdout.write("x".repeat(2 ** 21)); return;', /responses exceeded limit/],
	["oversized diagnostics", 'process.stderr.write("x".repeat(2 ** 18)); return;', /diagnostics exceeded limit/],
	["process exits", "process.exit(7);", /closed during preflight/],
	["selector tampering", 'fs.appendFileSync(selector, " ");', /catalog changed/],
	["stuck child after response", "setInterval(() => {}, 1000);", /did not exit cleanly/],
	["wrong effective depth", "", /project agent configuration mismatch/, "config.config.agents.max_depth = 3;"],
	["wrong depth provenance", "", /project agent configuration mismatch/, 'name.dotCodexFolder = "/other/.codex";'],
	["wrong catalog provenance", "", /scoped catalog mismatch/, 'config.origins.model_catalog_json.name.type = "user";'],
	["different catalog", "", /scoped catalog mismatch/, 'config.config.model_catalog_json = "/other.json";'],
	["forced mode", "", /agent feature configuration mismatch/, "config.config.features = { multi_agent_v2: false };"],
	["disabled agents", "", /agent feature configuration mismatch/, "config.config.agents.enabled = false;"],
	["different provider", "", /provider mismatch/, 'config.config.model_provider = "other";'],
]) {
	test("rejects " + name + " and cleans its owned process and selector", async (t) => {
		const child = await fixture(t, mutation, configMutation);
		await assert.rejects(inspectCodexLoopStdio(child.options), message);
		await child.cleaned();
	});
}

test("cancellation terminates a child stalled during request handling", async (t) => {
	const child = await fixture(t, "setInterval(() => {}, 1000); return;");
	const controller = new AbortController();
	const preflight = assert.rejects(inspectCodexLoopStdio({ ...child.options, signal: controller.signal }),
		/preflight cancelled/);
	const deadline = Date.now() + 5000;
	while (Date.now() < deadline) {
		if (await stat(child.receipt).catch(() => null)) break;
		await new Promise((resolveWait) => setTimeout(resolveWait, 10));
	}
	controller.abort();
	await preflight;
	await child.cleaned();
});

for (const [signal, handled] of [["SIGINT", false], ["SIGTERM", false], ["SIGTERM", true]]) {
	test("cleans concurrent owned inspectors on host " + signal + (handled ? " with a host listener" : ""), async (t) => {
		const children = await Promise.all(Array.from({ length: 2 }, () =>
			fixture(t, "return;", "", "setInterval(() => {}, 1000);")));
		const runner = [
			'import assert from "node:assert/strict";',
			'import { inspectCodexLoopStdio } from ' +
				JSON.stringify(new URL("../dev/codex-loop-stdio.mjs", import.meta.url).href) + ";",
			"const [options, signal, handled] = JSON.parse(process.argv[1]);",
			"let marks = 0;",
			"const hostListener = () => marks++;",
			"if (handled) process.once(signal, hostListener);",
			"await Promise.all(options.map(opts => assert.rejects(inspectCodexLoopStdio(opts), /preflight cancelled/)));",
			"if (handled) { assert.equal(marks, 1); assert.equal(process.listenerCount(signal), 0); }",
			"else await new Promise(resolve => setTimeout(resolve, 1000));",
		].join("\n");
		const host = spawn(process.execPath, ["--input-type=module", "-e", runner,
			JSON.stringify([children.map((child) => child.options), signal, handled])], {
			env: { ...process.env, TMPDIR: children[0].scratch },
			stdio: ["ignore", "ignore", "inherit"],
		});
		const closed = once(host, "close");
		const ownedPids = new Set();
		const deadline = Date.now() + 5000;
		try {
			for (const child of children) {
				let receipt;
				while (Date.now() < deadline && !receipt) {
					receipt = await readFile(child.receipt, "utf8").catch((error) => {
						if (error.code !== "ENOENT") throw error;
					});
					if (!receipt) await new Promise((resolveWait) => setTimeout(resolveWait, 10));
				}
				assert.ok(receipt, "Synthetic child did not publish its receipt");
				ownedPids.add(JSON.parse(receipt).pid);
			}
			assert.equal(host.kill(signal), true);
			assert.deepEqual(await closed, handled ? [0, null] : [null, signal]);
			for (const child of children) await child.cleaned();
			ownedPids.clear();
		} finally {
			host.kill("SIGKILL");
			await closed;
			for (const pid of ownedPids) {
				try {
					process.kill(pid, "SIGKILL");
				} catch (error) {
					if (error.code !== "ESRCH") throw error;
				}
			}
		}
	});
}
