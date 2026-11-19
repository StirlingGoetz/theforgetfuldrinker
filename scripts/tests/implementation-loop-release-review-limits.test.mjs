// Frozen CLI limits: exact bound and bound+1, with fixture-owned cleanup.
import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { hash, json, packetFixture } from "./implementation-loop-release-review-fixtures.mjs";

function expectStatus(f, code, options) {
	const result = f.invoke(options);
	assert.equal(
		result.status,
		code === null ? 0 : 2,
		`expected ${code ?? "input-valid"}; ${result.stderr}`,
	);
	const output = JSON.parse(result.stdout);
	assert.equal(output.status, code === null ? "input-valid" : "input-invalid");
	if (code !== null) assert.equal(output.code, code);
	assert.doesNotMatch(result.stdout, /"accept"/);
}
for (const target of ["packet", "binding", "artifact"]) {
	const limit = target === "artifact" ? 262144 : 131072;
	for (const bytes of [limit, limit + 1]) {
		test(`TD03 ${target} byte boundary ${bytes}`, (t) => {
			const f = packetFixture(t);
			if (target === "artifact") {
				f.put("padding.txt", Buffer.alloc(bytes, 0x78));
				f.freeze();
			} else if (target === "packet") {
				const content = json(f.packet);
				f.binding.packet = f.put(
					"packet.json",
					content + " ".repeat(bytes - Buffer.byteLength(content)),
				);
				f.binding.artifacts = [...f.artifacts.values()];
				fs.writeFileSync(f.absolute("binding.json"), json(f.binding));
			} else {
				const content = json(f.binding);
				fs.writeFileSync(
					f.absolute("binding.json"),
					content + " ".repeat(bytes - Buffer.byteLength(content)),
				);
			}
			expectStatus(f, bytes === limit ? null : "limit");
		});
	}
}
for (const count of [64, 65]) {
	test(`TD03 acceptance array boundary ${count}`, (t) => {
		const f = packetFixture(t);
		f.packet.acceptance = Array.from({ length: count }, (_, i) => ({
			id: `M-AC${i + 1}`,
			evidence: [f.packet.receipts[0].report],
		}));
		f.binding.requiredACs = f.packet.acceptance.map((ac) => ac.id);
		f.freeze();
		expectStatus(f, count === 64 ? null : "limit");
	});
}
test("TD03 schema JSON input over 131072 bytes fails before interpreting substituted bytes", (t) => {
	const f = packetFixture(t);
	f.binding.schemas.packet = f.put("schemas/packet.schema.json", Buffer.alloc(131073, 0x20));
	f.freeze();
	expectStatus(f, "limit");
});
for (const count of [256, 257]) {
	test(`TD03 allowlist count boundary ${count}`, (t) => {
		const f = packetFixture(t);
		for (let i = f.artifacts.size; i < count; i++) f.put(`padding/${i}.txt`, "synthetic\n");
		f.freeze();
		assert.equal(f.binding.artifacts.length, count);
		expectStatus(f, count === 256 ? null : "limit");
	});
}
for (const bytes of [8388608, 8388609]) {
	test(`TD03 aggregate allowlist byte boundary ${bytes}`, (t) => {
		const f = packetFixture(t);
		const initial = f.binding.artifacts.reduce(
			(sum, artifact) => sum + fs.statSync(f.absolute(artifact.path)).size,
			0,
		);
		let remaining = bytes - initial;
		let index = 0;
		while (remaining > 0) {
			const size = Math.min(131072, remaining);
			f.put(`padding/${index++}.txt`, Buffer.alloc(size, 0x78));
			remaining -= size;
		}
		f.freeze();
		assert.equal(
			f.binding.artifacts.reduce(
				(sum, artifact) => sum + fs.statSync(f.absolute(artifact.path)).size,
				0,
			),
			bytes,
		);
		expectStatus(f, bytes === 8388608 ? null : "limit");
	});
}
for (const optionMutation of [
	"absent",
	"duplicate",
	"unknown",
	"positional",
	"relative",
	"stdin",
]) {
	test(`TD03 exact four-option CLI rejects ${optionMutation}`, (t) => {
		const f = packetFixture(t);
		const options = [
			"--schema",
			f.absolute(f.binding.schemas.packet.path),
			"--packet",
			f.absolute("packet.json"),
			"--binding",
			f.absolute("binding.json"),
			"--binding-sha256",
			hash(fs.readFileSync(f.absolute("binding.json"))),
		];
		if (optionMutation === "absent") options.splice(0, 2);
		if (optionMutation === "duplicate") options.push("--packet", f.absolute("packet.json"));
		if (optionMutation === "unknown") options.push("--approve", "true");
		if (optionMutation === "positional") options.push("publish");
		if (optionMutation === "relative") options[3] = "packet.json";
		if (optionMutation === "stdin") options[3] = "-";
		expectStatus(f, "usage", { options });
	});
}
