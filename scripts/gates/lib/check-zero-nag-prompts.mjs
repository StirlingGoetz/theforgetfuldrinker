// Story 5.5 zero-nag gate (NFR-2; AC And) — lib for
// scripts/gates/check-zero-nag-prompts.mjs. Exactly ONE proactive prompt is
// allowed in the product: the Story 5.5 one-time milestone suggestion. Every
// other proactive-prompt shape (in-app review/rating APIs, push/notification
// scheduling, badge counters, delayed-prompt timers, solicitation copy in
// user-facing channels) fails closed unless the carrying surface is explicitly
// registered — and the only registered non-milestone surfaces are the
// OS-native DISCARD/DESTRUCTIVE CONFIRMS, declared NON-PROMPTS because they
// answer an explicit user action (never proactive, never silently
// whitelisted). Story delete-logged-pour (2026-11-06 founder request) adds
// the detail page's ONE user-initiated destructive-delete confirm to the SAME
// declared class — the root contract's rule ("any future prompt-shaped
// surface must be added to that registry explicitly or the gate fails
// closed") is exactly what this entry executes; the sanctioned-prompt count
// stays ONE.
//
// Judged surfaces (production only — never test/mock files): apps/mobile/app/**,
// apps/mobile/src/** (the strings table IS a judged copy channel here, unlike
// the threshold gate's sanctuary), packages/ui-native/src/**. Copy judgment
// uses Unicode letter-TOKEN semantics (the judged unit is the whole letter
// token, never the character: `preview` is not `review`, `moderate` is not
// `rate`). Registry bindings are fail-closed: a registry entry that does not
// exist, or no longer binds its declared shape, is itself a violation.
//
// Invariants (scripts/gates/AGENTS.md): optional [target-root]; VIOLATION: per
// offender naming file+shape; non-zero exit; non-vacuous — a zero-file scan can
// never pass; counters printed and positive.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { classifySource, makeReporter, walkSources } from "./scan.mjs";

const GATE_NAME = "zero-nag-prompts";

/** The registry: every sanctioned prompt surface and every declared NON-PROMPT. */
const REGISTRY = [
	{
		file: "apps/mobile/app/(tabs)/palate.tsx",
		kind: "sanctioned-prompt",
		bind: /milestoneSuggestion(Headline|CtaLabel)/,
		bindLabel: "the frozen milestone suggestion copy usage",
		justification:
			"the ONE sanctioned proactive prompt (FR-34): the first Full View milestone suggestion — dismissal persists record-owned, suppression wins when automatic backup is configured",
	},
	{
		file: "apps/mobile/app/log/new.tsx",
		kind: "declared-non-prompt",
		bind: /Alert\.alert/,
		bindLabel: "its OS-native discard confirm (Alert.alert)",
		justification:
			"user-initiated dirty-exit discard confirmation (Story 3.8): an OS-native answer to an explicit user exit action, never proactive",
	},
	{
		file: "apps/mobile/app/entry/[id]/edit.tsx",
		kind: "declared-non-prompt",
		bind: /Alert\.alert/,
		bindLabel: "its OS-native discard confirm (Alert.alert)",
		justification:
			"user-initiated dirty-exit discard confirmation (Story 4.8): an OS-native answer to an explicit user exit action, never proactive",
	},
	{
		file: "apps/mobile/app/entry/[id].tsx",
		kind: "declared-non-prompt",
		bind: /Alert\.alert/,
		bindLabel: "its OS-native destructive-delete confirm (Alert.alert)",
		justification:
			"user-initiated destructive-delete confirmation (Story delete-logged-pour, 2026-11-06 founder request): an OS-native answer to an explicit Delete tap, the SAME declared discard-confirm class, never proactive",
	},
];

/** Zero-match detector classes over production source text. */
const CODE_DETECTORS = [
	{
		class: "in-app-review-rating-api",
		re: /StoreReview|requestReview|InAppReview|RatingDialog|promptReview|SKStoreReview/,
	},
	{
		class: "push-notification-scheduling",
		re: /scheduleNotification|presentNotificationAsync|setNotificationHandler|expo-notifications|registerForPushNotifications|getDevicePushToken/,
	},
	{
		class: "badge-counter",
		re: /setBadgeCount|applicationIconBadgeNumber|badgeCount|BadgeNumber/,
	},
	{
		class: "delayed-prompt-timer",
		re: /promptAfterDelay|DelayedPrompt|showPromptAfter|promptDelay|schedulePrompt/,
	},
	{ class: "os-alert", re: /Alert\.alert/ },
];

/** Solicitation copy classes judged in user-facing copy channels. */
const SOLICITATION_TOKENS = new Set([
	"enjoying",
	"enjoy",
	"rate",
	"rated",
	"rating",
	"ratings",
	"review",
	"reviews",
	"reviewed",
	"reviewing",
]);

/** Whole letter tokens (Unicode \p{L} runs), lowercased — never characters. */
export function letterTokens(text) {
	return [...text.matchAll(/\p{L}+/gu)].map((m) => m[0].toLowerCase());
}

/** Judge ONE copy value → the solicitation tokens it carries (letter-token semantics). */
export function judgeCopy(value) {
	return letterTokens(value).filter((token) => SOLICITATION_TOKENS.has(token));
}

/** Judge ONE source text → every prompt-shaped API class it trips. */
export function judgeCode(source) {
	const hits = [];
	for (const detector of CODE_DETECTORS) {
		const match = detector.re.exec(source);
		if (match !== null) hits.push({ class: detector.class, match: match[0] });
	}
	return hits;
}

/** Parse the tab-indented `key: "value"` cells of the strings table. */
export function parseStringsCells(source) {
	const cells = [];
	for (const match of source.matchAll(
		/^\t([A-Za-z_$][\w$]*)\s*:\s*"((?:[^"\\]|\\.)*)"\s*,?\s*$/gm,
	)) {
		cells.push({ key: match[1], value: match[2] });
	}
	return cells;
}

function prevNonSpace(text, from) {
	for (let i = from - 1; i >= 0; i--) {
		if (!/\s/.test(text[i])) return { ch: text[i], index: i };
	}
	return null;
}

function nextNonSpace(text, from) {
	for (let i = from; i < text.length; i++) {
		if (!/\s/.test(text[i])) return { ch: text[i], index: i };
	}
	return null;
}

const USER_FACING_PROPS = ["accessibilityLabel", "accessibilityHint", "placeholder"];
const NAMED_PROP_RE = new RegExp(
	`(?:^|[^A-Za-z])(${USER_FACING_PROPS.join("|")})\\s*=\\s*\\{?\\s*$`,
);

function isExcluded(relPath, base) {
	if (base.endsWith(".d.ts")) return true;
	if (base.includes(".test.") || base.includes(".render.test.")) return true;
	if (relPath.includes("__mocks__")) return true;
	return false;
}

/** The whole scan over one root: registry binding + code classes + copy channels. */
export function scanRoot(root, add) {
	const stringsPath = path.join(root, "apps", "mobile", "src", "strings", "en.ts");
	const appDir = path.join(root, "apps", "mobile", "app");
	const srcDir = path.join(root, "apps", "mobile", "src");
	const sharedUiDir = path.join(root, "packages", "ui-native", "src");
	const stringsModuleDir = path.join(root, "apps", "mobile", "src", "strings");

	// Channel A — the externalized copy table is a JUDGED copy channel (the
	// zero-nag gate owns the solicitation-copy class; the threshold gate's
	// sanctuary rule is that gate's own scope decision).
	let copyCellsChecked = 0;
	if (!fs.existsSync(stringsPath)) {
		add(
			"apps/mobile/src/strings/en.ts",
			"the strings table is missing — the user-facing copy channel cannot be judged",
		);
	} else {
		const cells = parseStringsCells(fs.readFileSync(stringsPath, "utf8"));
		copyCellsChecked = cells.length;
		if (cells.length === 0) {
			add(path.relative(root, stringsPath), "zero copy cells parsed (gate would pass vacuously)");
		}
		for (const cell of cells) {
			const tokens = judgeCopy(cell.value);
			if (tokens.length > 0) {
				add(
					path.relative(root, stringsPath),
					`solicitation copy in strings cell "${cell.key}" (tokens: ${tokens.join(", ")}): ${JSON.stringify(cell.value)}`,
				);
			}
		}
	}

	// Channels B/C — JSX text nodes + user-facing prop/brace literals, and the
	// prompt-shaped API classes over every production source file.
	let filesScanned = 0;
	let jsxTextsChecked = 0;
	let propLiteralsChecked = 0;
	let braceLiteralsChecked = 0;
	const codeHitsByFile = new Map();
	function* corpus() {
		for (const dir of [appDir, srcDir, sharedUiDir]) {
			if (!fs.existsSync(dir)) continue;
			for (const file of walkSources(dir)) {
				const rel = path.relative(root, file);
				if (isExcluded(rel, path.basename(file))) continue;
				if (file.startsWith(stringsModuleDir + path.sep)) continue; // channel A owns it
				yield file;
			}
		}
	}
	for (const file of corpus()) {
		filesScanned += 1;
		const rel = path.relative(root, file);
		const src = fs.readFileSync(file, "utf8");
		for (const hit of judgeCode(src)) {
			const list = codeHitsByFile.get(rel) ?? [];
			list.push(hit);
			codeHitsByFile.set(rel, list);
		}
		const { code, strings } = classifySource(file);
		const judgeInline = (value, channel) => {
			const tokens = judgeCopy(value);
			if (tokens.length > 0) {
				add(
					rel,
					`solicitation copy in user-facing ${channel} (tokens: ${tokens.join(", ")}): ${JSON.stringify(value)}`,
				);
			}
		};
		for (const m of code.matchAll(/>([^<>{}]*)<(?=\/)/g)) {
			if (m.index > 0 && code[m.index - 1] === "=") continue; // `=>` arrow
			const value = src
				.slice(m.index + 1, m.index + 1 + m[1].length)
				.replace(/\s+/g, " ")
				.trim();
			if (value.length === 0) continue;
			jsxTextsChecked += 1;
			judgeInline(value, "JSX text node");
		}
		for (const s of strings) {
			const prefix = src.slice(Math.max(0, s.start - 96), s.start);
			if (NAMED_PROP_RE.test(prefix)) {
				propLiteralsChecked += 1;
				judgeInline(s.content, "named user-facing prop literal");
				continue;
			}
			if (s.content.trim().length === 0) continue;
			const open = prevNonSpace(code, s.start);
			if (!open || open.ch !== "{") continue;
			const before = prevNonSpace(code, open.index);
			if (before && before.ch === "=") continue;
			const close = nextNonSpace(code, s.end + 1);
			if (!close || close.ch !== "}") continue;
			braceLiteralsChecked += 1;
			judgeInline(s.content, "JSX expression-brace literal");
		}
	}
	if (filesScanned === 0) {
		add(
			"apps/mobile/{app,src} + packages/ui-native/src",
			"no scannable source files (vacuous scan)",
		);
	}

	// Registry binding — fail-closed on every entry, then honor declared
	// NON-PROMPTS and flag every unexplained prompt-shaped hit.
	let sanctionedPrompts = 0;
	let declaredNonPrompts = 0;
	let honoredHits = 0;
	for (const entry of REGISTRY) {
		const abs = path.join(root, entry.file);
		if (!fs.existsSync(abs)) {
			add(
				entry.file,
				`the registry names ${entry.kind} "${entry.file}" which does not exist — the gate fails closed`,
			);
			continue;
		}
		const src = fs.readFileSync(abs, "utf8");
		if (!entry.bind.test(src)) {
			add(
				entry.file,
				`the registry ${entry.kind} "${entry.file}" no longer binds ${entry.bindLabel} — the whitelist drifted (fail-closed)`,
			);
			continue;
		}
		if (entry.kind === "sanctioned-prompt") sanctionedPrompts += 1;
		else declaredNonPrompts += 1;
	}
	let unexplainedHits = 0;
	for (const [rel, hits] of codeHitsByFile) {
		const entry = REGISTRY.find((candidate) => candidate.file === rel);
		for (const hit of hits) {
			let honored = false;
			if (entry?.kind === "declared-non-prompt" && hit.class === "os-alert") {
				honored = entry.bind.test(fs.readFileSync(path.join(root, entry.file), "utf8"));
			}
			if (honored) {
				honoredHits += 1;
				continue;
			}
			unexplainedHits += 1;
			add(
				rel,
				`unexplained proactive-prompt shape ${hit.class} (match ${JSON.stringify(hit.match)}) — every prompt-shaped surface must be registered, never silently whitelisted`,
			);
		}
	}

	return {
		filesScanned,
		copyCellsChecked,
		jsxTextsChecked,
		propLiteralsChecked,
		braceLiteralsChecked,
		registryEntries: REGISTRY.length,
		sanctionedPrompts,
		declaredNonPrompts,
		honoredHits,
		unexplainedHits,
	};
}

function parseArgs(argv) {
	let plant = null;
	let selftest = false;
	let root = null;
	for (let index = 0; index < argv.length; index += 1) {
		const arg = argv[index];
		if (arg === "--plant") {
			plant = argv[index + 1];
			index += 1;
		} else if (arg === "--selftest") {
			selftest = true;
		} else if (root === null) {
			root = arg;
		}
	}
	return { plant, selftest, root };
}

/** A minimal production-shaped scratch root whose registry binds exactly. */
function writeScratchRoot(base, { milestoneBound = true, stringsCells = [] } = {}) {
	const root = path.join(base, "root");
	const palateDir = path.join(root, "apps", "mobile", "app", "(tabs)");
	const logDir = path.join(root, "apps", "mobile", "app", "log");
	const detailDir = path.join(root, "apps", "mobile", "app", "entry");
	const editDir = path.join(root, "apps", "mobile", "app", "entry", "[id]");
	const stringsDir = path.join(root, "apps", "mobile", "src", "strings");
	for (const dir of [palateDir, logDir, detailDir, editDir, stringsDir])
		fs.mkdirSync(dir, { recursive: true });
	fs.writeFileSync(
		path.join(palateDir, "palate.tsx"),
		milestoneBound
			? [
					'import { strings } from "../../src/strings/en.ts";',
					"export const promptHeadline = strings.milestoneSuggestionHeadline;",
					"export const promptCta = strings.milestoneSuggestionCtaLabel;",
					"",
				].join("\n")
			: 'import { Text } from "react-native";\nexport const placeholder = <Text>palate</Text>;\n',
	);
	fs.writeFileSync(
		path.join(logDir, "new.tsx"),
		'import { Alert } from "react-native";\nexport const confirmDiscard = () => Alert.alert("Discard entry");\n',
	);
	fs.writeFileSync(
		path.join(detailDir, "[id].tsx"),
		'import { Alert } from "react-native";\nexport const confirmDelete = () => Alert.alert("Delete this pour?");\n',
	);
	fs.writeFileSync(
		path.join(editDir, "edit.tsx"),
		'import { Alert } from "react-native";\nexport const confirmDiscard = () => Alert.alert("Discard changes?");\n',
	);
	const cells = [
		'\tmilestoneSuggestionHeadline: "Your palate is taking shape — protect it",',
		'\tmilestoneSuggestionCtaLabel: "Set up automatic backups",',
		...stringsCells.map(([key, value]) => `\t${key}: ${JSON.stringify(value)},`),
	];
	fs.writeFileSync(
		path.join(stringsDir, "en.ts"),
		`export const strings = {\n${cells.join("\n")}\n};\n`,
	);
	return root;
}

function selftest() {
	// Closed detector/registry/vacuity cases — every expected verdict hand-pinned.
	let checked = 0;
	let failed = 0;
	const expect = (label, ok) => {
		console.log(`  selftest case: ${label} → ${ok ? "ok" : "MISMATCH"}`);
		if (!ok) failed += 1;
	};

	// (1) detector-class positives: every class fires on its planted shape.
	const positives = new Map(
		judgeCode(
			[
				"StoreReview.requestReview();",
				"scheduleNotificationAsync(new Date());",
				"await Notifications.setBadgeCountAsync(3);",
				"promptAfterDelay(5000);",
				'Alert.alert("Rate us");',
			].join("\n"),
		).map((hit) => [hit.class, hit.match]),
	);
	expect(
		"detector-class positives (review/push/badge/timer/alert)",
		positives.size === 5 &&
			positives.get("in-app-review-rating-api") === "StoreReview" &&
			positives.get("push-notification-scheduling") === "scheduleNotification" &&
			positives.get("badge-counter") === "setBadgeCount" &&
			positives.get("delayed-prompt-timer") === "promptAfterDelay" &&
			positives.get("os-alert") === "Alert.alert",
	);
	checked += 1;

	// (2) detector negatives — letter-TOKEN semantics for copy, API-shape for code.
	expect(
		"copy negatives: preview/moderate/overview never trip the review/rate classes",
		judgeCopy("The preview shows a moderate overview of your records").length === 0,
	);
	expect(
		"copy positive: enjoying/rate-class solicitation fires on the whole tokens",
		judgeCopy("Enjoying the app? Rate us!").join(",") === "enjoying,rate",
	);
	expect(
		"code negatives: bare Alert and LinkPreview shapes stay unmatched",
		judgeCode("const Preview = LinkPreviewContext; // Alert").length === 0,
	);
	checked += 1;

	const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "zero-nag-gate-selftest-"));
	try {
		const cleanRoot = writeScratchRoot(scratch);
		const cleanViolations = [];
		const cleanCounters = scanRoot(cleanRoot, (subject, detail) =>
			cleanViolations.push({ subject, detail }),
		);

		// (3) registry binding: a MISSING sanctioned surface fails closed.
		const missingRoot = writeScratchRoot(scratch, { milestoneBound: true });
		fs.rmSync(path.join(missingRoot, "apps", "mobile", "app", "(tabs)", "palate.tsx"));
		const missingViolations = [];
		scanRoot(missingRoot, (subject, detail) => missingViolations.push({ subject, detail }));
		expect(
			"registry binding: a missing sanctioned prompt surface FAILS closed",
			missingViolations.some(
				(v) =>
					v.subject.includes("palate.tsx") &&
					v.detail.includes("which does not exist") &&
					v.detail.includes("fails closed"),
			),
		);
		checked += 1;

		// (4) declared NON-PROMPTS honored: the three user-initiated confirms
		// (capture discard, detail delete, edit discard) are never flagged, and
		// the clean root has ZERO unexplained hits (the sanctioned milestone
		// surface binds, so nothing else fires).
		expect(
			"declared NON-PROMPT honored: the three user-initiated confirms never flagged, clean root passes",
			cleanViolations.length === 0 &&
				cleanCounters.honoredHits === 3 &&
				cleanCounters.sanctionedPrompts === 1 &&
				cleanCounters.declaredNonPrompts === 3,
		);
		checked += 1;

		// (5) test-file exclusion: planted prompt shapes in test/mock files are
		// never scanned (never flagged, never counted).
		const excludedRoot = writeScratchRoot(scratch);
		fs.mkdirSync(path.join(excludedRoot, "apps", "mobile", "src", "__mocks__"), {
			recursive: true,
		});
		fs.writeFileSync(
			path.join(excludedRoot, "apps", "mobile", "src", "__mocks__", "expo-notifications.ts"),
			"export const scheduleNotificationAsync = () => undefined;\n",
		);
		fs.writeFileSync(
			path.join(excludedRoot, "apps", "mobile", "src", "nag.test.ts"),
			"export const nag = () => StoreReview.requestReview();\n",
		);
		const excludedViolations = [];
		const excludedCounters = scanRoot(excludedRoot, (subject, detail) =>
			excludedViolations.push({ subject, detail }),
		);
		expect(
			"test-file exclusion: planted hits in .test./__mocks__ files never flagged",
			excludedViolations.length === 0 &&
				excludedCounters.filesScanned === cleanCounters.filesScanned &&
				excludedCounters.unexplainedHits === 0,
		);
		checked += 1;

		// (6) vacuity: a zero-file scan can never pass.
		const emptyRoot = path.join(scratch, "empty");
		fs.mkdirSync(emptyRoot, { recursive: true });
		const emptyViolations = [];
		scanRoot(emptyRoot, (subject, detail) => emptyViolations.push({ subject, detail }));
		expect(
			"vacuity: a zero-file scan fails closed",
			emptyViolations.some((v) => v.detail.includes("no scannable source files")),
		);
		checked += 1;

		// (7) ambiguity fail-closed: an UNREGISTERED prompt-shaped surface is a
		// violation naming it — never silently whitelisted.
		const ambiguousRoot = writeScratchRoot(scratch);
		fs.writeFileSync(
			path.join(ambiguousRoot, "apps", "mobile", "app", "(tabs)", "profile.tsx"),
			'import StoreReview from "expo-store-review";\nexport const nudge = () => StoreReview.requestReview();\n',
		);
		const ambiguousViolations = [];
		scanRoot(ambiguousRoot, (subject, detail) => ambiguousViolations.push({ subject, detail }));
		expect(
			"ambiguity fail-closed: an unregistered prompt-shaped surface is named and fails",
			ambiguousViolations.some(
				(v) => v.subject.includes("profile.tsx") && v.detail.includes("in-app-review-rating-api"),
			),
		);
		checked += 1;

		// (8) counter positivity: the clean-root counters are real and positive.
		expect(
			"counter positivity: files scanned > 0, registry = 4, sanctioned = 1, non-prompts = 3",
			cleanCounters.filesScanned > 0 &&
				cleanCounters.registryEntries === 4 &&
				cleanCounters.sanctionedPrompts === 1 &&
				cleanCounters.declaredNonPrompts === 3 &&
				cleanCounters.copyCellsChecked === 2,
		);
		checked += 1;
	} finally {
		fs.rmSync(scratch, { recursive: true, force: true });
	}

	console.log(`checked=${checked}`);
	if (checked !== 8 || failed > 0) {
		console.log(`VIOLATION: zero-nag-gate selftest semantics drifted (${failed} mismatched cases)`);
		process.exit(1);
	}
	console.log(
		`PASS ${GATE_NAME} --selftest (one sanctioned proactive prompt; three declared non-prompts)`,
	);
}

function plantedArm(kind) {
	// Planted-violation arm: the scratch root is the well-formed production
	// shape (the sanctioned milestone surface binds; the three user-initiated
	// discard/delete confirms are declared NON-PROMPTS) PLUS the planted
	// offender — the scan must FAIL with a named VIOLATION naming the planted
	// offender and never the sanctioned surface. The arm IS the red
	// demonstration: exit non-zero.
	const scratch = fs.mkdtempSync(path.join(os.tmpdir(), `zero-nag-gate-plant-${kind}-`));
	// 5.5 REMEDIATION WAVE 1 (testquality finding 5.5.gate-plant-scratch-leak,
	// explicit reason): process.exit never runs finally blocks, so every
	// terminal exit inside the try must clean the scratch root FIRST — a
	// planted arm may never leak its mkdtemp root under os.tmpdir(). The
	// finally below remains for thrown-scan paths.
	const cleanupScratch = () => fs.rmSync(scratch, { recursive: true, force: true });
	try {
		let root;
		let offenderNeedle;
		if (kind === "review") {
			root = writeScratchRoot(scratch);
			fs.writeFileSync(
				path.join(root, "apps", "mobile", "app", "settings.tsx"),
				'import StoreReview from "expo-store-review";\nexport const nudge = () => StoreReview.requestReview();\n',
			);
			offenderNeedle = "settings.tsx";
		} else if (kind === "badge") {
			root = writeScratchRoot(scratch);
			fs.writeFileSync(
				path.join(root, "apps", "mobile", "app", "(tabs)", "catalog.tsx"),
				"export const mark = async () => Notifications.setBadgeCountAsync(3);\n",
			);
			offenderNeedle = "catalog.tsx";
		} else if (kind === "timer") {
			root = writeScratchRoot(scratch);
			fs.writeFileSync(
				path.join(root, "apps", "mobile", "app", "entry", "[id].tsx"),
				"export const later = () => promptAfterDelay(5000);\n",
			);
			offenderNeedle = "[id].tsx";
		} else if (kind === "copy") {
			root = writeScratchRoot(scratch, {
				stringsCells: [["plantedNag", "Enjoying the app? Rate us five stars!"]],
			});
			offenderNeedle = "plantedNag";
		} else if (kind === "drop-sanctioned") {
			root = writeScratchRoot(scratch, { milestoneBound: false });
			offenderNeedle = "palate.tsx";
		} else {
			console.log("VIOLATION: --plant expects review, badge, timer, copy, or drop-sanctioned");
			cleanupScratch();
			process.exit(1);
		}
		const violations = [];
		const counters = scanRoot(root, (subject, detail) => violations.push({ subject, detail }));
		const named = violations.filter((v) => `${v.subject} ${v.detail}`.includes(offenderNeedle));
		const sanctionedFlagged =
			kind !== "drop-sanctioned" &&
			violations.some((v) => v.subject.includes("(tabs)") && v.subject.includes("palate.tsx"));
		console.log(`planted ${kind} scan counters: ${JSON.stringify(counters)}`);
		for (const violation of violations)
			console.log(`VIOLATION: ${GATE_NAME}: ${violation.subject}: ${violation.detail}`);
		if (violations.length === 0 || named.length === 0 || sanctionedFlagged) {
			console.log(
				`VIOLATION: planted ${kind} arm did not fail with the right named violation — the gate is broken`,
			);
			cleanupScratch();
			process.exit(1);
		}
		// The arm IS the red demonstration: it exits non-zero with the named VIOLATION.
		cleanupScratch();
		process.exit(1);
	} finally {
		fs.rmSync(scratch, { recursive: true, force: true });
	}
}

function main() {
	const { plant, selftest: selftestFlag, root: rootArg } = parseArgs(process.argv.slice(2));
	if (selftestFlag) {
		selftest();
		return;
	}
	if (plant !== null) {
		plantedArm(plant);
		return;
	}
	const root = rootArg ?? path.resolve(import.meta.dirname, "..", "..", "..");
	const r = makeReporter(GATE_NAME);
	const counters = scanRoot(root, (subject, detail) => r.add(subject, detail));
	console.log(
		`scanned ${counters.filesScanned} source files, ${counters.copyCellsChecked} copy-table cells, ${counters.jsxTextsChecked} JSX text nodes, ${counters.propLiteralsChecked} named prop literals, ${counters.braceLiteralsChecked} brace literals; registry ${counters.registryEntries} entries (sanctioned prompts ${counters.sanctionedPrompts}, declared non-prompts ${counters.declaredNonPrompts}, honored hits ${counters.honoredHits}, unexplained hits ${counters.unexplainedHits})`,
	);
	r.finish(
		"exactly one sanctioned proactive prompt (the milestone suggestion); the user-initiated discard/delete confirms are declared NON-PROMPTS; zero unexplained prompt-shaped surfaces",
	);
}

main();
