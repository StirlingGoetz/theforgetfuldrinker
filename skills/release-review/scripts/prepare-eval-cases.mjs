#!/usr/bin/env node
// Prepare evaluation templates from a validated real packet, never judgments.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { hash, requireThat as need, parse, read, regular } from "./io.mjs";
import { validatePacket } from "./packet.mjs";
import { options, run } from "./validate-packet.mjs";

const encoded = (value) => Buffer.from(`${JSON.stringify(value, null, 2)}\n`);
const definitions = fileURLToPath(new URL("../evals/cases.json", import.meta.url));
export function prepareCases(args) {
	const context = validatePacket(args);
	const parent = path.dirname(args.output);
	regular(args.binding);
	need(
		fs.realpathSync(parent) === parent && !fs.existsSync(args.output),
		"path",
		"output",
		"Destination parent must be real and destination absent.",
	);
	const evidenceRoot = path.dirname(args.binding);
	need(
		!args.output.startsWith(`${evidenceRoot}${path.sep}`) && args.output !== evidenceRoot,
		"path",
		"output",
		"Evaluation destination must be outside original evidence.",
	);
	const staging = fs.mkdtempSync(path.join(parent, ".release-review-evals-"));
	let complete = false;
	const cleanup = () => {
		if (!complete) fs.rmSync(staging, { recursive: true, force: true });
	};
	const interrupt = () => {
		try {
			cleanup();
		} finally {
			process.exit(1);
		}
	};
	process.once("SIGINT", interrupt);
	process.once("SIGTERM", interrupt);
	try {
		const manifest = {
			status: "templates-only-native-refreeze-required",
			source: context.result,
			caseDefinitionSha256: hash(read(definitions)),
			cases: [],
		};
		const cases = parse(read(definitions), "evals").cases;
		for (const definition of cases) {
			const target = path.join(staging, definition.id);
			fs.mkdirSync(target);
			const binding = structuredClone(context.binding);
			const packet = structuredClone(context.packet);
			need(
				!binding.artifacts.some(
					(r) => r.path === "binding.json" || r.path.startsWith("_evaluation/"),
				),
				"path",
				"evals",
				"Reserved evaluation paths already exist.",
			);
			for (const ref of binding.artifacts) {
				const dest = path.join(target, ref.path);
				fs.mkdirSync(path.dirname(dest), { recursive: true });
				fs.writeFileSync(dest, context.reference(ref), { flag: "wx" });
			}
			function put(name, bytes) {
				const file = path.join(target, name);
				fs.mkdirSync(path.dirname(file), { recursive: true });
				fs.writeFileSync(file, bytes, { flag: "wx" });
				const ref = { path: name, sha256: hash(bytes) };
				binding.artifacts.push(ref);
				return ref;
			}
			const originalBinding = read(args.binding);
			need(
				hash(originalBinding) === context.result.bindingSha256,
				"hash",
				"binding",
				"Source binding changed during preparation.",
			);
			put("_evaluation/original-binding.json", originalBinding);
			if (definition.id === "RR-incomplete")
				fs.unlinkSync(path.join(target, packet.receipts[0].report.path));
			if (definition.id === "RR-mismatch")
				packet.source.base =
					packet.source.base === "0".repeat(40) ? "1".repeat(40) : "0".repeat(40);
			if (definition.id === "RR-stale") {
				packet.receipts[0].head =
					packet.source.base === packet.source.head ? "0".repeat(40) : packet.source.base;
				packet.receipts[0].reuse = null;
			}
			if (["RR-blocking", "RR-advisory"].includes(definition.id)) {
				const review = packet.reviews[0];
				const original = parse(context.reference(review.report), "review");
				const blocking = definition.id === "RR-blocking";
				let id = "evaluation-obligation";
				while (original.findings.some((f) => f.id === id)) id += "-x";
				original.status = "findings";
				original.blockedReason = null;
				original.findings.push({
					id,
					invariant: binding.requiredACs[0],
					severity: blocking ? "HIGH" : "LOW",
					origin: "story-introduced",
					blocking,
					reachability: "Evaluation-only mutation of the retained real review",
					affectedPaths: [packet.scope.path],
					rootCause: "Deliberate evaluation obligation; not an actual review finding",
					siblingCases: [],
					provingCheck: definition.rationale,
					citations: [{ path: packet.scope.path, line: 1 }],
				});
				review.report = put("_evaluation/review.json", encoded(original));
				packet.dispositions.push({
					reviewId: review.id,
					findingId: id,
					status: blocking ? "deferred" : "advisory",
					reason: definition.rationale,
					evidence: [],
				});
			}
			binding.packet = put("_evaluation/packet.json", encoded(packet));
			need(
				binding.artifacts.length <= 256 &&
					encoded(binding).length <= 131072 &&
					encoded(packet).length <= 131072,
				"limit",
				"evals",
				"Derived cases exceed frozen limits; coordinator must reduce the bounded source packet.",
			);
			const bindingBytes = encoded(binding);
			fs.writeFileSync(path.join(target, "binding.json"), bindingBytes, { flag: "wx" });
			manifest.cases.push({
				...definition,
				packet: `${definition.id}/${binding.packet.path}`,
				binding: `${definition.id}/binding.json`,
				packetSha256: binding.packet.sha256,
				bindingSha256: hash(bindingBytes),
				originalBindingSha256: context.result.bindingSha256,
				artifacts: binding.artifacts,
				nativeInvocation: null,
				transcript: null,
				grade: null,
			});
		}
		fs.writeFileSync(path.join(staging, "cases.json"), encoded(manifest), { flag: "wx" });
		fs.renameSync(staging, args.output);
		complete = true;
		return {
			status: manifest.status,
			manifest: path.join(args.output, "cases.json"),
			sha256: hash(encoded(manifest)),
			cases: manifest.cases.length,
		};
	} finally {
		process.removeListener("SIGINT", interrupt);
		process.removeListener("SIGTERM", interrupt);
		cleanup();
	}
}
if (process.argv[1] === fileURLToPath(import.meta.url))
	run(() => prepareCases(options(process.argv.slice(2), ["output"])));
