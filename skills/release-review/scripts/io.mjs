// Bounded, read-only evidence access. No dependencies or command execution.

import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export const JSON_BYTES = 131072;
export const ARTIFACT_BYTES = 262144;
export const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
export function fail(code, field, message) {
	const error = new Error(message);
	Object.assign(error, { code, field });
	throw error;
}
export function requireThat(condition, code, field, message) {
	if (!condition) fail(code, field, message);
}
export function regular(file) {
	let current = path.parse(file).root;
	for (const part of file.slice(current.length).split(path.sep).filter(Boolean)) {
		current = path.join(current, part);
		requireThat(
			!fs.lstatSync(current).isSymbolicLink(),
			"path",
			"artifact",
			"Symlinks are forbidden.",
		);
	}
	const stat = fs.lstatSync(file);
	requireThat(
		stat.isFile() && stat.mode & 0o444,
		"path",
		"artifact",
		"Readable regular file required.",
	);
	return stat;
}
export function read(file, limit = JSON_BYTES) {
	regular(file);
	const fd = fs.openSync(file, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
	try {
		const before = fs.fstatSync(fd);
		requireThat(before.isFile(), "path", "artifact", "Regular file required.");
		requireThat(before.size <= limit, "limit", "artifact", "File byte limit exceeded.");
		const buffer = Buffer.alloc(limit + 1);
		let count = 0;
		while (count <= limit) {
			const got = fs.readSync(fd, buffer, count, buffer.length - count, null);
			if (!got) break;
			count += got;
		}
		requireThat(count <= limit, "limit", "artifact", "File byte limit exceeded.");
		const after = fs.fstatSync(fd);
		requireThat(
			count === before.size && after.size === before.size && after.mtimeMs === before.mtimeMs,
			"hash",
			"artifact",
			"Evidence changed while reading.",
		);
		return buffer.subarray(0, count);
	} finally {
		fs.closeSync(fd);
	}
}

export function parse(bytes, field) {
	requireThat(bytes.length <= JSON_BYTES, "limit", field, "JSON byte limit exceeded.");
	let text;
	let value;
	try {
		text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
		value = JSON.parse(text);
	} catch {
		fail("json", field, "Malformed JSON or invalid UTF-8.");
	}
	// JSON.parse establishes grammar; this token walk detects duplicate decoded keys.
	let at = 0;
	const space = () => {
		while (/\s/.test(text[at] ?? "") && at < text.length) at++;
	};
	function string() {
		const start = at++;
		while (text[at] !== '"') {
			if (text[at] === "\\") at++;
			at++;
		}
		return JSON.parse(text.slice(start, ++at));
	}
	function walk(depth = 0) {
		requireThat(depth <= 64, "limit", field, "JSON nesting limit exceeded.");
		space();
		if (text[at] === "{") {
			at++;
			space();
			const keys = new Set();
			while (text[at] !== "}") {
				const key = string();
				requireThat(!keys.has(key), "json", field, "Duplicate JSON object key.");
				keys.add(key);
				space();
				at++;
				walk(depth + 1);
				space();
				if (text[at] === ",") {
					at++;
					space();
				} else break;
			}
			at++;
		} else if (text[at] === "[") {
			at++;
			space();
			while (text[at] !== "]") {
				walk(depth + 1);
				space();
				if (text[at] === ",") {
					at++;
					space();
				} else break;
			}
			at++;
		} else if (text[at] === '"') string();
		else while (at < text.length && !/[\s,\]}]/.test(text[at])) at++;
	}
	walk();
	return value;
}

export function artifactPath(root, relative) {
	requireThat(
		typeof relative === "string" &&
			relative.length > 0 &&
			!relative.includes("\\") &&
			!relative.includes("\0") &&
			!/^[A-Za-z]:/.test(relative) &&
			!relative.split("/").some((part) => !part || part === "." || part === ".."),
		"path",
		"artifact",
		"Unsafe artifact path.",
	);
	const file = path.resolve(root, relative);
	requireThat(
		file.startsWith(`${root}${path.sep}`),
		"path",
		"artifact",
		"Artifact escaped evidence root.",
	);
	regular(file);
	requireThat(fs.realpathSync(file) === file, "path", "artifact", "Artifact real path differs.");
	return file;
}
