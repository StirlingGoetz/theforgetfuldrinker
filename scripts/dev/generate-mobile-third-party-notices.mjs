#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const outputPath = path.join(root, "apps/mobile/THIRD_PARTY_NOTICES.md");
const begin = "<!-- BEGIN GENERATED DEPENDENCY NOTICES -->";
const end = "<!-- END GENERATED DEPENDENCY NOTICES -->";
const noticeFile = /^(?:license|licence|copying|notice)(?:$|[._-])/i;

const MIT = `MIT License

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`;

const BSD3 = `Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice,
   this list of conditions and the following disclaimer.
2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.
3. Neither the name of the copyright holder nor the names of its contributors
   may be used to endorse or promote products derived from this software
   without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE
ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE
LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR
CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF
SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS
INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN
CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE)
ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE
POSSIBILITY OF SUCH DAMAGE.`;

const APACHE2 = readFileSync(path.join(root, ".devcontainer/seccomp-bwrap.LICENSE"), "utf8");
const UNLICENSE = `This is free and unencumbered software released into the public domain.

Anyone is free to copy, modify, publish, use, compile, sell, or distribute this
software, either in source code form or as a compiled binary, for any purpose,
commercial or non-commercial, and by any means.

In jurisdictions that recognize copyright laws, the author or authors of this
software dedicate any and all copyright interest in the software to the public
domain. We make this dedication for the benefit of the public at large and to
the detriment of our heirs and successors. We intend this dedication to be an
overt act of relinquishment in perpetuity of all present and future rights to
this software under copyright law.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN
ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION
WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

For more information, please refer to <https://unlicense.org/>`;

function metadata(value) {
	if (value === null || value === undefined) return "";
	if (typeof value === "string") {
		return value
			.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "")
			.replace(/\s*<>\s*/g, " ")
			.replace(/\(\s*\)/g, "")
			.replace(/\s{2,}/g, " ")
			.trim();
	}
	if (Array.isArray(value)) return value.map(metadata).filter(Boolean).join(", ");
	if (typeof value === "object") {
		const sanitized = Object.fromEntries(
			Object.entries(value)
				.filter(([key]) => !/email/i.test(key))
				.map(([key, item]) => [key, typeof item === "string" ? metadata(item) : item]),
		);
		return JSON.stringify(sanitized);
	}
	return String(value);
}

function licenseFiles(directory) {
	const result = [];
	function visit(relative) {
		const absolute = path.join(directory, relative);
		for (const entry of readdirSync(absolute, { withFileTypes: true })) {
			const child = relative ? path.join(relative, entry.name) : entry.name;
			if (entry.isDirectory()) {
				if (entry.name !== "node_modules" && entry.name !== ".git") visit(child);
			} else if (entry.isFile() && noticeFile.test(entry.name)) {
				result.push({
					source: child.split(path.sep).join("/"),
					text: readFileSync(path.join(directory, child), "utf8").trim(),
				});
			}
		}
	}
	visit("");
	return result.sort((a, b) => a.source.localeCompare(b.source));
}

function fallback(declared) {
	if (declared === "MIT" || declared === "(MIT OR Apache-2.0)" || declared === "(MIT OR CC0-1.0)") {
		return [
			{
				source: "Standard MIT terms; package-declared alternative selected where applicable",
				text: MIT,
			},
		];
	}
	if (declared === "BSD-3-Clause") return [{ source: "Standard BSD-3-Clause terms", text: BSD3 }];
	if (declared === "Apache-2.0") return [{ source: "Standard Apache-2.0 terms", text: APACHE2 }];
	if (declared === "Unlicense") return [{ source: "Standard Unlicense terms", text: UNLICENSE }];
	throw new Error(`No verified fallback terms for ${declared}`);
}

function loadPackages() {
	const json = execFileSync(
		"pnpm",
		["--filter", "mobile...", "licenses", "list", "--prod", "--long", "--json"],
		{
			cwd: root,
			encoding: "utf8",
			maxBuffer: 64 * 1024 * 1024,
		},
	);
	const inventory = JSON.parse(json);
	const packages = new Map();
	const reportedEntries = Object.values(inventory).reduce(
		(total, entries) => total + entries.length,
		0,
	);
	for (const [declared, entries] of Object.entries(inventory)) {
		for (const entry of entries) {
			for (const unresolved of entry.paths) {
				const directory = realpathSync(unresolved);
				const manifest = JSON.parse(readFileSync(path.join(directory, "package.json"), "utf8"));
				if (manifest.name !== entry.name)
					throw new Error(`Package identity mismatch: ${entry.name} versus ${manifest.name}`);
				const id = `${manifest.name}@${manifest.version}`;
				if (!packages.has(id))
					packages.set(id, {
						id,
						declared,
						authors: new Set(),
						homepages: new Set(),
						directories: new Set(),
					});
				const current = packages.get(id);
				current.directories.add(directory);
				for (const value of [entry.author, manifest.author]) {
					const author = metadata(value);
					if (author) current.authors.add(author);
				}
				if (entry.homepage) current.homepages.add(entry.homepage);
			}
		}
	}
	return {
		packages: [...packages.values()].sort((a, b) => a.id.localeCompare(b.id)),
		reportedEntries,
	};
}

function fence(text) {
	let marker = "~~~~";
	while (text.split("\n").some((line) => line.startsWith(marker))) marker += "~";
	return `${marker}text\n${text}\n${marker}`;
}

function generate(packages, reportedEntries) {
	if (reportedEntries === 0 || packages.length === 0)
		throw new Error("Production license inventory is empty");
	const groups = new Map();
	const declarations = new Map();
	let fallbackPackages = 0;
	let sourceFiles = 0;
	const rows = packages.map((current) => {
		const files = [...current.directories].flatMap((directory) => licenseFiles(directory));
		const uniqueFiles = [
			...new Map(files.map((file) => [`${file.source}\0${file.text}`, file])).values(),
		];
		const declaredOnly = uniqueFiles.length === 0;
		if (declaredOnly) fallbackPackages += 1;
		sourceFiles += uniqueFiles.length;
		const notices = declaredOnly ? fallback(current.declared) : uniqueFiles;
		const signature = JSON.stringify([current.declared, declaredOnly, notices]);
		if (!groups.has(signature))
			groups.set(signature, { declared: current.declared, declaredOnly, notices, packages: [] });
		groups.get(signature).packages.push(current.id);
		declarations.set(current.declared, (declarations.get(current.declared) ?? 0) + 1);
		return {
			current,
			signature,
			authors: [...current.authors].sort(),
			homepages: [...current.homepages].sort(),
		};
	});
	const orderedGroups = [...groups.entries()].sort((a, b) =>
		a[1].packages[0].localeCompare(b[1].packages[0]),
	);
	const identifiers = new Map(
		orderedGroups.map(([signature], index) => [
			signature,
			`n${String(index + 1).padStart(3, "0")}`,
		]),
	);
	const lines = [
		"## Declared JavaScript production graph",
		"",
		`Generated from \`pnpm --filter mobile... licenses list --prod --long --json\`. The command reported **${reportedEntries} package-name entries**, resolving to **${packages.length} installed name/version identities** in this graph. All are inventoried below even where a package is build-only; this is deliberately conservative and is not a claim that every package is present in a device bundle.`,
		"",
		"Package author/homepage fields are reproduced as supplied metadata, not independently verified copyright or endorsement claims. Personal contact fields and email addresses are not republished in that metadata. A notice marked **declared-only fallback** means the installed package supplied no standalone license/notice file; its declared terms are supplied here and its metadata attribution remains in the inventory. Those source distributions must be reconciled with their upstream notices during release-artifact review rather than silently omitted.",
		"",
		"For alternatives, this distribution selects **BSD-3-Clause** for node-forge and **MIT** for fb-dotslash and type-fest. `MIT AND Apache-2.0` is not an alternative: both supplied material-symbols notices are retained. Unmodified third-party files are not relicensed as original project code.",
		"",
		"### Identity counts by declared license",
		"",
		"| Declared license | Installed name/version identities |",
		"|---|---:|",
	];
	for (const [declared, count] of [...declarations].sort((a, b) => a[0].localeCompare(b[0])))
		lines.push(`| ${declared} | ${count} |`);
	lines.push("", "### Package inventory and attribution", "");
	for (const row of rows) {
		const links = row.homepages.length
			? `; ${row.homepages.map((url) => `[project](${url})`).join(", ")}`
			: "";
		lines.push(
			`- [${row.current.id}](#${identifiers.get(row.signature)}) — \`${row.current.declared}\`; metadata attribution: ${row.authors.length ? row.authors.join(" | ") : "not supplied"}${links}.`,
		);
	}
	lines.push("", "### Supplied license and notice texts", "");
	for (const [signature, group] of orderedGroups) {
		lines.push(
			`<a id="${identifiers.get(signature)}"></a>`,
			"",
			`#### ${identifiers.get(signature).toUpperCase()} — ${group.declared}`,
			"",
		);
		if (group.declaredOnly)
			lines.push(
				"**Declared-only fallback:** no standalone license/notice file was present in the installed package. Attribution is recorded in the inventory above.",
				"",
			);
		for (const notice of group.notices)
			lines.push(`Source: \`${notice.source}\``, "", fence(notice.text), "");
	}
	return {
		text: lines.join("\n").trimEnd(),
		counts: {
			reportedEntries,
			packages: packages.length,
			notices: groups.size,
			sourceFiles,
			fallbackPackages,
		},
	};
}

const { packages, reportedEntries } = loadPackages();
const generated = generate(packages, reportedEntries);
const document = readFileSync(outputPath, "utf8");
const startAt = document.indexOf(begin);
const endAt = document.indexOf(end);
if (startAt < 0 || endAt < 0 || endAt < startAt)
	throw new Error("Generated-notice markers are missing or malformed");
// Preserve license wording and attribution while keeping the repository free of
// inherited CRLF and trailing-space artifacts. This is formatting, not redaction.
const result =
	`${document.slice(0, startAt + begin.length)}\n\n${generated.text}\n\n${document.slice(endAt)}`
		.replace(/\r\n?/g, "\n")
		.replace(/[\t ]+$/gm, "")
		.trim()
		.concat("\n");
if (process.argv.includes("--check")) {
	if (result !== document) {
		console.error(
			"FAIL mobile third-party notices are stale; run node scripts/dev/generate-mobile-third-party-notices.mjs",
		);
		process.exit(1);
	}
} else {
	writeFileSync(outputPath, result);
}
console.log(
	`PASS mobile third-party notices: entries=${generated.counts.reportedEntries} identities=${generated.counts.packages} noticeGroups=${generated.counts.notices} sourceFiles=${generated.counts.sourceFiles} declaredOnly=${generated.counts.fallbackPackages}`,
);
