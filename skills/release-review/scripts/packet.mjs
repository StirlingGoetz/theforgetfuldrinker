import path from "node:path";
import { fileURLToPath } from "node:url";
import {
	bounds,
	ci,
	equalSet,
	ledger,
	receipts,
	reviews,
	routes,
	same,
	structure,
} from "./checks.mjs";
import {
	ARTIFACT_BYTES,
	artifactPath,
	hash,
	JSON_BYTES,
	requireThat as need,
	parse,
	read,
} from "./io.mjs";

const assets = fileURLToPath(new URL("../assets/", import.meta.url));
export function validatePacket(options) {
	const bindingBytes = read(options.binding);
	same(hash(bindingBytes), options["binding-sha256"], "binding.sha256", "hash");
	const binding = parse(bindingBytes, "binding");
	bounds(binding, "binding");
	const root = path.dirname(options.binding);
	const cache = new Map();
	const artifacts = binding.artifacts;
	need(Array.isArray(artifacts), "schema", "binding.artifacts", "Artifact allowlist required.");
	let total = 0;
	for (const ref of artifacts) {
		need(ref && typeof ref.path === "string", "path", "artifact", "Artifact path required.");
		need(!cache.has(ref.path), "path", "artifact", "Duplicate allowlist path.");
		const file = artifactPath(root, ref.path);
		need(file !== options.binding, "path", "artifact", "Binding cannot list itself.");
		const bytes = read(file, ref.path.endsWith(".json") ? JSON_BYTES : ARTIFACT_BYTES);
		total += bytes.length;
		need(total <= 8388608, "limit", "artifacts", "Aggregate artifact byte limit exceeded.");
		same(hash(bytes), ref.sha256, "artifact.sha256", "hash");
		cache.set(ref.path, { bytes, sha256: ref.sha256 });
	}
	function reference(ref) {
		need(ref && cache.has(ref.path), "path", "artifact", "Referenced artifact is not allowlisted.");
		const entry = cache.get(ref.path);
		same(ref.sha256, entry.sha256, "artifact.sha256", "hash");
		need(entry.bytes.length > 0, "evidence", "artifact", "Referenced original is empty.");
		return entry.bytes;
	}
	const json = (ref) => parse(reference(ref), ref.path);
	function references(value) {
		if (!value || typeof value !== "object") return;
		if (Object.hasOwn(value, "path") && Object.hasOwn(value, "sha256")) reference(value);
		else for (const child of Object.values(value)) references(child);
	}
	const tracked = Object.fromEntries(
		["packet", "binding", "ruling"].map((name) => {
			const bytes = read(path.join(assets, `${name}.schema.json`));
			return [name, { bytes, schema: parse(bytes, `tracked.${name}`) }];
		}),
	);
	structure(binding, tracked.binding.schema, "binding");
	for (const name of ["packet", "binding", "ruling"]) {
		const bytes = reference(binding.schemas[name]);
		need(
			bytes.equals(tracked[name].bytes),
			"schema",
			`schemas.${name}`,
			"Schema snapshot differs from fixed tracked contract.",
		);
	}
	same(artifactPath(root, binding.schemas.packet.path), options.schema, "schema.path", "path");
	same(artifactPath(root, binding.packet.path), options.packet, "packet.path", "path");
	const packet = json(binding.packet);
	bounds(packet);
	structure(packet, tracked.packet.schema, "packet");
	references(binding);
	references(packet);
	for (const [name, entry] of cache) if (name.endsWith(".json")) parse(entry.bytes, name);
	same(packet.request, binding.request, "request");
	same(packet.source, binding.source, "source");
	same(packet.diff.sha256, packet.source.diffSha256, "diff.sha256");
	same(packet.contracts, binding.contracts, "contracts");
	need(
		packet.contracts.some((c) => c.path === packet.scope.path && c.sha256 === packet.scope.sha256),
		"binding",
		"scope",
		"Scope must be a frozen contract.",
	);
	equalSet(
		packet.acceptance.map((ac) => ac.id),
		binding.requiredACs,
		"acceptance.ids",
	);
	routes(binding, packet);
	reviews(binding, packet, json);
	receipts(binding, packet);
	ci(packet, json, reference);
	ledger(binding, packet, json, reference);
	return {
		packet,
		binding,
		tracked,
		reference,
		result: {
			status: "input-valid",
			request: binding.request,
			head: binding.source.head,
			packetSha256: binding.packet.sha256,
			bindingSha256: hash(bindingBytes),
		},
	};
}

// Coordinator/leaf output check. It certifies shape/binding, never semantic safety.
export function validateRuling(original, context) {
	const { packet, binding, tracked, reference, result } = context;
	bounds(original, "ruling");
	structure(original, tracked.ruling.schema, "ruling");
	for (const [key, expected] of Object.entries({
		request: binding.request,
		base: binding.source.base,
		head: binding.source.head,
		packetSha256: result.packetSha256,
		bindingSha256: result.bindingSha256,
		worker: binding.judge.worker,
	}))
		same(original[key], expected, `ruling.${key}`);
	for (const reason of original.reasons) for (const ref of reason.evidence) reference(ref);
	need(
		binding.ledger.rulings < 3,
		"ledger",
		"ruling",
		"Completed ruling budget forbids another judgment.",
	);
	if (original.verdict === "accept") {
		need(
			original.specialistReturns.length === 0,
			"evidence",
			"ruling.specialists",
			"Acceptance cannot retain substantive specialist returns.",
		);
		for (const review of packet.reviews) {
			const report = parse(reference(review.report), review.report.path);
			need(
				report.status !== "blocked",
				"evidence",
				"ruling.reviews",
				"Acceptance cannot retain a blocked review.",
			);
			for (const finding of report.findings) {
				const required =
					finding.origin === "story-introduced" && (finding.severity !== "LOW" || finding.blocking);
				const disposition = packet.dispositions.find(
					(d) => d.reviewId === review.id && d.findingId === finding.id,
				);
				need(
					!required || disposition?.status === "resolved",
					"evidence",
					"ruling.dispositions",
					"Acceptance retains an unresolved blocking obligation.",
				);
			}
		}
	}
	return { status: "output-valid", request: binding.request, head: binding.source.head };
}
