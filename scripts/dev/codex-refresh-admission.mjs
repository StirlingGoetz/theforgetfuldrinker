// Refresh only the reviewed release. No package installation or lifecycle hooks.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { verifySourceAdmission } from "./codex-loop-launch.mjs";

const [output, ...extra] = process.argv.slice(2);
assert(output && !extra.length, "Supply --check or an unused output path for the refreshed admission");
const version = "0.180.0";
const base = new URL("../../.devcontainer/tools/codex-" + version, import.meta.url);
const bytes = await readFile(base.pathname + "-review.json");
const { sourceRelease, packages, supplyChainReview } = JSON.parse(bytes);
const approval = JSON.parse(await readFile(base.pathname + "-admission.json"));
const cutoff = Math.max(...packages.map(({ published }) => Date.parse(published))) + 7 * 86_400_000;
assert(output === "--check" || Date.now() >= cutoff, "The last Codex package has not yet reached seven days");
assert.equal(createHash("sha256").update(bytes).digest("hex"), approval.artifactReview.sha256);
const registry = "https://registry.npmjs.org/";
const response = await fetch(registry + "-/npm/v1/keys", { redirect: "error", signal: AbortSignal.timeout(30_000) });
assert(response.ok);
const key = (await response.json()).keys.find((candidate) => candidate.keyid === supplyChainReview.registrySigningKey);
assert(key && key.expires === null, "The reviewed npm signing key is unavailable");
const npm = createRequire(resolve(dirname(process.execPath), "../lib/node_modules/npm/package.json"));
const pacote = npm("pacote");
const temp = await mkdtemp(join(tmpdir(), "codex-admission-"));
try {
	const options = {
		registry, verifySignatures: true, verifyAttestations: true, fullMetadata: true,
		cache: join(temp, "npm"), tufCache: join(temp, "tuf"), packumentCache: new Map(),
		"//registry.npmjs.org/:_keys": [{ ...key, pemkey: "-----BEGIN PUBLIC KEY-----\n" + key.key + "\n-----END PUBLIC KEY-----" }],
	};
	for (const tuple of packages) {
		const pkg = await pacote.manifest("@openai/codex@" + tuple.version, options);
		assert.equal(pkg._time, tuple.published);
		assert.equal(pkg.dist.integrity, tuple.integrity);
		assert.equal(pkg._signatures.length, 2);
		assert.equal(pkg._attestationBundles.length, 2);
		const claims = pkg._attestationBundles.map(({ bundle }) => JSON.parse(Buffer.from(bundle.dsseEnvelope.payload, "base64")));
		const publish = claims.find((c) => c.predicateType === "https://github.com/npm/attestation/tree/main/specs/publish/v0.1");
		assert.deepEqual(publish.predicate, { name: "@openai/codex", version: tuple.version, registry: new URL(registry).origin });
		const { buildDefinition } = claims.find((c) => c.predicateType === "https://slsa.dev/provenance/v1").predicate;
		assert.deepEqual(buildDefinition.externalParameters.workflow, {
			repository: "https://github.com/openai/codex", ref: "refs/tags/" + sourceRelease.tag, path: supplyChainReview.signingWorkflow,
		});
		assert.deepEqual(buildDefinition.resolvedDependencies.map((d) => d.digest.gitCommit), [sourceRelease.sourceCommit]);
		assert.equal(pkg.dist.tarball, registry + "@openai/codex/-/codex-" + tuple.version + ".tgz");
		const archive = await fetch(pkg.dist.tarball, { redirect: "error", signal: AbortSignal.timeout(180_000) });
		assert(archive.ok);
		const sha256 = createHash("sha256");
		const sha512 = createHash("sha512");
		let size = 0;
		for await (const chunk of archive.body) {
			size += chunk.length;
			assert(size <= tuple.archive.bytes);
			sha256.update(chunk);
			sha512.update(chunk);
		}
		assert.equal(size, tuple.archive.bytes);
		assert.equal(sha256.digest("hex"), tuple.archive.sha256);
		assert.equal("sha512-" + sha512.digest("base64"), tuple.integrity);
	}
} finally {
	await rm(temp, { recursive: true });
}
if (output === "--check") {
	console.log("Verified signatures, attestations, publication times and bytes for all seven reviewed Codex packages");
} else {
	const now = Date.now();
	delete approval.preCutoffReview;
	delete approval.decision.releaseAgeException;
	approval.postCutoffRefresh = {
		checkedAt: new Date(now).toISOString(), sourceCommit: sourceRelease.sourceCommit,
		completeClosureEligibleAt: new Date(cutoff).toISOString(),
		exactTuples: packages.map(({ version, published }) => ({
			version, observedAgeMilliseconds: now - Date.parse(published), verifiedRegistrySignatures: 2, verifiedAttestations: 2,
		})),
		verification: "Reverified published dates, both registry signatures, publish and SLSA attestations, SHA-512, SHA-256 and byte count on all seven archives.",
	};
	const refreshed = JSON.stringify(approval, null, 2) + "\n";
	verifySourceAdmission(bytes, refreshed);
	await writeFile(output, refreshed, { flag: "wx" });
}
