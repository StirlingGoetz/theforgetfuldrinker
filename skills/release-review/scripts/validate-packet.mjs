#!/usr/bin/env node
// Exact four-option read-only CLI; success is input validity only.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { requireThat as need } from "./io.mjs";
import { validatePacket } from "./packet.mjs";

export function options(argv, extra = []) {
	const names = ["schema", "packet", "binding", "binding-sha256", ...extra];
	need(
		argv.length === names.length * 2,
		"usage",
		"options",
		"Supply each required named option once.",
	);
	const result = {};
	for (let i = 0; i < argv.length; i += 2) {
		const key = argv[i].slice(2);
		need(
			argv[i] === `--${key}` && names.includes(key) && !Object.hasOwn(result, key),
			"usage",
			"options",
			"Unknown or repeated option.",
		);
		result[key] = argv[i + 1];
	}
	for (const key of names)
		need(
			key === "binding-sha256"
				? /^[a-f0-9]{64}$/.test(result[key])
				: path.isAbsolute(result[key]) && path.normalize(result[key]) === result[key],
			"usage",
			"options",
			"Absolute normalized file paths and a trusted digest are required.",
		);
	return result;
}
export function run(action) {
	try {
		process.stdout.write(`${JSON.stringify(action())}\n`);
	} catch (error) {
		const known = [
			"usage",
			"limit",
			"json",
			"schema",
			"path",
			"hash",
			"binding",
			"evidence",
			"ledger",
		].includes(error.code);
		process.stdout.write(
			`${JSON.stringify({
				status: "input-invalid",
				code: known ? error.code : "path",
				path: known ? error.field : "artifact",
				message: known ? error.message.slice(0, 500) : "Evidence could not be read safely.",
			})}\n`,
		);
		process.exitCode = 2;
	}
}
if (process.argv[1] === fileURLToPath(import.meta.url))
	run(() => validatePacket(options(process.argv.slice(2))).result);
