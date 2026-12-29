// Local consistency gate for the prepared public website.
// scripts/gates/check-public-website.sh wrapper. Node built-ins only.
//
// Proves, fail-closed:
//   - the required static payload exists (landing, privacy, stylesheet, icon, screenshots, .nojekyll);
//   - the copied icon is byte-identical to the app artwork master;
//   - every local link/asset/fragment resolves, with no external or root-relative target;
//   - no scripts, forms, frames, trackers, external resources, third-party fonts or
//     live/launch claims are present;
//   - the hosted privacy page mirrors the complete 18-block app policy exactly and in
//     order (docs/privacy-policy.md and the frozen en.ts cells must also agree);
//   - operator, effective/update dates and GitHub Pages visitor-IP logging are present
//     as separate website additions;
//   - README/SECURITY/publication-checklist and the DOX registration are present.
//
// Usage:
//   check-public-website.sh [REPO_ROOT]          main scan
//   check-public-website.sh --selftest           closed fixture selftest
//   check-public-website.sh --plant KIND         broken-link|directory-link|broken-anchor|tracking|missing-disclosure|policy-drift
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
	fixtureBoundary,
	fixtureWorkerHome,
	superviseFixtures,
	writeLine,
} from "./public-website-fixture-owner.mjs";

const GATE_NAME = "public-website";
// Pin the reviewed code 27 captures so unrelated images cannot enter a deployment.
const SCREENSHOTS = new Map([
	[
		"website/assets/log-a-pour.png",
		"23dffcc763231a399226726c564c8bda6e1b11893c0220f1695adadc1a1a28f9",
	],
	["website/assets/finish.png", "2822e9f90012d4e95d79c06375743fe955466506ae7be916f8173cca562ff333"],
	[
		"website/assets/tasting-notes.png",
		"2a3f3b79113efe55f505505cb73a2e934b0d306ee507fd9d2dbe027cf6dfcb32",
	],
	["website/assets/palate.png", "5bef05197971752b026111f04496be18dc9622fd93e106f1f3094f52be1a0a32"],
]);
const REQUIRED_SITE_FILES = [
	"website/index.html",
	"website/privacy/index.html",
	"website/styles.css",
	"website/assets/icon.svg",
	"website/.nojekyll",
	...SCREENSHOTS.keys(),
];
const REQUIRED_REPO_FILES = [
	"README.md",
	"SECURITY.md",
	"docs/publication-checklist.md",
	"docs/privacy-policy.md",
	"apps/mobile/src/strings/en.ts",
	"apps/mobile/assets/images/icon.source.svg",
	"website/AGENTS.md",
	"AGENTS.md",
];
const POLICY_KEYS = [
	["privacyPolicyTitle", "h1"],
	["privacyPolicyIntro", "p"],
	["privacyLocalHeading", "h2"],
	["privacyLocalBody", "p"],
	["privacyFilesHeading", "h2"],
	["privacyFilesBody", "p"],
	["privacySharesHeading", "h2"],
	["privacySharesBody", "p"],
	["privacyRecipientsHeading", "h2"],
	["privacyRecipientsBody", "p"],
	["privacyCacheHeading", "h2"],
	["privacyCacheBody", "p"],
	["privacyRetentionHeading", "h2"],
	["privacyRetentionBody", "p"],
	["privacyRemovalBody", "p"],
	["privacyFeedbackHeading", "h2"],
	["privacyFeedbackBody", "p"],
	["privacyContactAddress", "p"],
];
const REQUIRED_DISCLOSURES = [
	["operator", "Stirling Goetz"],
	["effective date", "Effective 10 December 2026"],
	["last-updated date", "Last updated 10 December 2026"],
	["GitHub Pages visitor-IP logging", "visitor IP addresses"],
];
const REQUIRED_CLAIM_NEGATIVES = ["not publicly released"];
const REQUIRED_CHECKLIST_TOKENS = [
	"open issues",
	"review",
	"retained logs",
	"gh-pages",
	"website/index.html",
	"website/privacy/index.html",
	"website/styles.css",
	"website/assets/icon.svg",
	"website/.nojekyll",
	...SCREENSHOTS.keys(),
	"website/AGENTS.md",
	"repository metadata",
];
const REQUIRED_README_TOKENS = [
	"SECURITY.md",
	"docs/publication-checklist.md",
	"not publicly released",
];
const REQUIRED_SECURITY_TOKENS = ["GitHub security advisory", "Do not disclose", "private"];
const REQUIRED_ROOT_AGENTS_TOKENS = [
	"website/AGENTS.md",
	"check-public-website.sh",
	"docs/publication-checklist.md",
];
const ALLOWED_SITE_EXTENSIONS = new Set([".html", ".css", ".svg", ".png"]);
const ALLOWED_SITE_FILES = new Set([...REQUIRED_SITE_FILES, "website/AGENTS.md"]);

function normalize(text) {
	return text.replace(/\s+/g, " ").trim();
}

const NAMED_ENTITIES = {
	amp: "&",
	lt: "<",
	gt: ">",
	quot: '"',
	apos: "'",
	nbsp: " ",
};

function decodeEntities(text) {
	return text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, body) => {
		if (body[0] === "#") {
			const hex = body[1] === "x" || body[1] === "X";
			const value = Number.parseInt(hex ? body.slice(2) : body.slice(1), hex ? 16 : 10);
			return Number.isFinite(value) ? String.fromCodePoint(value) : match;
		}
		return NAMED_ENTITIES[body.toLowerCase()] ?? match;
	});
}

function textOf(fragment) {
	return normalize(decodeEntities(fragment.replace(/<[^>]*>/g, " ")));
}

function stripComments(html) {
	return html.replace(/<!--[\s\S]*?-->/g, "");
}

function isInside(parent, child) {
	const relative = path.relative(parent, child);
	return relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative));
}

function readIfFile(file) {
	try {
		return fs.statSync(file).isFile() ? fs.readFileSync(file, "utf8") : null;
	} catch {
		return null;
	}
}

/** Parse the tab-indented `key: "value"` cells of the strings table. */
function parseStringsCells(source) {
	const cells = new Map();
	for (const match of source.matchAll(
		/^\t([A-Za-z_$][\w$]*)\s*:\s*"((?:[^"\\]|\\.)*)"\s*,?\s*$/gm,
	)) {
		cells.set(match[1], JSON.parse(`"${match[2]}"`));
	}
	return cells;
}

/** Parse the canonical Markdown policy into ordered heading/paragraph blocks. */
function parsePolicyMarkdown(source) {
	const blocks = [];
	let paragraph = [];
	const flush = () => {
		if (paragraph.length > 0) {
			blocks.push({ tag: "p", text: normalize(paragraph.join(" ")) });
			paragraph = [];
		}
	};
	for (const line of source.split(/\r?\n/)) {
		if (line.startsWith("# ")) {
			flush();
			blocks.push({ tag: "h1", text: normalize(line.slice(2)) });
		} else if (line.startsWith("## ")) {
			flush();
			blocks.push({ tag: "h2", text: normalize(line.slice(3)) });
		} else if (line.trim() === "") {
			flush();
		} else {
			paragraph.push(line.trim());
		}
	}
	flush();
	return blocks;
}

function extractBlocks(fragment) {
	const blocks = [];
	for (const match of fragment.matchAll(/<(h1|h2|h3|h4|p)\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
		blocks.push({ tag: match[1].toLowerCase(), text: textOf(match[2]) });
	}
	return blocks;
}

function extractElement(html, tag, id) {
	const re = new RegExp(`<${tag}\\b[^>]*\\bid=["']${id}["'][^>]*>([\\s\\S]*?)<\\/${tag}>`, "i");
	const match = html.match(re);
	return match ? match[1] : null;
}

function idExists(html, fragment) {
	try {
		const decoded = decodeURIComponent(fragment);
		return new RegExp(`\\bid=["']${decoded.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["']`).test(html);
	} catch {
		return false;
	}
}

function walkFiles(dir, out = []) {
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		const full = path.join(dir, entry.name);
		if (entry.isSymbolicLink()) {
			out.push({ path: full, kind: "symlink" });
		} else if (entry.isDirectory()) {
			walkFiles(full, out);
		} else {
			out.push({ path: full, kind: entry.isFile() ? "file" : "other" });
		}
	}
	return out;
}

function firstDifference(actual, expected) {
	const length = Math.max(actual.length, expected.length);
	for (let index = 0; index < length; index += 1) {
		const a = actual[index];
		const e = expected[index];
		if (!a || !e || a.tag !== e.tag || a.text !== e.text) {
			return {
				index,
				key: POLICY_KEYS[index]?.[0] ?? "unexpected-block",
				contact: index === POLICY_KEYS.length - 1 ? " CONTACT-1" : "",
			};
		}
	}
	return null;
}

function validateLinkTarget(siteDir, pageAbs, raw, add, counters) {
	const value = raw.trim();
	if (value === "") {
		add(path.relative(siteDir, pageAbs), "empty link or asset target");
		return;
	}
	const hashIndex = value.indexOf("#");
	const rawPath = hashIndex === -1 ? value : value.slice(0, hashIndex);
	const fragment = hashIndex === -1 ? "" : value.slice(hashIndex + 1);
	if (rawPath === "") {
		counters.anchorsChecked += 1;
		const pageHtml = readIfFile(pageAbs) ?? "";
		if (!idExists(pageHtml, fragment)) {
			add(path.relative(siteDir, pageAbs), `broken same-page anchor target #${fragment}`);
		}
		return;
	}
	if (/^[a-z][a-z0-9+.-]*:/i.test(rawPath) || rawPath.startsWith("//")) {
		add(
			path.relative(siteDir, pageAbs),
			`external or non-local target is not allowed: ${JSON.stringify(value)}`,
		);
		return;
	}
	if (rawPath.startsWith("/")) {
		add(
			path.relative(siteDir, pageAbs),
			`root-relative target breaks the project Pages path: ${JSON.stringify(value)}`,
		);
		return;
	}
	let decoded = rawPath;
	try {
		decoded = decodeURIComponent(rawPath);
	} catch {
		// Keep the raw form; the existence check below still fails closed.
	}
	const resolved = path.resolve(path.dirname(pageAbs), decoded);
	if (!isInside(siteDir, resolved)) {
		add(
			path.relative(siteDir, pageAbs),
			`target escapes the website payload: ${JSON.stringify(value)}`,
		);
		return;
	}
	let stat = null;
	try {
		stat = fs.statSync(resolved);
	} catch {
		stat = null;
	}
	if (stat?.isDirectory()) {
		add(
			path.relative(siteDir, pageAbs),
			`directory target is not portable: ${JSON.stringify(value)} — link to its index.html explicitly`,
		);
		return;
	}
	if (!stat?.isFile()) {
		add(
			path.relative(siteDir, pageAbs),
			`broken local target: ${JSON.stringify(value)} (resolved ${path.relative(siteDir, resolved)})`,
		);
		return;
	}
	counters.linksChecked += 1;
	if (fragment !== "") {
		counters.anchorsChecked += 1;
		if (path.extname(resolved).toLowerCase() === ".html") {
			const targetHtml = readIfFile(resolved) ?? "";
			if (!idExists(targetHtml, fragment)) {
				add(
					path.relative(siteDir, pageAbs),
					`broken anchor target ${JSON.stringify(value)} — #${fragment} not found in ${path.relative(siteDir, resolved)}`,
				);
			}
		}
	}
}

function validateHtmlPage(siteDir, pageAbs, add, counters) {
	const raw = readIfFile(pageAbs);
	if (raw === null) {
		add(path.relative(siteDir, pageAbs), "required page is unreadable");
		return null;
	}
	counters.pagesScanned += 1;
	const rel = path.relative(siteDir, pageAbs);
	const html = stripComments(raw);
	if (!/^\s*<!doctype\s+html>/i.test(raw)) {
		add(rel, "missing <!doctype html>");
	}
	if (!/<html\b[^>]*\blang=["']en["']/i.test(raw)) {
		add(rel, 'missing <html lang="en">');
	}
	if (!/<meta\b[^>]*\bcharset=["']utf-8["']/i.test(raw)) {
		add(rel, "missing UTF-8 charset declaration");
	}
	if (
		!/<meta\b[^>]*\bname=["']viewport["'][^>]*\bcontent=["'][^"']*width=device-width/i.test(raw)
	) {
		add(rel, "missing responsive viewport declaration");
	}
	if (!/<title>\s*\S[\s\S]*?<\/title>/i.test(raw)) {
		add(rel, "missing non-empty <title>");
	}
	if (!/<link\b[^>]*\brel=["'][^"']*stylesheet[^"']*["'][^>]*>/i.test(raw)) {
		add(rel, "missing stylesheet link");
	}
	for (const landmark of ["header", "nav", "main", "footer"]) {
		if (!new RegExp(`<${landmark}\\b`, "i").test(html)) {
			add(rel, `missing <${landmark}> landmark`);
		}
	}
	if (!/\bhref=["']#main["']/i.test(html)) {
		add(rel, "missing skip link target #main");
	}
	const h1Count = (html.match(/<h1\b/gi) ?? []).length;
	if (h1Count !== 1) {
		add(rel, `expected exactly one <h1>, found ${h1Count}`);
	}
	const h2Count = (html.match(/<h2\b/gi) ?? []).length;
	if (h2Count < 1) {
		add(rel, "missing <h2> content sections");
	}

	const prohibited = [
		[/<script\b/i, "script element (dependency-free static site)"],
		[/<form\b/i, "form element (no collection surface)"],
		[/<iframe\b/i, "iframe element"],
		[/<object\b/i, "object element"],
		[/<embed\b/i, "embed element"],
		[/<video\b/i, "video element"],
		[/<audio\b/i, "audio element"],
		[/<base\b/i, "base element"],
		[/<style\b/i, "inline style element (use styles.css)"],
		[/<meta\b[^>]*http-equiv=["']?refresh/i, "meta refresh redirect"],
		[/\sjavascript:/i, "javascript: target"],
		[/\son[a-z]+\s*=/i, "inline event handler"],
		[/\bhttps?:\/\//i, "external URL resource"],
	];
	for (const [pattern, label] of prohibited) {
		if (pattern.test(html)) add(rel, `prohibited resource: ${label}`);
	}
	const claims = html.match(
		/\b(?:available now|download now|now live|released today|get it on)\b|Google Play|App Store|TestFlight/gi,
	);
	if (claims) {
		add(rel, `live/launch claim is not allowed: ${JSON.stringify(claims[0])}`);
	}
	for (const match of html.matchAll(/<link\b([^>]*)>/gi)) {
		const attrs = match[1];
		const relMatch = attrs.match(/\brel=["']([^"']+)["']/i);
		if (!relMatch) {
			add(rel, "link element without rel");
			continue;
		}
		const rels = relMatch[1].toLowerCase().split(/\s+/).filter(Boolean);
		if (rels.some((token) => token !== "stylesheet" && token !== "icon")) {
			add(rel, `unsupported link rel: ${JSON.stringify(relMatch[1])}`);
		}
	}
	for (const match of html.matchAll(/<img\b([^>]*)>/gi)) {
		if (!/\balt\s*=/i.test(match[1])) {
			add(rel, "image without alt attribute");
		}
	}
	// Tokenize real start tags and whole attributes so quoted data cannot impersonate
	// a target. HTML permits unquoted values; judge those and empty targets too.
	for (const tag of html.matchAll(/<[a-z][a-z0-9:-]*\b(?:"[^"]*"|'[^']*'|[^'">])*>/gi)) {
		for (const attr of tag[0].matchAll(
			/[\t\n\f\r ]+([^\t\n\f\r "'<>/=]+)(?:[\t\n\f\r ]*=[\t\n\f\r ]*(?:"([^"]*)"|'([^']*)'|([^\t\n\f\r "'=<>`]+)))?/g,
		)) {
			if (!/^(?:href|src)$/i.test(attr[1])) continue;
			validateLinkTarget(
				siteDir,
				pageAbs,
				decodeEntities(attr[2] ?? attr[3] ?? attr[4] ?? ""),
				add,
				counters,
			);
		}
	}
	return html;
}

export function scanSite(root, add) {
	const counters = {
		pagesScanned: 0,
		linksChecked: 0,
		anchorsChecked: 0,
		policyBlocksChecked: 0,
		disclosuresChecked: 0,
		assetsChecked: 0,
		cssChecked: 0,
		checklistTokens: 0,
		siteFiles: 0,
	};
	const siteDir = path.join(root, "website");

	for (const rel of REQUIRED_SITE_FILES) {
		const full = path.join(root, rel);
		let isFile = false;
		try {
			isFile = fs.statSync(full).isFile();
		} catch {
			isFile = false;
		}
		if (!isFile) add(rel, "required file missing");
	}
	for (const rel of REQUIRED_REPO_FILES) {
		if (readIfFile(path.join(root, rel)) === null) add(rel, "required file missing");
	}
	if (!fs.existsSync(siteDir)) {
		add("website", "website directory missing — the gate cannot pass vacuously");
		return counters;
	}

	// Payload safety and dependency-freedom.
	const entries = walkFiles(siteDir);
	counters.siteFiles = entries.length;
	for (const entry of entries) {
		const rel = path.relative(root, entry.path);
		if (entry.kind === "symlink") {
			add(rel, "symlink inside the website payload is not allowed");
			continue;
		}
		if (entry.kind !== "file") {
			add(rel, "non-file website payload entry");
			continue;
		}
		const ext = path.extname(entry.path).toLowerCase();
		const base = path.basename(entry.path);
		if (!ALLOWED_SITE_FILES.has(rel)) {
			add(rel, "unexpected file in the explicit website payload");
		}
		if (base !== ".nojekyll" && base !== "AGENTS.md" && !ALLOWED_SITE_EXTENSIONS.has(ext)) {
			add(rel, `unexpected website payload file type ${JSON.stringify(ext)}`);
		}
		if (SCREENSHOTS.has(rel)) {
			const digest = createHash("sha256").update(fs.readFileSync(entry.path)).digest("hex");
			if (digest !== SCREENSHOTS.get(rel)) add(rel, "screenshot differs from approved capture");
			else counters.assetsChecked += 1;
		}
		if (base === ".nojekyll" && fs.statSync(entry.path).size !== 0) {
			add(rel, ".nojekyll must stay zero-byte");
		}
		if (base === "package.json") add(rel, "website payload must stay dependency-free");
		if (base === ".github") add(rel, "repository metadata is not part of the website payload");
	}
	for (const bannedDir of [".github", "node_modules"]) {
		const banned = path.join(siteDir, bannedDir);
		if (fs.existsSync(banned)) {
			add(
				path.relative(root, banned),
				"repository/tool metadata is not part of the website payload",
			);
		}
	}

	// Artwork copy must be byte-identical to the app master.
	const master = path.join(root, "apps/mobile/assets/images/icon.source.svg");
	const copy = path.join(root, "website/assets/icon.svg");
	try {
		if (fs.readFileSync(master).equals(fs.readFileSync(copy))) {
			counters.assetsChecked += 1;
		} else {
			add(
				"website/assets/icon.svg",
				"icon copy differs from apps/mobile/assets/images/icon.source.svg",
			);
		}
	} catch {
		add("website/assets/icon.svg", "icon copy cannot be compared to the app artwork master");
	}
	const svg = readIfFile(copy);
	if (svg !== null) {
		// SVG namespace declarations are identifiers, not fetched resources.
		const svgScan = svg.replace(
			/https?:\/\/(?:www\.w3\.org\/2000\/svg|www\.w3\.org\/1999\/xlink)/g,
			"",
		);
		for (const [pattern, label] of [
			[/<script\b/i, "script element"],
			[/<foreignObject\b/i, "foreignObject"],
			[/\son[a-z]+\s*=/i, "inline event handler"],
			[/\bhttps?:\/\//i, "external URL"],
		]) {
			if (pattern.test(svgScan))
				add("website/assets/icon.svg", `prohibited SVG resource: ${label}`);
		}
	}

	// Stylesheet restrictions.
	const css = readIfFile(path.join(siteDir, "styles.css"));
	if (css === null) {
		add("website/styles.css", "required stylesheet missing");
	} else {
		counters.cssChecked += 1;
		for (const [pattern, label] of [
			[/@import\b/i, "@import"],
			[/@font-face\b/i, "third-party @font-face"],
			[/url\(/i, "url() resource"],
			[/\bhttps?:\/\//i, "external URL"],
		]) {
			if (pattern.test(css)) add("website/styles.css", `prohibited stylesheet resource: ${label}`);
		}
	}

	const htmlFiles = entries
		.filter((entry) => entry.kind === "file" && path.extname(entry.path).toLowerCase() === ".html")
		.map((entry) => entry.path)
		.sort();
	if (htmlFiles.length < 2) {
		add(
			"website",
			`expected at least two HTML pages, found ${htmlFiles.length} (vacuous scan refused)`,
		);
	}

	const pages = new Map();
	for (const pageAbs of htmlFiles) {
		const html = validateHtmlPage(siteDir, pageAbs, add, counters);
		if (html !== null) pages.set(path.relative(siteDir, pageAbs), html);
	}
	if (counters.linksChecked === 0) {
		add("website", "zero local links/assets resolved (vacuous scan refused)");
	}

	// Landing-page status must be explicit and non-live.
	const landing = pages.get("index.html") ?? "";
	const landingText = normalize(decodeEntities(landing.replace(/<[^>]*>/g, " ")));
	for (const required of REQUIRED_CLAIM_NEGATIVES) {
		if (!landingText.includes(required)) {
			add("website/index.html", `missing status wording: ${JSON.stringify(required)}`);
		}
	}
	if (!/(?:href)=["']privacy\/index\.html["']/i.test(landing)) {
		add("website/index.html", "landing page does not link to explicit privacy/index.html");
	}
	if (/(?:href)=["'](?:\.\/|privacy\/)["']/i.test(landing)) {
		add("website/index.html", "landing navigation must use explicit index.html targets");
	}

	// Policy parity: en.ts cells, canonical Markdown and the hosted article must agree.
	const enSource = readIfFile(path.join(root, "apps/mobile/src/strings/en.ts"));
	const markdown = readIfFile(path.join(root, "docs/privacy-policy.md"));
	const privacyPage = pages.get(path.join("privacy", "index.html")) ?? "";
	if (enSource !== null && markdown !== null && privacyPage !== "") {
		const cells = parseStringsCells(enSource);
		const expected = [];
		for (const [key, tag] of POLICY_KEYS) {
			const value = cells.get(key);
			if (typeof value !== "string") {
				add("apps/mobile/src/strings/en.ts", `missing frozen privacy cell ${JSON.stringify(key)}`);
			} else {
				expected.push({ tag, text: normalize(value) });
			}
		}
		counters.policyBlocksChecked = expected.length;
		if (expected.length !== POLICY_KEYS.length) {
			add("apps/mobile/src/strings/en.ts", "the complete 18-block app policy cannot be assembled");
		}
		const markdownBlocks = parsePolicyMarkdown(markdown);
		const markdownDiff = firstDifference(markdownBlocks, expected);
		if (markdownDiff) {
			add(
				"docs/privacy-policy.md",
				`app policy sources disagree at block ${markdownDiff.index}: ${markdownDiff.key}${markdownDiff.contact} (text omitted)`,
			);
		}
		const article = extractElement(privacyPage, "article", "app-policy");
		if (article === null) {
			add("website/privacy/index.html", "missing #app-policy article");
		} else {
			for (const [pattern, label] of [
				[/<br\b/i, "line-break furniture"],
				[/<a\b/i, "link inside the mirrored policy text"],
				[/<(?:ul|ol|li|div|section|blockquote|table)\b/i, "non-policy block structure"],
			]) {
				if (pattern.test(article)) {
					add("website/privacy/index.html", `mirrored policy contains ${label}`);
				}
			}
			const policyTags = [...article.matchAll(/<\/?([a-z][a-z0-9:-]*)\b/gi)].map((match) =>
				match[1].toLowerCase(),
			);
			const unexpectedTag = policyTags.find((tag) => !["h1", "h2", "p"].includes(tag));
			if (unexpectedTag) {
				add(
					"website/privacy/index.html",
					`mirrored policy contains unexpected nested markup <${unexpectedTag}>`,
				);
			}
			const articleBlocks = extractBlocks(article);
			if (articleBlocks.length !== POLICY_KEYS.length) {
				add(
					"website/privacy/index.html",
					`mirrored policy has ${articleBlocks.length} blocks, expected ${POLICY_KEYS.length}`,
				);
			}
			const siteDiff = firstDifference(articleBlocks, expected);
			if (siteDiff) {
				add(
					"website/privacy/index.html",
					`policy block ${siteDiff.index} drifted: ${siteDiff.key}${siteDiff.contact} (text omitted)`,
				);
			}
			const articleText = normalize(decodeEntities(article.replace(/<[^>]*>/g, " ")));
			for (const [label, value] of REQUIRED_DISCLOSURES) {
				if (articleText.includes(value)) {
					add(
						"website/privacy/index.html",
						`website disclosure (${label}) is interleaved with the app policy instead of separate`,
					);
				}
			}
		}
	}

	// Separate website disclosures.
	const websiteSection = extractElement(privacyPage, "section", "website-policy");
	if (websiteSection === null) {
		add("website/privacy/index.html", "missing #website-policy section");
	} else {
		const sectionText = normalize(decodeEntities(websiteSection.replace(/<[^>]*>/g, " ")));
		for (const [label, value] of REQUIRED_DISCLOSURES) {
			if (sectionText.includes(value)) {
				counters.disclosuresChecked += 1;
			} else {
				add(
					"website/privacy/index.html",
					`missing required website disclosure (${label}): ${JSON.stringify(value)}`,
				);
			}
		}
	}

	// Manual publication checklist carries the explicit payload and exclusions.
	const checklist = readIfFile(path.join(root, "docs/publication-checklist.md"));
	if (checklist !== null) {
		const normalized = normalize(checklist);
		for (const token of REQUIRED_CHECKLIST_TOKENS) {
			if (normalized.includes(token)) {
				counters.checklistTokens += 1;
			} else {
				add(
					"docs/publication-checklist.md",
					`missing required publication step/token: ${JSON.stringify(token)}`,
				);
			}
		}
	}
	const readme = readIfFile(path.join(root, "README.md"));
	if (readme !== null) {
		for (const token of REQUIRED_README_TOKENS) {
			if (!normalize(readme).includes(token)) {
				add("README.md", `missing required project/status token: ${JSON.stringify(token)}`);
			}
		}
	}
	const security = readIfFile(path.join(root, "SECURITY.md"));
	if (security !== null) {
		for (const token of REQUIRED_SECURITY_TOKENS) {
			if (!normalize(security).includes(token)) {
				add("SECURITY.md", `missing required private-reporting token: ${JSON.stringify(token)}`);
			}
		}
	}
	const rootAgents = readIfFile(path.join(root, "AGENTS.md"));
	if (rootAgents !== null) {
		for (const token of REQUIRED_ROOT_AGENTS_TOKENS) {
			if (!rootAgents.includes(token)) {
				add("AGENTS.md", `missing website DOX/ownership token: ${JSON.stringify(token)}`);
			}
		}
	}
	if (counters.policyBlocksChecked < POLICY_KEYS.length) {
		add("website/privacy/index.html", "complete 18-block policy parity was not proven");
	}
	if (counters.disclosuresChecked < REQUIRED_DISCLOSURES.length) {
		add("website/privacy/index.html", "complete website disclosure set was not proven");
	}
	if (counters.checklistTokens < REQUIRED_CHECKLIST_TOKENS.length) {
		add(
			"docs/publication-checklist.md",
			"complete publication payload/exclusion checklist was not proven",
		);
	}
	return counters;
}

function makeReporter(name) {
	let violations = 0;
	return {
		add(subject, detail) {
			writeLine(`VIOLATION: ${name}: ${subject}: ${detail}`);
			violations += 1;
		},
		finish(summary) {
			if (violations > 0) {
				writeLine(`${name}: FAIL (${violations} violation(s))`);
				return false;
			}
			writeLine(`PASS ${name}: ${summary}`);
			return true;
		},
	};
}

const COPY_INTO_FIXTURE = [
	"website",
	"docs/privacy-policy.md",
	"docs/publication-checklist.md",
	"README.md",
	"SECURITY.md",
	"AGENTS.md",
	"apps/mobile/src/strings/en.ts",
	"apps/mobile/assets/images/icon.source.svg",
];

async function makeFixtureRoot(realRoot, label) {
	const home = fixtureWorkerHome();
	if (!home) throw new Error("fixture supervisor required");
	const scratch = fs.mkdtempSync(path.join(home, `${label}-`));
	try {
		const root = path.join(scratch, "root");
		fs.mkdirSync(root, { recursive: true });
		for (const rel of COPY_INTO_FIXTURE) {
			const source = path.join(realRoot, rel);
			const target = path.join(root, rel);
			fs.mkdirSync(path.dirname(target), { recursive: true });
			fs.cpSync(source, target, { recursive: true });
			if (rel === COPY_INTO_FIXTURE[0]) await fixtureBoundary("copy");
		}
		return { scratch, root };
	} catch (error) {
		if (!cleanupFixture(scratch)) writeLine("VIOLATION: public-website: FIXTURE-CLEANUP-FAILED");
		throw error;
	}
}

function collect(root) {
	const violations = [];
	const counters = scanSite(root, (subject, detail) => violations.push({ subject, detail }));
	return { violations, counters };
}

function hasViolation(result, needle) {
	return result.violations.some((violation) => violation.detail.includes(needle));
}

function rewrite(file, transform) {
	const source = fs.readFileSync(file, "utf8");
	fs.writeFileSync(file, transform(source));
}

function cleanupFixture(scratch) {
	try {
		fs.rmSync(scratch, { recursive: true, force: true });
		return !fs.existsSync(scratch);
	} catch {
		return false;
	}
}

async function fixtureCase(realRoot, label, mutate, expected) {
	const { scratch, root } = await makeFixtureRoot(realRoot, label);
	let result = null;
	let error = null;
	let cleaned = false;
	try {
		if (mutate) mutate(root);
		await fixtureBoundary("scan");
		result = collect(root);
	} catch (caught) {
		error = caught;
	} finally {
		cleaned = cleanupFixture(scratch);
	}
	if (!cleaned) {
		return {
			ok: false,
			result: { violations: [{ subject: label, detail: "FIXTURE-CLEANUP-FAILED" }], counters: {} },
			label: `${label} fixture cleanup`,
		};
	}
	if (error) {
		return {
			ok: false,
			result: {
				violations: [{ subject: label, detail: `fixture case threw (details omitted)` }],
				counters: {},
			},
			label,
		};
	}
	if (expected === "clean") {
		const c = result.counters;
		const positive =
			c.pagesScanned === 2 &&
			c.linksChecked > 0 &&
			c.anchorsChecked > 0 &&
			c.policyBlocksChecked === 18 &&
			c.disclosuresChecked === REQUIRED_DISCLOSURES.length &&
			c.assetsChecked === 1 + SCREENSHOTS.size;
		const acceptedForms =
			label !== "accepted-target-forms" || (c.linksChecked === 25 && c.anchorsChecked === 5);
		return {
			ok: result.violations.length === 0 && positive && acceptedForms,
			result,
			cleaned,
			label: `${label} stays green`,
		};
	}
	const found = hasViolation(result, expected);
	return { ok: result.violations.length > 0 && found, result, cleaned, label };
}

async function selftest() {
	const realRoot = path.resolve(import.meta.dirname, "..", "..", "..");
	const cases = [
		await fixtureCase(realRoot, "clean", null, "clean"),
		await fixtureCase(
			realRoot,
			"broken-link",
			(root) =>
				rewrite(path.join(root, "website/index.html"), (html) =>
					html.replace("</main>", '<p><a href="missing-page.html">Broken fixture</a></p>\n</main>'),
				),
			"broken local target",
		),
		await fixtureCase(
			realRoot,
			"directory-link",
			(root) =>
				rewrite(path.join(root, "website/index.html"), (html) =>
					html.replace("</main>", '<p><a href="privacy/">Directory fixture</a></p>\n</main>'),
				),
			"directory target",
		),
		await fixtureCase(
			realRoot,
			"broken-anchor",
			(root) =>
				rewrite(path.join(root, "website/index.html"), (html) =>
					html.replace("</main>", '<p><a href="#missing-anchor">Anchor fixture</a></p>\n</main>'),
				),
			"broken same-page anchor target",
		),
		await fixtureCase(
			realRoot,
			"tracking",
			(root) =>
				rewrite(path.join(root, "website/index.html"), (html) =>
					html.replace(
						"</body>",
						'<script src="https://example.invalid/tracker.js"></script>\n</body>',
					),
				),
			"prohibited resource",
		),
		await fixtureCase(
			realRoot,
			"missing-disclosure",
			(root) =>
				rewrite(path.join(root, "website/privacy/index.html"), (html) =>
					html.replace(
						"        <p>When this site is served through GitHub Pages, GitHub records visitor IP addresses for security purposes as described in GitHub's own privacy statement. This site does not receive or store those logs.</p>\n",
						"",
					),
				),
			"missing required website disclosure",
		),
		await fixtureCase(
			realRoot,
			"policy-drift",
			(root) =>
				rewrite(path.join(root, "website/privacy/index.html"), (html) =>
					html.replace("is an offline tasting journal", "is an online tasting journal"),
				),
			"policy block",
		),
		await fixtureCase(
			realRoot,
			"missing-file",
			(root) => fs.rmSync(path.join(root, "website/.nojekyll"), { force: true }),
			"required file missing",
		),
		await fixtureCase(
			realRoot,
			"asset-mismatch",
			(root) => fs.appendFileSync(path.join(root, "website/assets/icon.svg"), "\n<!-- drift -->\n"),
			"icon copy differs",
		),
		await fixtureCase(
			realRoot,
			"screenshot-mismatch",
			(root) => fs.appendFileSync(path.join(root, "website/assets/finish.png"), "drift"),
			"screenshot differs from approved capture",
		),
		await fixtureCase(
			realRoot,
			"empty-site",
			(root) => fs.rmSync(path.join(root, "website"), { recursive: true, force: true }),
			"required file missing",
		),
		await fixtureCase(
			realRoot,
			"unquoted-href",
			(root) =>
				rewrite(path.join(root, "website/index.html"), (html) =>
					html.replace("</main>", "<a href=missing-page.html>Missing page</a>" + "\n</main>"),
				),
			"broken local target",
		),
		await fixtureCase(
			realRoot,
			"unquoted-src",
			(root) =>
				rewrite(path.join(root, "website/index.html"), (html) =>
					html.replace("</main>", '<img src=missing-image.svg alt="Missing image">' + "\n</main>"),
				),
			"broken local target",
		),
		await fixtureCase(
			realRoot,
			"unquoted-anchor",
			(root) =>
				rewrite(path.join(root, "website/index.html"), (html) =>
					html.replace("</main>", "<a href=#missing-anchor>Missing anchor</a>" + "\n</main>"),
				),
			"broken same-page anchor target",
		),
		await fixtureCase(
			realRoot,
			"unquoted-cross-anchor",
			(root) =>
				rewrite(path.join(root, "website/index.html"), (html) =>
					html.replace(
						"</main>",
						"<a href=privacy/index.html#missing-anchor>Missing anchor</a>" + "\n</main>",
					),
				),
			"broken anchor target",
		),
		await fixtureCase(
			realRoot,
			"unquoted-directory",
			(root) =>
				rewrite(path.join(root, "website/index.html"), (html) =>
					html.replace("</main>", "<a href=privacy/>Directory</a>" + "\n</main>"),
				),
			"directory target",
		),
		await fixtureCase(
			realRoot,
			"spaced-unquoted-href",
			(root) =>
				rewrite(path.join(root, "website/index.html"), (html) =>
					html.replace("</main>", "<a HREF = missing-page.html>Missing page</a>" + "\n</main>"),
				),
			"broken local target",
		),
		await fixtureCase(
			realRoot,
			"empty-href",
			(root) =>
				rewrite(path.join(root, "website/index.html"), (html) =>
					html.replace("</main>", '<a href="">Empty target</a>' + "\n</main>"),
				),
			"empty link or asset target",
		),
		await fixtureCase(
			realRoot,
			"valueless-src",
			(root) =>
				rewrite(path.join(root, "website/index.html"), (html) =>
					html.replace("</main>", '<img src alt="Empty target">' + "\n</main>"),
				),
			"empty link or asset target",
		),
		await fixtureCase(
			realRoot,
			"accepted-target-forms",
			(root) =>
				rewrite(path.join(root, "website/index.html"), (html) =>
					html.replace(
						"</main>",
						'<a href=privacy/index.html>Privacy</a><a href=privacy/index.html#main>Privacy main</a><a href=#main>Main</a><img src=assets/icon.svg alt="Icon"><a href=\'index.html\' data-note=" href=missing-page.html">Home</a>' +
							"\n</main>",
					),
				),
			"clean",
		),
	];
	let checked = 0;
	let failed = 0;
	for (const result of cases) {
		checked += 1;
		writeLine(
			`  selftest case: ${result.label} → ${result.ok ? "expected verdict" : "MISMATCH"} (violations=${result.result.violations.length})`,
		);
		if (!result.ok) {
			failed += 1;
			for (const violation of result.result.violations.slice(0, 3)) {
				writeLine(`    observed: ${violation.subject}: ${violation.detail}`);
			}
		}
	}
	writeLine(
		`checked=${checked} fixtures-cleaned=${cases.filter((result) => result.cleaned).length}`,
	);
	if (checked !== 20 || failed > 0) {
		writeLine("VIOLATION: public-website selftest semantics drifted");
		process.exitCode = 1;
		return;
	}
	writeLine(`PASS ${GATE_NAME} --selftest`);
}

const PLANTED_EXPECTATIONS = {
	"broken-link": "broken local target",
	"directory-link": "directory target",
	"broken-anchor": "broken same-page anchor target",
	tracking: "prohibited resource",
	"missing-disclosure": "missing required website disclosure",
	"policy-drift": "policy block",
};

async function plantedArm(kind) {
	const realRoot = path.resolve(import.meta.dirname, "..", "..", "..");
	const expected = PLANTED_EXPECTATIONS[kind];
	const { scratch, root } = await makeFixtureRoot(realRoot, `plant-${kind}`);
	try {
		if (kind === "broken-link") {
			rewrite(path.join(root, "website/index.html"), (html) =>
				html.replace("</main>", '<p><a href="missing-page.html">Broken fixture</a></p>\n</main>'),
			);
		} else if (kind === "directory-link") {
			rewrite(path.join(root, "website/index.html"), (html) =>
				html.replace("</main>", '<p><a href="privacy/">Directory fixture</a></p>\n</main>'),
			);
		} else if (kind === "broken-anchor") {
			rewrite(path.join(root, "website/index.html"), (html) =>
				html.replace("</main>", '<p><a href="#missing-anchor">Anchor fixture</a></p>\n</main>'),
			);
		} else if (kind === "tracking") {
			rewrite(path.join(root, "website/index.html"), (html) =>
				html.replace(
					"</body>",
					'<script src="https://example.invalid/tracker.js"></script>\n</body>',
				),
			);
		} else if (kind === "missing-disclosure") {
			rewrite(path.join(root, "website/privacy/index.html"), (html) =>
				html.replace(
					"        <p>When this site is served through GitHub Pages, GitHub records visitor IP addresses for security purposes as described in GitHub's own privacy statement. This site does not receive or store those logs.</p>\n",
					"",
				),
			);
		} else {
			rewrite(path.join(root, "website/privacy/index.html"), (html) =>
				html.replace("is an offline tasting journal", "is an online tasting journal"),
			);
		}
		await fixtureBoundary("scan");
		const result = collect(root);
		writeLine(`planted ${kind} scan counters: ${JSON.stringify(result.counters)}`);
		for (const violation of result.violations) {
			writeLine(`VIOLATION: ${GATE_NAME}: ${violation.subject}: ${violation.detail}`);
		}
		if (!hasViolation(result, expected)) {
			writeLine(
				`VIOLATION: ${GATE_NAME}: planted ${kind} arm did not produce the expected named violation ${JSON.stringify(expected)} — the gate is broken`,
			);
		}
	} finally {
		if (!cleanupFixture(scratch)) {
			writeLine(`VIOLATION: ${GATE_NAME}: planted ${kind} FIXTURE-CLEANUP-FAILED`);
		}
	}
	// The planted arm IS the red demonstration: exit non-zero with named violations.
	process.exitCode = 1;
}

function parseArgs(argv) {
	let selftestFlag = false;
	let plant = null;
	let root = null;
	for (let index = 0; index < argv.length; index += 1) {
		const arg = argv[index];
		if (arg === "--selftest") {
			selftestFlag = true;
		} else if (arg === "--plant") {
			plant = argv[index + 1] ?? null;
			index += 1;
		} else if (root === null) {
			root = arg;
		}
	}
	return { selftestFlag, plant, root };
}

async function main() {
	const home = fixtureWorkerHome();
	const args = process.argv.slice(2, home ? -2 : undefined);
	const { selftestFlag, plant, root: rootArg } = parseArgs(args);
	if ((selftestFlag || plant !== null) && !home) {
		await superviseFixtures(import.meta.filename, args);
		return;
	}
	if (selftestFlag) {
		await selftest();
		return;
	}
	if (plant !== null) {
		if (!(plant in PLANTED_EXPECTATIONS)) {
			writeLine(
				`VIOLATION: ${GATE_NAME}: --plant expects one of ${Object.keys(PLANTED_EXPECTATIONS).join(", ")}`,
			);
			process.exitCode = 1;
			return;
		}
		await plantedArm(plant);
		return;
	}
	const root = rootArg ?? path.resolve(import.meta.dirname, "..", "..", "..");
	const reporter = makeReporter(GATE_NAME);
	const counters = scanSite(root, (subject, detail) => reporter.add(subject, detail));
	writeLine(
		`scanned pages=${counters.pagesScanned} links=${counters.linksChecked} anchors=${counters.anchorsChecked} policyBlocks=${counters.policyBlocksChecked} disclosures=${counters.disclosuresChecked} assets=${counters.assetsChecked} css=${counters.cssChecked} checklistTokens=${counters.checklistTokens} siteFiles=${counters.siteFiles}`,
	);
	const ok = reporter.finish(
		"static website structure, local targets, prohibited-resource bans, privacy parity and hosting disclosures",
	);
	if (!ok) process.exitCode = 1;
}

try {
	await main();
} catch {
	writeLine("VIOLATION: public-website: scan/fixture failed (details omitted)");
	process.exitCode = 1;
} finally {
	if (fixtureWorkerHome() && process.connected) process.disconnect();
}
