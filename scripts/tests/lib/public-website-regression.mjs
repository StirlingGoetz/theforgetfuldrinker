// Capture all child diagnostics privately; never print policy/contact payloads.
import { fork } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {
	fixtureWorkerHome,
	superviseFixtures,
	writeLine,
} from "../../gates/lib/public-website-fixture-owner.mjs";

const ORIGINAL_CASES = [
	"clean stays green",
	"broken-link",
	"directory-link",
	"broken-anchor",
	"tracking",
	"missing-disclosure",
	"policy-drift",
	"missing-file",
	"asset-mismatch",
	"empty-site",
];
const PLANTS = {
	"broken-link": ["index.html", 'broken local target: "missing-page.html"'],
	"directory-link": ["index.html", 'directory target is not portable: "privacy/"'],
	"broken-anchor": ["index.html", "broken same-page anchor target #missing-anchor"],
	tracking: ["index.html", "prohibited resource: script element"],
	"missing-disclosure": [
		"website/privacy/index.html",
		"missing required website disclosure (GitHub Pages visitor-IP logging)",
	],
	"policy-drift": ["website/privacy/index.html", "policy block 1 drifted: privacyPolicyIntro"],
};
const COPY = [
	"website",
	"docs/privacy-policy.md",
	"docs/publication-checklist.md",
	"README.md",
	"SECURITY.md",
	"AGENTS.md",
	"apps/mobile/src/strings/en.ts",
	"apps/mobile/assets/images/icon.source.svg",
	"scripts/gates/check-public-website.sh",
	"scripts/gates/lib/check-public-website.mjs",
	"scripts/gates/lib/public-website-fixture-owner.mjs",
];
const active = new Set();
let stopping = false;
let checked = 0;
let cleanupChecks = 0;
function requireProof(ok, label) {
	if (!ok) throw new Error(label);
}
function copySource(root, destination) {
	for (const rel of COPY) {
		const target = path.join(destination, rel);
		fs.mkdirSync(path.dirname(target), { recursive: true });
		fs.cpSync(path.join(root, rel), target, { recursive: true });
	}
}
function childRun(file, args, tmp, interrupt = null) {
	requireProof(!stopping, "runner interrupted");
	return new Promise((resolve, reject) => {
		const child = fork(file, args, {
			env: { ...process.env, TMPDIR: tmp, TMP: tmp, TEMP: tmp },
			stdio: ["ignore", "pipe", "pipe", "ipc"],
		});
		active.add(child);
		let output = "";
		let reached = false;
		let timedOut = false;
		let forced = null;
		const timeout = setTimeout(() => {
			timedOut = true;
			child.kill("SIGTERM");
			forced = setTimeout(() => child.kill("SIGKILL"), 7000);
		}, 20000);
		const capture = (chunk) => {
			output += chunk.toString();
			if (output.length > 262144) {
				timedOut = true;
				child.kill("SIGTERM");
			}
		};
		child.stdout.on("data", capture);
		child.stderr.on("data", capture);
		child.on("message", (message) => {
			if (message?.type !== "fixture-boundary") return;
			if (interrupt && message.phase === interrupt.phase && !reached) {
				reached = true;
				child.kill(interrupt.signal);
			} else if (child.connected) child.send({ type: "fixture-continue" });
		});
		child.once("error", () => {
			clearTimeout(timeout);
			if (forced) clearTimeout(forced);
			active.delete(child);
			reject(new Error("child launch failed"));
		});
		child.once("close", (code, signal) => {
			clearTimeout(timeout);
			if (forced) clearTimeout(forced);
			active.delete(child);
			if (stopping) reject(new Error("runner interrupted"));
			else resolve({ code, signal, output, reached, timedOut });
		});
	});
}
function validPlant(kind, result) {
	const [subject, offender] = PLANTS[kind];
	const counters = result.output.match(/^planted [\w-]+ scan counters: (.+)$/m);
	let positive = false;
	try {
		const c = JSON.parse(counters?.[1] ?? "null");
		positive = c.pagesScanned === 2 && c.linksChecked > 0 && c.policyBlocksChecked === 18;
	} catch {
		/* A malformed/missing counter is never positive evidence. */
	}
	return (
		result.code === 1 &&
		!result.timedOut &&
		positive &&
		result.output
			.split("\n")
			.some((line) => line.startsWith(`VIOLATION: public-website: ${subject}: ${offender}`)) &&
		!result.output.includes("the gate is broken") &&
		!result.output.includes("FIXTURE-CLEANUP-FAILED") &&
		result.output.includes("fixture-owner: created=1 cleaned=1")
	);
}
function emptyScratch(tmp) {
	requireProof(fs.readdirSync(tmp).length === 0, "owned child scratch was not removed");
	cleanupChecks += 1;
}
function proof(label) {
	checked += 1;
	writeLine(`PASS public-website regression: ${label}`);
}

function staticPresentation(root) {
	const css = fs.readFileSync(path.join(root, "website/styles.css"), "utf8");
	const variables = Object.fromEntries(
		[...css.matchAll(/(--[\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]),
	);
	const luminance = (hex) => {
		const rgb = hex
			.slice(1)
			.match(/../g)
			.map((c) => Number.parseInt(c, 16) / 255)
			.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
		return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
	};
	for (const hover of [false, true]) {
		const winners = new Map();
		for (const rule of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
			for (const selector of rule[1].split(",").map((s) => s.trim())) {
				if (
					![
						"a",
						"a:hover",
						"a:focus-visible",
						".skip-link",
						".skip-link:hover",
						".skip-link:focus",
					].includes(selector)
				)
					continue;
				if (selector.includes(":hover") && !hover) continue;
				const specificity =
					(selector.match(/[.:]/g) ?? []).length * 10 + (selector.startsWith("a") ? 1 : 0);
				for (const declaration of rule[2].matchAll(/([\w-]+):\s*([^;]+);/g)) {
					if ((winners.get(declaration[1])?.specificity ?? -1) > specificity) continue;
					winners.set(declaration[1], { specificity, value: declaration[2].trim() });
				}
			}
		}
		const value = (key) => winners.get(key)?.value;
		requireProof(
			value("color") === "var(--on-accent)" && value("background") === "var(--accent)",
			"skip-link cascade contrast",
		);
		requireProof(
			value("top") === "1rem" && value("outline") === "3px solid var(--accent)",
			"skip-link focus visibility",
		);
		const a = luminance(variables["--on-accent"]),
			b = luminance(variables["--accent"]);
		requireProof(
			(Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) >= 4.5,
			"skip-link text contrast ratio",
		);
	}
	for (const page of ["index.html", "privacy/index.html"]) {
		const html = fs.readFileSync(path.join(root, "website", page), "utf8");
		requireProof(
			/<a class="skip-link" href="#main">/.test(html) && /<main id="main"/.test(html),
			"skip-link activation target",
		);
		requireProof(
			html.includes(`href="${page.startsWith("privacy/") ? "../" : ""}styles.css"`),
			"shared stylesheet wiring",
		);
	}
	proof(
		"static focus/focus+hover cascade, >=4.5 contrast and activation targets on both pages (browser/AT pending)",
	);
}

function localLayout(root, home) {
	const checklist = fs.readFileSync(path.join(root, "docs/publication-checklist.md"), "utf8");
	const expected = [
		"index.html",
		"privacy/index.html",
		"styles.css",
		"assets/icon.svg",
		".nojekyll",
		"assets/log-a-pour.png",
		"assets/finish.png",
		"assets/tasting-notes.png",
		"assets/palate.png",
	];
	const mappings = [...checklist.matchAll(/^\| `website\/([^`]+)` \| `([^`]+)` \|$/gm)];
	requireProof(
		mappings.length === expected.length &&
			mappings.every((m, i) => m[1] === expected[i] && m[2] === expected[i]),
		"nine exact payload-root mappings",
	);
	requireProof(
		checklist.includes(
			"explicitly approved public repository visibility and GitHub Pages publication",
		) &&
			checklist.includes("necessary managed-deployment permission") &&
			checklist.includes("legacy branch-source mechanism") &&
			checklist.includes("branch root (`/`)"),
		"recorded owner publication permission and branch-root source",
	);
	const stage = path.join(home, "layout");
	for (const rel of expected) {
		const target = path.join(stage, rel);
		fs.mkdirSync(path.dirname(target), { recursive: true });
		fs.copyFileSync(path.join(root, "website", rel), target);
	}
	const files = fs
		.readdirSync(stage, { recursive: true, withFileTypes: true })
		.filter((f) => f.isFile())
		.map((f) => path.relative(stage, path.join(f.parentPath, f.name)))
		.sort();
	requireProof(
		JSON.stringify(files) === JSON.stringify([...expected].sort()) &&
			!fs.existsSync(path.join(stage, "website")) &&
			fs.statSync(path.join(stage, ".nojekyll")).size === 0,
		"exact local publication layout",
	);
	let links = 0;
	for (const rel of ["index.html", "privacy/index.html"]) {
		const html = fs.readFileSync(path.join(stage, rel), "utf8");
		for (const m of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
			const [target, fragment] = m[1].split("#");
			const resolved = target
				? path.resolve(stage, path.dirname(rel), target)
				: path.join(stage, rel);
			requireProof(fs.statSync(resolved).isFile(), "staged local target resolves");
			if (fragment)
				requireProof(
					fs.readFileSync(resolved, "utf8").includes(`id="${fragment}"`),
					"staged fragment resolves",
				);
			links += 1;
		}
	}
	requireProof(links > 0, "staging links non-vacuous");
	proof(`nine exact branch-root destinations; local targets=${links}`);
}

async function regressions(root, home) {
	const tmp = path.join(home, "children");
	fs.mkdirSync(tmp);
	const gate = path.join(root, "scripts/gates/lib/check-public-website.mjs");
	const result = await childRun(gate, ["--selftest"], tmp);
	requireProof(
		result.code === 0 &&
			!result.timedOut &&
			result.output.includes("checked=20 fixtures-cleaned=20") &&
			result.output.includes("selftest case: screenshot-mismatch → expected verdict") &&
			ORIGINAL_CASES.every((label) =>
				result.output.includes(`selftest case: ${label} → expected verdict`),
			) &&
			!result.output.includes("MISMATCH"),
		"20 selftests including all ten originals",
	);
	emptyScratch(tmp);
	proof("selftest checked=20 fixtures-cleaned=20; original-ten preserved");
	for (const kind of Object.keys(PLANTS)) {
		requireProof(
			validPlant(kind, await childRun(gate, ["--plant", kind], tmp)),
			`plant offender ${kind}`,
		);
		emptyScratch(tmp);
		proof(`plant ${kind}: exact offender, positive counters, no fallback`);
	}
	for (const mode of [["--selftest"], ["--plant", "broken-link"]]) {
		for (const phase of ["creating", "owned", "copy", "scan"]) {
			for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
				const r = await childRun(gate, mode, tmp, { phase, signal });
				requireProof(
					r.reached &&
						r.code > 0 &&
						!r.timedOut &&
						r.output.includes(`interrupted ${signal}`) &&
						r.output.includes("fixture-owner: created=1 cleaned=1"),
					`interruption ${mode[0]} ${phase} ${signal}`,
				);
				emptyScratch(tmp);
				proof(`cleanup ${mode[0]} ${phase} ${signal}`);
			}
		}
	}
	const source = path.join(home, "source");
	copySource(root, source);
	const cells = fs.readFileSync(path.join(source, "apps/mobile/src/strings/en.ts"), "utf8");
	const contact = JSON.parse(
		`"${cells.match(/^\tprivacyContactAddress:\s*"((?:[^"\\]|\\.)*)"/m)?.[1]}"`,
	);
	const planted = ["fixture-contact", "example.invalid"].join("@");
	for (const file of ["docs/privacy-policy.md", "website/privacy/index.html"]) {
		const full = path.join(source, file),
			original = fs.readFileSync(full, "utf8");
		requireProof(original.includes(contact), "contact fixture is reachable");
		for (const replacement of ["", planted]) {
			fs.writeFileSync(full, original.replace(contact, replacement));
			const r = await childRun(gate, [source], tmp);
			requireProof(
				r.code === 1 &&
					!r.timedOut &&
					r.output.includes(`VIOLATION: public-website: ${file}:`) &&
					r.output.includes("privacyContactAddress CONTACT-1") &&
					!r.output.includes(contact) &&
					!r.output.includes(planted),
				`symbolic diagnostic ${file}`,
			);
			proof(
				`symbolic CONTACT-1 diagnostic: ${file} ${replacement ? "changed" : "removed"}; private values absent`,
			);
		}
		fs.writeFileSync(full, original);
	}
	const brokenGate = path.join(source, "scripts/gates/lib/check-public-website.mjs");
	const originalGate = fs.readFileSync(brokenGate, "utf8");
	requireProof(originalGate.includes("if (!stat?.isFile()) {"), "suppression plant reachable");
	fs.writeFileSync(
		brokenGate,
		originalGate.replace(
			"if (!stat?.isFile()) {",
			'if (value === "missing-page.html") return;\n\tif (!stat?.isFile()) {',
		),
	);
	const suppressed = await childRun(
		import.meta.filename,
		[source, "--plant-proof", "broken-link"],
		tmp,
	);
	requireProof(
		suppressed.code === 1 &&
			suppressed.output.includes("FAIL public-website regression: plant offender broken-link"),
		"adapter rejects suppressed actual detector",
	);
	emptyScratch(tmp);
	proof(
		"adapter fails on suppressed detector in private source (plant nonzero alone insufficient)",
	);
	fs.writeFileSync(brokenGate, originalGate);
	// A missing input fails during partial construction; the supervisor still owns it.
	fs.unlinkSync(path.join(source, "README.md"));
	const construction = await childRun(brokenGate, ["--selftest"], tmp);
	requireProof(
		construction.code === 1 && construction.output.includes("fixture-owner: created=1 cleaned=1"),
		"construction exception cleanup",
	);
	emptyScratch(tmp);
	proof("partial-copy exception cleanup");
	const failedCleanup = await childRun(
		import.meta.filename,
		[root, "--cleanup-failure-proof"],
		tmp,
	);
	requireProof(
		failedCleanup.code === 1 &&
			failedCleanup.output.includes("FIXTURE-CLEANUP-FAILED") &&
			failedCleanup.output.includes("created=1 cleaned=0"),
		"cleanup failure is named red",
	);
	// This control deliberately denies removal; its enclosing owner destroys the resource.
	requireProof(fs.readdirSync(tmp).length === 1, "cleanup fault leaves exactly its owned resource");
	fs.rmSync(path.join(tmp, fs.readdirSync(tmp)[0]), { recursive: true });
	emptyScratch(tmp);
	proof("forced cleanup failure is named RED; enclosing owner destroys the fixture");
	const failedOutput = await childRun(import.meta.filename, [root, "--output-failure-proof"], tmp);
	requireProof(
		failedOutput.code === 1 && failedOutput.output.includes("DIAGNOSTIC-WRITE-FAILED"),
		"output failure is named red",
	);
	emptyScratch(tmp);
	proof("closed output sink is named RED and still removes scratch");
	staticPresentation(root);
	localLayout(root, home);
	requireProof(checked === 41, "regression case count");
	writeLine(
		`attempted=${checked} failed=0 cleanup-census=${cleanupChecks} child-scratch-remaining=0`,
	);
}

try {
	const home = fixtureWorkerHome();
	const args = process.argv.slice(2, home ? -2 : undefined);
	const root = path.resolve(args[0]);
	if (args.includes("--cleanup-failure-proof")) {
		// Isolated fault on the real supervisor's removal operation, never a production switch.
		fs.promises.rm = async () => {
			throw new Error("closed removal fault");
		};
		await superviseFixtures(path.join(root, "scripts/gates/lib/check-public-website.mjs"), [
			"--selftest",
		]);
	} else if (args.includes("--output-failure-proof")) {
		const write = fs.writeSync;
		fs.writeSync = (fd, ...rest) => {
			if (fd === 1) throw new Error("closed output fault");
			return write(fd, ...rest);
		};
		await superviseFixtures(path.join(root, "scripts/gates/lib/check-public-website.mjs"), [
			"--selftest",
		]);
	} else if (!home) {
		await superviseFixtures(import.meta.filename, args);
	} else {
		const stop = () => {
			stopping = true;
			for (const child of active) child.kill("SIGTERM");
		};
		const signals = ["SIGINT", "SIGTERM", "SIGHUP"];
		for (const signal of signals) process.on(signal, stop);
		try {
			if (args.includes("--plant-proof")) {
				const tmp = path.join(home, "children");
				fs.mkdirSync(tmp);
				requireProof(
					validPlant(
						args[2],
						await childRun(
							path.join(root, "scripts/gates/lib/check-public-website.mjs"),
							["--plant", args[2]],
							tmp,
						),
					),
					`plant offender ${args[2]}`,
				);
			} else await regressions(root, home);
		} finally {
			for (const signal of signals) process.off(signal, stop);
		}
	}
} catch (error) {
	writeLine(`FAIL public-website regression: ${error.message}`);
	process.exitCode = 1;
} finally {
	if (fixtureWorkerHome() && process.connected) process.disconnect();
}
