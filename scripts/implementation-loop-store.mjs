import { execFileSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
export const ensure = (ok, message) => {
	if (!ok) throw new Error(message);
};
export const digest = (value) => createHash("sha256").update(value).digest("hex");
export const canonical = (value) => JSON.stringify(value);
export function git(root, ...args) {
	return execFileSync("git", ["-C", root, ...args], {
		encoding: "utf8",
		timeout: 20000,
		maxBuffer: 8 * 1024 * 1024,
		stdio: ["ignore", "pipe", "pipe"],
	}).trim();
}
export function safePath(relative) {
	ensure(
		typeof relative === "string" &&
			!path.isAbsolute(relative) &&
			!relative.includes("\\") &&
			relative.split("/").every((p) => p && p !== "." && p !== "..") &&
			!/[\0\r\n:]/.test(relative),
		"canonical relative path required",
	);
	return relative;
}
export function contained(root, relative) {
	safePath(relative);
	const full = path.join(root, relative);
	let cursor = root;
	for (const part of relative.split("/")) {
		cursor = path.join(cursor, part);
		ensure(!fs.lstatSync(cursor).isSymbolicLink(), "symlink input refused");
	}
	ensure(
		fs.realpathSync(full).startsWith(`${fs.realpathSync(root)}${path.sep}`),
		"input escapes root",
	);
	return full;
}
export function readJson(file, maxBytes = 4 * 1024 * 1024) {
	ensure(
		fs.lstatSync(file).isFile() &&
			!fs.lstatSync(file).isSymbolicLink() &&
			fs.statSync(file).size <= maxBytes,
		"invalid JSON file",
	);
	try {
		return JSON.parse(fs.readFileSync(file, "utf8"));
	} catch {
		throw new Error("invalid JSON; input content withheld");
	}
}
export function verifyArtifact(root, artifact) {
	const file = contained(root, artifact.path);
	ensure(
		fs.statSync(file).isFile() && fs.statSync(file).size <= 4 * 1024 * 1024,
		"artifact must be a bounded file",
	);
	ensure(digest(fs.readFileSync(file)) === artifact.sha256, "artifact hash mismatch");
	return file;
}
export function trackedArtifact(root, commit, artifact) {
	safePath(artifact.path);
	const mode = git(root, "ls-tree", commit, "--", artifact.path).split(" ")[0];
	ensure(mode === "100644" || mode === "100755", "artifact must be a tracked regular file");
	const bytes = execFileSync("git", ["-C", root, "show", `${commit}:${artifact.path}`], {
		maxBuffer: 4 * 1024 * 1024,
		stdio: ["ignore", "pipe", "pipe"],
	});
	ensure(digest(bytes) === artifact.sha256, "tracked artifact hash mismatch");
	return bytes.toString("utf8");
}
export function storeRoot(root) {
	return path.join(
		git(root, "rev-parse", "--path-format=absolute", "--git-common-dir"),
		"implementation-loop-015",
	);
}
function checkDirectory(dir) {
	ensure(
		!fs.lstatSync(dir).isSymbolicLink() && fs.statSync(dir).isDirectory(),
		"state directory invalid",
	);
	if (process.getuid)
		ensure(fs.statSync(dir).uid === process.getuid(), "state directory owner mismatch");
}
export const MAX_STATE_BYTES = 64 * 1024 * 1024;
export function readArchive(root, reference) {
	const file = contained(storeRoot(root), reference.path);
	const bytes = fs.readFileSync(file);
	ensure(digest(bytes) === reference.sha256, "archive checksum mismatch");
	return readJson(file, MAX_STATE_BYTES);
}
function archiveCompleted(dir, state) {
	for (const record of [...state.completed, ...(state.decompositions || [])]) {
		if (!record.archive?.story) continue;
		const bytes = `${JSON.stringify(record.archive)}\n`,
			sha256 = digest(bytes);
		ensure(
			Buffer.byteLength(bytes) <= MAX_STATE_BYTES,
			"story archive capacity reached; checkpoint preserved",
		);
		const archiveDir = path.join(dir, "archives");
		fs.mkdirSync(archiveDir, { mode: 0o700, recursive: true });
		checkDirectory(archiveDir);
		const relative = `archives/${sha256}.json`,
			file = path.join(dir, relative);
		if (fs.existsSync(file))
			ensure(
				!fs.lstatSync(file).isSymbolicLink() && digest(fs.readFileSync(file)) === sha256,
				"immutable archive mismatch",
			);
		else {
			const temporary = path.join(archiveDir, `${sha256}.${randomUUID()}.tmp`);
			const fd = fs.openSync(temporary, "wx", 0o600);
			try {
				fs.writeFileSync(fd, bytes);
				fs.fsyncSync(fd);
			} finally {
				fs.closeSync(fd);
			}
			fs.renameSync(temporary, file);
		}
		const archiveFd = fs.openSync(archiveDir, "r");
		try {
			fs.fsyncSync(archiveFd);
		} finally {
			fs.closeSync(archiveFd);
		}
		record.archive = { path: relative, sha256 };
		delete record.receipts;
	}
}
export function load(root, request) {
	const dir = storeRoot(root);
	checkDirectory(dir);
	const envelope = readJson(path.join(dir, `${request}.json`), MAX_STATE_BYTES);
	ensure(
		envelope.hash === digest(canonical(envelope.state)) &&
			envelope.state.id === request &&
			envelope.state.version === 1,
		"state checksum/identity mismatch",
	);
	return envelope.state;
}
export function transaction(root, request, callback) {
	const dir = storeRoot(root);
	fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
	checkDirectory(dir);
	const lock = path.join(dir, ".lock");
	try {
		fs.mkdirSync(lock, { mode: 0o700 });
	} catch {
		throw new Error("loop state locked; inspect owner, never expire by elapsed time");
	}
	try {
		const all = fs
			.readdirSync(dir)
			.filter((n) => n.endsWith(".json"))
			.map((n) => load(root, n.slice(0, -5)));
		const previous = all.find((s) => s.id === request);
		const state = callback(previous, all);
		archiveCompleted(dir, state);
		const bytes = `${JSON.stringify({ hash: digest(canonical(state)), state })}\n`;
		ensure(
			Buffer.byteLength(bytes) <= MAX_STATE_BYTES,
			"state capacity reached; existing checkpoint preserved, archive before continuing",
		);
		const next = path.join(dir, `${request}.${randomUUID()}.tmp`);
		const fd = fs.openSync(next, "wx", 0o600);
		try {
			fs.writeFileSync(fd, bytes);
			fs.fsyncSync(fd);
		} finally {
			fs.closeSync(fd);
		}
		fs.renameSync(next, path.join(dir, `${request}.json`));
		const dfd = fs.openSync(dir, "r");
		try {
			fs.fsyncSync(dfd);
		} finally {
			fs.closeSync(dfd);
		}
		return state;
	} finally {
		fs.rmdirSync(lock);
	}
}
