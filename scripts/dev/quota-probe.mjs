#!/usr/bin/env node
// Provider-side capacity telemetry probe (loop §4 Usage telemetry).
//
// Reads the single-key Synthetic credential at runtime from the project-scoped
// credentials volume (never from argv, env values, or opencode's auth store),
// calls GET https://api.synthetic.new/v2/quotas once, and persists a 0600
// snapshot for the loop orchestrator's before/after deltas.
//
// Fail-closed contract: any absence, mis-mode, network failure, redirect, or
// non-200 exits nonzero and persists NOTHING — the orchestrator records
// explicit nulls and the loop continues (telemetry failure never blocks
// validation). Exit 2 additionally means the credential-echo guard tripped.
//
// Channel discipline (Synthetic's one key is all-access; least-privilege is
// channel discipline, not key scoping):
//   - key file must exist, be a regular file, and be exactly mode 0600
//   - the Authorization header is set programmatically inside this process —
//     never via argv or environment values — so it cannot leak through
//     /proc/*/cmdline, shell history, or logs
//   - egress is host+path locked to api.synthetic.new/v2/quotas; redirects are
//     refused; response bodies are size-capped
//   - the key is checked against the response body before persisting; on any
//     echo the snapshot is discarded
//   - error messages are fixed strings; key material never reaches stdout,
//     stderr, or stack traces
//
// Usage: quota-probe.mjs --out <snapshot.json> [--key-file <path>]
// Key-file resolution: --key-file > SYNTHETIC_QUOTAS_KEY_FILE (path only) >
// /home/node/.credentials/synthetic/synthetic-api-key

import fs from "node:fs";
import https from "node:https";
import path from "node:path";

const HOST = "api.synthetic.new";
const REQ_PATH = "/v2/quotas";
const MAX_BODY_BYTES = 1024 * 1024;
const TIMEOUT_MS = 15000;
const DEFAULT_KEY_FILE = "/home/node/.credentials/synthetic/synthetic-api-key";

function fail(message, code = 1) {
	process.stderr.write(`quota-probe: ${message}\n`);
	process.exit(code);
}

function parseArgs(argv) {
	const out = { keyFile: undefined, out: undefined };
	for (let i = 0; i < argv.length; i++) {
		if (argv[i] === "--out") {
			out.out = argv[++i];
		} else if (argv[i] === "--key-file") {
			out.keyFile = argv[++i];
		} else {
			fail(`unexpected argument: ${argv[i]}`);
		}
	}
	if (!out.out) fail("missing required --out <snapshot.json>");
	return out;
}

function loadKey(declared) {
	const resolved = declared ?? process.env.SYNTHETIC_QUOTAS_KEY_FILE ?? DEFAULT_KEY_FILE;
	let stat;
	try {
		stat = fs.statSync(resolved);
	} catch {
		fail(`credential file unavailable (fail-closed; record null)`);
	}
	if (!stat.isFile()) fail("credential path is not a regular file (fail-closed)");
	if ((stat.mode & 0o777) !== 0o600) fail("credential file mode is not 0600 (fail-closed)");
	let raw;
	try {
		raw = fs.readFileSync(resolved, "utf8");
	} catch {
		fail("credential file unreadable (fail-closed)");
	}
	const key = raw.trim();
	if (key.length === 0) fail("credential file is empty (fail-closed)");
	if (key.length > 512) fail("credential file oversized (fail-closed)");
	if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(key)) {
		fail("credential file contains control characters (fail-closed)");
	}
	return key;
}

function fetchQuotas(key) {
	return new Promise((resolve) => {
		// Host, path, method, and headers are pinned here; nothing user-supplied
		// reaches this options object, and the key lives only in this closure and
		// the header map — never in argv, env, or any logged structure.
		const req = https.request(
			{
				hostname: HOST,
				port: 443,
				path: REQ_PATH,
				method: "GET",
				timeout: TIMEOUT_MS,
				rejectUnauthorized: true,
				headers: {
					Authorization: `Bearer ${key}`,
					Accept: "application/json",
					"User-Agent": "forgetfuldrinker-quota-probe/1.0",
				},
			},
			(res) => {
				if (res.statusCode >= 300 && res.statusCode < 400) {
					res.resume();
					resolve({ ok: false, reason: `redirect refused (status ${res.statusCode})` });
					return;
				}
				const chunks = [];
				let bytes = 0;
				let truncated = false;
				res.on("data", (chunk) => {
					bytes += chunk.length;
					if (bytes > MAX_BODY_BYTES) {
						truncated = true;
						req.destroy();
						return;
					}
					chunks.push(chunk);
				});
				res.on("end", () => {
					if (truncated) {
						resolve({ ok: false, reason: "response body exceeded cap" });
						return;
					}
					resolve({
						ok: true,
						status: res.statusCode,
						body: Buffer.concat(chunks).toString("utf8"),
					});
				});
			},
		);
		req.on("timeout", () => {
			req.destroy();
			resolve({ ok: false, reason: "request timed out" });
		});
		req.on("error", () => resolve({ ok: false, reason: "network error" }));
		req.end();
	});
}

async function main() {
	const args = parseArgs(process.argv.slice(2));
	const key = loadKey(args.keyFile);
	const result = await fetchQuotas(key);
	if (!result.ok) fail(`${result.reason} (fail-closed; record null)`);
	if (result.status !== 200) {
		fail(`non-200 status ${result.status} (fail-closed; record null)`);
	}
	if (result.body.includes(key)) {
		fail("credential echo detected in response; refusing to persist", 2);
	}
	let quota;
	try {
		quota = JSON.parse(result.body);
	} catch {
		quota = null;
	}
	const snapshot = {
		fetched_at: new Date().toISOString(),
		http_status: result.status,
		quota,
		raw: quota === null ? result.body : undefined,
	};
	const outPath = path.resolve(args.out);
	fs.mkdirSync(path.dirname(outPath), { recursive: true, mode: 0o700 });
	fs.writeFileSync(outPath, `${JSON.stringify(snapshot, null, 2)}\n`, { mode: 0o600 });
	fs.chmodSync(outPath, 0o600);
	process.stdout.write(
		`${JSON.stringify({ status: result.status, persisted: outPath, parsed: quota !== null })}\n`,
	);
}

main();
