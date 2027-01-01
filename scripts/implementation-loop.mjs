#!/usr/bin/env node
// Deterministic records and validation only. The native model owns orchestration.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { boundReview, id, schemas, sha, validate } from "./implementation-loop-contracts.mjs";
import {
	digest,
	ensure,
	git,
	load,
	readArchive,
	readJson,
	safePath,
	storeRoot,
	trackedArtifact,
	transaction,
	verifyArtifact,
} from "./implementation-loop-store.mjs";

function matchesDoneRecord(root, revision, story, record) {
	const text = trackedArtifact(root, revision, record);
	if (!record.path.startsWith("_bmad-output/initiative-forgetfuldrinker/tickets/")) {
		return path.basename(record.path).startsWith(`${story.replace(".", "-")}-`) &&
			/^Status:\s*done\s*$/im.test(text);
	}
	// The pinned Loop interpreter supplies tomllib and PyYAML without a network install.
	const validator = fileURLToPath(new URL("./implementation-loop-plan.py", import.meta.url));
	const result = spawnSync("/opt/uv-tools/bmad-loop/bin/python",
		["-I", "-B", validator, revision, story, record.path],
		{ cwd: root, timeout: 20000, stdio: "ignore" });
	if (result.error) throw result.error;
	return result.status === 0;
}

const edges = {
	readiness: ["strategy"],
	strategy: ["brief"],
	brief: ["atdd"],
	atdd: ["implementation"],
	implementation: ["automation"],
	automation: ["review"],
	review: ["remediation", "sync"],
	remediation: ["revalidation"],
	revalidation: ["review"],
	sync: ["review", "validation"],
	validation: ["ruling"],
	ruling: ["merge", "remediation"],
	merge: ["postmerge"],
	postmerge: ["bookkeeping"],
	bookkeeping: ["complete"],
	complete: [],
};
const isAncestor = (root, a, b) => {
	try {
		git(root, "merge-base", "--is-ancestor", a, b);
		return true;
	} catch {
		return false;
	}
};
function commit(root, value) {
	validate(value, sha);
	ensure(git(root, "rev-parse", `${value}^{commit}`) === value, "commit unavailable");
}
function scopeCheck(target, stories) {
	ensure(new Set(stories).size === stories.length, "duplicate scope");
	ensure(
		target.kind === "epic"
			? /^[1-9][0-9]*$/.test(target.id) && stories.every((s) => s.split(".")[0] === target.id)
			: stories.length === 1 && stories[0] === target.id,
		"scope exceeds exact target",
	);
}
function current(s) {
	ensure(s.active, "no active story");
	return s.active;
}
function source(s, root) {
	const a = current(s);
	ensure(git(a.worktree, "rev-parse", "HEAD") === a.head, "worktree HEAD drift");
	ensure(
		git(a.worktree, "status", "--porcelain", "--untracked-files=normal") === "",
		"worktree must be clean and committed",
	);
	ensure(
		git(a.worktree, "rev-parse", "--path-format=absolute", "--git-common-dir") ===
			git(root, "rev-parse", "--path-format=absolute", "--git-common-dir"),
		"foreign repository",
	);
	return a;
}
function slots(a) {
	ensure(a.wave, "no open review wave");
	return a.wave.reviewers;
}
function reviewOpen(a) {
	ensure(
		a.phase === "review" && a.wave && !a.wave.aggregated && a.wave.head === a.head,
		"review wave HEAD changed/closed",
	);
	ensure(!a.reconcileRequired, "reconcile native ownership before review dispatch");
}
function recordedReviewWorkers(s, a) {
	const recorded = new Set([s.owner, a.worker]);
	for (const wave of [a.wave, ...a.waveHistory]) {
		for (const slot of wave?.reviewers ?? []) {
			if (slot.worker) recorded.add(slot.worker);
			for (const previous of slot.history ?? []) recorded.add(previous.worker);
		}
	}
	for (const retry of a.formatRetryHistory) {
		recorded.add(retry.oldWorker);
		recorded.add(retry.newWorker);
	}
	for (const worker of [...a.workers, ...a.context.telemetry]) recorded.add(worker.worker);
	for (const replacement of s.replacements ?? []) {
		for (const key of ["oldOwner", "newOwner", "oldWorker", "newWorker"])
			recorded.add(replacement[key]);
	}
	return recorded;
}
function serialReplacement(s, a, slot, worker) {
	if (a.wave.mode !== "serial") return;
	reviewOpen(a);
	ensure(slot.worker, "vacant review slot cannot be replaced");
	ensure(!recordedReviewWorkers(s, a).has(worker), "replacement needs a fresh reviewer");
}
function verifyReview(root, a, packet) {
	reviewOpen(a);
	const slot = slots(a).find((r) => r.id === packet.id);
	ensure(slot, "unregistered review");
	verifyPacket(root, a.head, slot, packet);
	return slot;
}
function verifyPacket(root, head, slot, packet) {
	validate(packet, boundReview(slot, head));
	ensure(
		packet.status === "findings" ? packet.findings.length > 0 : packet.findings.length === 0,
		"status/findings mismatch",
	);
	ensure(
		packet.status === "blocked" ? !!packet.blockedReason : packet.blockedReason === null,
		"blocked reason mismatch",
	);
	ensure(
		new Set(packet.findings.map((f) => f.id)).size === packet.findings.length,
		"duplicate finding ID",
	);
	for (const f of packet.findings) {
		ensure(
			f.origin !== "undetermined" || packet.status === "findings",
			"undetermined finding must remain visible",
		);
		for (const p of f.affectedPaths) safePath(p);
		for (const c of f.citations) {
			safePath(c.path);
			ensure(f.affectedPaths.includes(c.path), "citation outside affected paths");
			const lines = git(root, "show", `${head}:${c.path}`).split("\n");
			ensure(c.line <= lines.length, "citation line absent");
		}
	}
}
function openWave(a, id, reviewers, mode) {
	a.wave = {
		...(mode ? { mode } : {}),
		id,
		head: a.head,
		reviewers: reviewers.map((reviewer) => ({ ...reviewer, packet: null })),
		aggregated: false,
	};
	a.waveHistory.push({ id, head: a.head });
}
function reviewObligation(finding) {
	return (
		finding.origin === "undetermined" ||
		(finding.origin === "story-introduced" && (finding.severity !== "LOW" || finding.blocking))
	);
}
function addObligation(grouped, slot, finding) {
	const prior = grouped.get(finding.invariant) || {
		invariant: finding.invariant,
		findings: [],
		paths: [],
	};
	const reference = `${slot}/${finding.id}`;
	if (!prior.findings.includes(reference)) prior.findings.push(reference);
	prior.paths = [...new Set([...prior.paths, ...finding.affectedPaths])].sort();
	grouped.set(finding.invariant, prior);
}
function orderedObligations(grouped) {
	return [...grouped.values()].sort((left, right) => left.invariant.localeCompare(right.invariant));
}
function supersedeReview(root, s, a, input) {
	ensure(a.phase === "review", "supersede requires review phase");
	ensure(!a.reconcileRequired, "reconcile native ownership before superseding review");
	ensure(
		a.workers.every((worker) => worker.status !== "active"),
		"record stopped task workers before superseding review",
	);
	const wave = a.wave;
	ensure(wave && !wave.aggregated, "supersede requires an open unaggregated review wave");
	ensure(!a.accepted, "accepted review cannot be superseded");
	const archived = a.waveHistory.at(-1);
	ensure(archived?.id === wave.id && archived.head === wave.head, "review wave history mismatch");
	ensure(wave.head !== input.head, "replacement must advance beyond the obsolete review HEAD");
	ensure(
		isAncestor(root, wave.head, input.head),
		"obsolete review HEAD must be an ancestor of replacement HEAD",
	);
	ensure(
		isAncestor(root, a.head, input.head),
		"recorded HEAD must be an ancestor of replacement HEAD",
	);
	commit(root, input.head);
	ensure(git(a.worktree, "rev-parse", "HEAD") === input.head, "worktree HEAD drift");
	ensure(
		git(a.worktree, "status", "--porcelain", "--untracked-files=normal") === "",
		"worktree must be clean and committed",
	);
	ensure(
		git(a.worktree, "rev-parse", "--path-format=absolute", "--git-common-dir") ===
			git(root, "rev-parse", "--path-format=absolute", "--git-common-dir"),
		"foreign repository",
	);
	ensure(
		!a.waveHistory.some((prior) => prior.id === input.wave) &&
			!a.supersedeHistory?.some(
				(prior) => prior.wave === input.wave || prior.replacement === input.wave,
			),
		"wave already used",
	);
	const reviewers = new Map(input.reviewers.map((reviewer) => [reviewer.id, reviewer]));
	ensure(reviewers.size === input.reviewers.length, "duplicate reviewer slot");
	const serial = wave.mode === "serial";
	ensure(
		serial
			? input.reviewers.every((reviewer) => reviewer.worker === null)
			: input.reviewers.every((reviewer) => typeof reviewer.worker === "string") &&
					new Set(input.reviewers.map((reviewer) => reviewer.worker)).size === reviewers.size,
		serial ? "replacement workers must match review mode" : "duplicate reviewer worker",
	);
	ensure(
		reviewers.size === wave.reviewers.length &&
			wave.reviewers.every((slot) => reviewers.has(slot.id)),
		"replacement reviewer roles must match obsolete wave",
	);
	const recordedWorkers = recordedReviewWorkers(s, a);
	ensure(
		input.reviewers.every(
			(reviewer) => reviewer.worker === null || !recordedWorkers.has(reviewer.worker),
		),
		"supersede needs fresh reviewer workers",
	);
	const carried = [];
	const blocked = [];
	const packetless = wave.reviewers.filter((slot) => !slot.packet);
	// Serial retirement covers every actual current reviewer, even one with a
	// packet. Vacancies retain roles but have never owned native sessions.
	const stopRequired = serial ? wave.reviewers.filter((slot) => slot.worker) : packetless;
	if (stopRequired.length) {
		ensure(input.stopped, "current stopped proof required for packetless reviewer slots");
		ensure(input.stopped.executor === s.executor, "supersede stopped proof executor mismatch");
		const proved = new Set(input.stopped.sessions.map((session) => session.id));
		ensure(
			proved.size === input.stopped.sessions.length &&
				proved.size === stopRequired.length &&
				stopRequired.every((slot) => proved.has(slot.worker)),
			serial
				? "stopped proof must match the current required reviewer workers"
				: "stopped proof must match the current packetless reviewer workers",
		);
		verifyArtifact(root, input.stopped.evidence);
	} else {
		ensure(
			!input.stopped,
			serial
				? "stopped proof is only for required reviewer workers"
				: "stopped proof is only for packetless reviewer slots",
		);
	}
	const grouped = new Map(a.obligations.map((entry) => [entry.invariant, entry]));
	for (const slot of wave.reviewers) {
		if (!slot.packet) continue;
		verifyPacket(root, wave.head, slot, slot.packet);
		if (slot.packet.status === "blocked")
			blocked.push({ slot: slot.id, worker: slot.worker, reason: slot.packet.blockedReason });
		for (const finding of slot.packet.findings) {
			const obligation = reviewObligation(finding);
			carried.push({
				slot: slot.id,
				findingId: finding.id,
				invariant: finding.invariant,
				severity: finding.severity,
				origin: finding.origin,
				blocking: finding.blocking,
				obligation,
			});
			if (obligation) addObligation(grouped, slot.id, finding);
		}
	}
	const commits = git(
		root,
		"rev-list",
		"--reverse",
		"--max-count=201",
		`${wave.head}..${input.head}`,
	).split("\n");
	ensure(commits.length <= 200, "obsolete review commit gap exceeds 200 commits");
	verifyArtifact(root, input.evidence);
	const details = {
		fromHead: wave.head,
		atHead: input.head,
		replacement: input.wave,
		reason: input.reason,
		evidence: input.evidence,
	};
	a.waveHistory[a.waveHistory.length - 1] = structuredClone({
		...wave,
		superseded: { ...details, revision: s.revision + 1 },
	});
	a.supersedeHistory ??= [];
	a.supersedeHistory.push({
		wave: wave.id,
		...details,
		commits,
		legacyDrift: a.head !== wave.head,
		carried,
		blocked,
		noPacket: packetless.map((slot) => slot.id),
		...(serial
			? { vacant: wave.reviewers.filter((slot) => !slot.worker).map((slot) => slot.id) }
			: {}),
		stopped: input.stopped,
		disposition: null,
	});
	a.obligations = orderedObligations(grouped);
	a.head = input.head;
	openWave(
		a,
		input.wave,
		wave.reviewers.map((slot) => reviewers.get(slot.id)),
		wave.mode,
	);
	a.checkpoints.push({
		head: a.head,
		phase: a.phase,
		note: input.reason,
		remediationWaves: a.remediationWaves,
		rulings: a.rulings,
	});
}
function digestSummary(s) {
	const latest = s.completed.at(-1);
	return {
		request: s.id,
		revision: s.revision,
		owner: s.owner,
		executor: s.executor,
		target: s.target,
		active: s.active
			? {
					story: s.active.story,
					worker: s.active.worker,
					phase: s.active.phase,
					head: s.active.head,
					remediationWaves: s.active.remediationWaves,
					rulings: s.active.rulings,
				}
			: null,
		remaining: s.stories.filter((x) => !s.completed.some((c) => c.story === x)),
		latestCompletion: latest
			? { story: latest.story, pr: latest.pr, landed: latest.landed, cleanup: latest.cleanup }
			: null,
		finished: s.finished,
	};
}
function requiredReceipts(a, head) {
	const receiptFor = (phase) =>
		a.receipts.some((r) => r.phase === phase && r.validAt.includes(head));
	ensure(
		a.receipts.some(
			(r) =>
				r.phase === "validation" &&
				r.result === "pass" &&
				r.tests > 0 &&
				r.suites > 0 &&
				r.validAt.includes(head),
		),
		"candidate full-validation receipt missing",
	);
	for (const phase of ["readiness", "atdd", "implementation", "automation"])
		ensure(receiptFor(phase), `${phase} receipt missing or invalidated`);
	ensure(
		!a.obligations.length && a.aggregateHead === head,
		"review obligations or missing current aggregate",
	);
}
function event(s, command, input) {
	s.events.push({
		sequence: s.revision + 1,
		command,
		inputHash: digest(JSON.stringify(input)),
		story: s.active?.story || null,
		phase: s.active?.phase || null,
	});
	s.revision++;
}

export function run(root, command, request, input = {}) {
	validate(request, id, "request");
	ensure(schemas[command], "unknown command");
	validate(input, schemas[command]);
	if (command === "status" || command === "summary") {
		const s = load(root, request);
		return command === "status"
			? { ...digestSummary(s), statePath: path.join(storeRoot(root), `${request}.json`) }
			: {
					...digestSummary(s),
					stories: [
						...s.completed.map((c) => ({
							story: c.story,
							receipts: c.archive ? readArchive(root, c.archive).receipts : c.receipts,
							rulings: c.rulings,
						})),
						...(s.active
							? [{ story: s.active.story, receipts: s.active.receipts, rulings: s.active.rulings }]
							: []),
					],
				};
	}
	const result = transaction(root, request, (old, all) => {
		if (command === "init") {
			ensure(!old, "request already exists; resume it");
			scopeCheck(input.target, input.stories);
			commit(root, input.selectionSha);
			const state = {
				version: 1,
				id: request,
				revision: 0,
				...input,
				active: null,
				completed: [],
				finished: false,
				events: [],
			};
			event(state, command, input);
			return state;
		}
		ensure(old, "request missing");
		const s = structuredClone(old);
		ensure(!s.finished, "request already finished");
		ensure(s.owner === input.owner && s.revision === input.revision, "owner/revision mismatch");
		if (command === "record-done") {
			ensure(
				all.every((request) => request.active?.story !== input.story),
				"story has an active owner",
			);
			ensure(
				!s.active &&
					s.stories.includes(input.story) &&
					!s.completed.some((c) => c.story === input.story),
				"story unavailable",
			);
			commit(root, input.main);
			commit(root, input.landed);
			ensure(
				input.main === git(root, "rev-parse", "origin/main") &&
					isAncestor(root, input.landed, input.main),
				"existing delivery not on refreshed main",
			);
			ensure(
				matchesDoneRecord(root, input.main, input.story, input.doneRecord),
				"matching story done record required",
			);
			s.completed.push({
				story: input.story,
				pr: input.pr,
				landed: input.landed,
				bookkeeping: input.main,
				doneRecord: input.doneRecord,
				existing: true,
				cleanup: "complete",
				receipts: [],
				rulings: 0,
			});
		} else if (command === "decompose") {
			const a = current(s);
			source(s, root);
			ensure(
				input.planningHead === a.head,
				"checkpoint the owned planning HEAD before decomposition",
			);
			ensure(
				["readiness", "brief"].includes(a.phase) && a.remediationWaves === 0 && a.rulings === 0,
				"decompose only before implementation",
			);
			ensure(
				a.workers.every((w) => w.status !== "active"),
				"stop planning leaves before releasing ownership",
			);
			ensure(
				input.replacements.every(
					(x) =>
						x.split(".")[0] === a.story.split(".")[0] && x !== a.story && !s.stories.includes(x),
				),
				"replacement scope invalid",
			);
			for (const h of [input.planningHead, input.landed, input.main]) commit(root, h);
			ensure(
				input.main === git(root, "rev-parse", "origin/main") &&
					isAncestor(root, input.landed, input.main) &&
					isAncestor(root, a.base, input.landed),
				"planning change not landed on main",
			);
			ensure(
				git(root, "rev-parse", `${input.planningHead}^{tree}`) ===
					git(root, "rev-parse", `${input.landed}^{tree}`),
				"planning landing differs",
			);
			const changed = git(root, "diff", "--name-only", a.base, input.planningHead)
				.split("\n")
				.filter(Boolean);
			ensure(
				changed.length > 0 &&
					changed.every((p) =>
						p.startsWith("_bmad-output/") &&
						(/\.(md|yaml|json)$/.test(p) || p.endsWith("/tickets/tickets.toml")),
					),
				"decomposition requires a planning-only diff",
			);
			const mapping = JSON.parse(trackedArtifact(root, input.main, input.acceptanceMap));
			ensure(
				mapping.originalStory === a.story &&
					JSON.stringify([...mapping.replacements].sort()) ===
						JSON.stringify([...input.replacements].sort()) &&
					Array.isArray(mapping.acceptanceCriteria) &&
					mapping.acceptanceCriteria.length > 0,
				"acceptance mapping mismatch",
			);
			ensure(
				mapping.acceptanceCriteria.every(
					(ac) =>
						typeof ac.id === "string" &&
						ac.id.trim().length > 0 &&
						Array.isArray(ac.replacements) &&
						ac.replacements.length > 0 &&
						ac.replacements.every((x) => input.replacements.includes(x)),
				),
				"unmapped acceptance criteria",
			);
			ensure(
				new Set(mapping.acceptanceCriteria.map((ac) => ac.id)).size ===
					mapping.acceptanceCriteria.length &&
					input.replacements.every((story) =>
						mapping.acceptanceCriteria.some((ac) => ac.replacements.includes(story)),
					),
				"duplicate AC IDs or unmapped replacement story",
			);
			s.decompositions ??= [];
			s.decompositions.push({ original: a.story, ...input, archive: a });
			s.stories = s.stories.filter((x) => x !== a.story).concat(input.replacements);
			s.selectionSha = input.main;
			s.active = null;
		} else if (command === "scope") {
			ensure(!s.active, "cannot change scope during an active story");
			scopeCheck(s.target, input.stories);
			ensure(
				s.stories.every((x) => input.stories.includes(x)),
				"cannot silently remove undelivered scope",
			);
			commit(root, input.selectionSha);
			s.scopeHistory ??= [];
			s.scopeHistory.push({
				selectionSha: input.selectionSha,
				stories: input.stories,
				reason: input.reason,
			});
			s.selectionSha = input.selectionSha;
			s.stories = input.stories;
		} else if (command === "claim") {
			ensure(
				!s.active &&
					s.stories.includes(input.story) &&
					!s.completed.some((c) => c.story === input.story),
				"story unavailable",
			);
			ensure(input.worker !== s.owner, "story needs a distinct fresh native worker");
			commit(root, input.head);
			commit(root, input.base);
			ensure(input.base === s.selectionSha, "claim base differs from pinned selection");
			ensure(isAncestor(root, input.base, input.head), "story does not descend from bound main");
			ensure(
				input.branch !== "main" && git(input.worktree, "branch", "--show-current") === input.branch,
				"dedicated story branch required",
			);
			ensure(
				git(input.worktree, "rev-parse", "--path-format=absolute", "--git-common-dir") ===
					git(root, "rev-parse", "--path-format=absolute", "--git-common-dir"),
				"foreign worktree",
			);
			const canonicalWorktree = fs.realpathSync(input.worktree);
			ensure(
				fs.lstatSync(path.join(canonicalWorktree, ".git")).isFile(),
				"claim requires a dedicated Git worktree",
			);
			ensure(
				all.every(
					(r) =>
						!r.active ||
						(r.active.story !== input.story &&
							r.active.branch !== input.branch &&
							r.active.worktree !== canonicalWorktree),
				),
				"story, branch or worktree already owned",
			);
			ensure(
				new Set(input.routes.map((r) => r.name)).size === input.routes.length,
				"duplicate route",
			);
			for (const dep of input.dependencies) {
				ensure(
					dep.story !== input.story && matchesDoneRecord(root, input.base, dep.story, dep.doneRecord),
					"matching dependency done record required",
				);
			}
			let inherited = { remediationWaves: 0, rulings: 0, formatRetries: [] };
			if (input.resume) {
				const file = verifyArtifact(root, input.resume.source);
				const legacy = readJson(file);
				ensure(
					legacy.remediationWaves === input.resume.counters.remediationWaves &&
						legacy.rulings === input.resume.counters.rulings &&
						JSON.stringify(legacy.formatRetries) ===
							JSON.stringify(input.resume.counters.formatRetries),
					"legacy counters differ",
				);
				inherited = input.resume.counters;
			}
			ensure(
				inherited.remediationWaves < 10 && inherited.rulings < 3,
				"legacy attempt bound exhausted",
			);
			s.active = {
				story: input.story,
				worker: input.worker,
				head: input.head,
				base: input.base,
				branch: input.branch,
				worktree: canonicalWorktree,
				routes: input.routes,
				dependencies: input.dependencies,
				resume: input.resume,
				phase: "readiness",
				readiness: null,
				...inherited,
				receipts: [],
				wave: null,
				waveHistory: [],
				obligations: [],
				aggregateHead: null,
				accepted: null,
				checkpoints: [],
				workers: [],
				rulingHistory: [],
				formatRetryHistory: [],
				context: { artifacts: [], sameCauseFailures: [], telemetry: [] },
			};
			source(s, root);
		} else if (command === "replace") {
			ensure(input.stopped.executor === s.executor, "native executor mismatch");
			verifyArtifact(root, input.stopped.evidence);
			const changingEpic = input.newOwner !== s.owner;
			ensure(changingEpic || s.active, "no active story to replace");
			const required = new Set([
				...(changingEpic ? [s.owner] : []),
				...(s.active
					? [
							s.active.worker,
							...(s.active.wave?.reviewers.map((r) => r.worker).filter(Boolean) || []),
							...s.active.workers.filter((w) => w.status === "active").map((w) => w.worker),
						]
					: []),
			]);
			const proven = new Set(input.stopped.sessions.map((x) => x.id));
			ensure(
				[...required].every((x) => proven.has(x)),
				"missing native stopped proof for owner/descendants",
			);
			ensure(!changingEpic || !proven.has(input.newOwner), "replacement needs fresh native owner");
			ensure(
				s.active ? !!input.newWorker : input.newWorker === null,
				"replacement worker mismatch",
			);
			s.replacements ??= [];
			s.replacements.push({
				oldOwner: s.owner,
				oldWorker: s.active?.worker || null,
				newOwner: input.newOwner,
				newWorker: input.newWorker,
				stopped: input.stopped,
			});
			if (s.active) {
				ensure(
					input.newWorker !== input.newOwner && !proven.has(input.newWorker),
					"replacement needs fresh worker",
				);
				s.active.worker = input.newWorker;
				s.active.reconcileRequired = true;
				for (const w of s.active.workers) if (w.status === "active") w.status = "stopped";
			}
			s.owner = input.newOwner;
		} else if (command === "finish") {
			ensure(
				!s.active && s.stories.every((x) => s.completed.some((c) => c.story === x)),
				"remaining or active scope",
			);
			commit(root, input.main);
			ensure(
				input.main === git(root, "rev-parse", "origin/main"),
				"refresh main before completion",
			);
			for (const c of s.completed) {
				ensure(isAncestor(root, c.bookkeeping, input.main), "delivery no longer on main");
				if (c.archive)
					ensure(readArchive(root, c.archive).story === c.story, "story archive identity mismatch");
			}
			if (input.retrospective) trackedArtifact(root, input.main, input.retrospective);
			s.retrospective = input.retrospective;
			s.finished = true;
		} else {
			const a = current(s);
			if (command === "context") {
				for (const artifact of input.artifacts) verifyArtifact(root, artifact);
				ensure(
					a.context.sameCauseFailures.every((prior) =>
						input.sameCauseFailures.some(
							(next) => next.cause === prior.cause && next.count >= prior.count,
						),
					),
					"semantic failure counters may not decrease",
				);
				a.context.artifacts = input.artifacts;
				a.context.sameCauseFailures = input.sameCauseFailures;
				a.context.telemetry.push(...input.telemetry);
			} else if (command === "worker-start") {
				ensure(!a.reconcileRequired, "reconcile before dispatch");
				ensure(input.phase === a.phase, "worker phase mismatch");
				ensure(
					a.routes.some((r) => r.name === input.route),
					"route not frozen",
				);
				ensure(
					![s.owner, a.worker, ...a.workers.map((w) => w.worker)].includes(input.worker),
					"task needs a fresh native identity",
				);
				a.workers.push({
					worker: input.worker,
					phase: input.phase,
					route: input.route,
					status: "active",
				});
			} else if (command === "worker-stop") {
				const worker = a.workers.find((w) => w.worker === input.worker && w.status === "active");
				ensure(worker, "active worker not found");
				verifyArtifact(root, input.evidence);
				worker.status = input.status;
				worker.evidence = input.evidence;
			} else if (command === "checkpoint") {
				ensure(
					input.phase === a.phase || edges[a.phase].includes(input.phase),
					"illegal lifecycle transition",
				);
				commit(root, input.head);
				if (input.phase !== a.phase)
					ensure(
						a.workers.every((w) => w.status !== "active"),
						"record stopped task workers before advancing phase",
					);
				ensure(
					git(a.worktree, "rev-parse", "HEAD") === input.head &&
						git(a.worktree, "status", "--porcelain", "--untracked-files=normal") === "",
					"checkpoint requires clean actual HEAD",
				);
				if (a.reconcileRequired)
					ensure(input.phase === a.phase, "resume must first reconcile the existing phase");
				if (a.wave && !a.wave.aggregated)
					ensure(
						input.head === a.head && input.phase === a.phase,
						"open review wave must be aggregated or superseded before head or phase movement",
					);
				if (a.reconcileRequired) a.reconcileRequired = false;
				if (a.phase === "readiness" && input.phase !== a.phase)
					ensure(a.readiness?.scopeApproved, "readiness approval required");
				if (input.phase === "atdd") {
					ensure(
						a.readiness && (!a.readiness.concurrency || a.readiness.transitionTable),
						"transition table required before ATDD",
					);
					trackedArtifact(root, input.head, a.readiness.acceptanceMap);
					if (a.readiness.transitionTable)
						trackedArtifact(root, input.head, a.readiness.transitionTable);
				}
				if (input.phase === "remediation")
					ensure(
						a.obligations.length > 0 && a.remediationWaves < 10 && a.rulings < 3,
						"no obligations or remediation/ruling bound exhausted",
					);
				if (a.phase === "revalidation" && input.phase === "review") {
					a.remediationWaves++;
					ensure(a.remediationWaves <= 10, "remediation bound exhausted");
				}
				if (input.phase === "sync")
					ensure(
						a.aggregateHead === input.head && !a.obligations.length,
						"review not clear at this HEAD",
					);
				if (input.phase === "ruling") requiredReceipts(a, input.head);
				if (input.phase === "merge")
					ensure(a.accepted?.head === input.head, "accepted exact candidate required");
				if (input.phase === "validation" && a.head !== input.head)
					ensure(false, "changed synchronization candidate must return through review");
				a.head = input.head;
				a.phase = input.phase;
				a.checkpoints.push({
					head: input.head,
					phase: input.phase,
					note: input.note,
					remediationWaves: a.remediationWaves,
					rulings: a.rulings,
				});
			} else if (command === "synchronize") {
				ensure(a.phase === "sync", "synchronize only after a clear review");
				commit(root, input.head);
				commit(root, input.base);
				ensure(
					input.base === git(root, "rev-parse", "origin/main") &&
						isAncestor(root, input.base, input.head),
					"synchronize against refreshed main",
				);
				ensure(
					git(a.worktree, "rev-parse", "HEAD") === input.head &&
						git(a.worktree, "status", "--porcelain", "--untracked-files=normal") === "",
					"synchronization needs clean actual HEAD",
				);
				if (input.head !== a.head || input.base !== a.base) {
					a.aggregateHead = null;
					a.accepted = null;
					a.phase = "review";
				}
				a.base = input.base;
				a.head = input.head;
			} else if (command === "readiness") {
				source(s, root);
				ensure(a.phase === "readiness" || a.phase === "brief", "readiness must precede ATDD");
				trackedArtifact(root, a.head, input.acceptanceMap);
				if (input.transitionTable) trackedArtifact(root, a.head, input.transitionTable);
				ensure(
					input.scopeApproved && (!input.concurrency || input.transitionTable),
					"split scope or define concurrency transitions before coding",
				);
				a.readiness = {
					scopeApproved: input.scopeApproved,
					concurrency: input.concurrency,
					acceptanceMap: input.acceptanceMap,
					transitionTable: input.transitionTable,
				};
			} else if (command === "review-open" || command === "review-open-serial") {
				source(s, root);
				ensure(a.phase === "review", "not a review phase");
				ensure(!a.reconcileRequired, "reconcile native ownership before review dispatch");
				const serial = command === "review-open-serial";
				ensure(!a.wave || a.wave.aggregated, "previous wave incomplete");
				ensure(!a.waveHistory.some((w) => w.id === input.wave), "wave already used");
				ensure(
					new Set(input.reviewers.map((r) => r.id)).size === input.reviewers.length &&
						(serial ||
							new Set(input.reviewers.map((r) => r.worker)).size === input.reviewers.length),
					"duplicate reviewer slot/worker",
				);
				ensure(
					input.reviewers.every((r) => r.worker !== s.owner && r.worker !== a.worker),
					"reviews need fresh leaves",
				);
				openWave(
					a,
					input.wave,
					input.reviewers.map((r) => (serial ? { ...r, worker: null } : r)),
					serial ? "serial" : undefined,
				);
			} else if (command === "review-bind") {
				source(s, root);
				reviewOpen(a);
				ensure(a.wave.mode === "serial", "binding requires a serial review wave");
				const slot = slots(a).find((r) => r.id === input.id);
				ensure(slot && slot.worker === null && !slot.packet, "review slot is not vacant");
				ensure(
					slots(a).every((r) => !r.worker || (r.packet && r.packet.status !== "blocked")),
					"finish the current serial reviewer before binding another",
				);
				ensure(!recordedReviewWorkers(s, a).has(input.worker), "binding needs a fresh reviewer");
				slot.worker = input.worker;
			} else if (command === "review-resume") {
				source(s, root);
				const slot = slots(a).find((r) => r.id === input.id);
				ensure(slot && !a.wave.aggregated && a.wave.head === a.head, "review cannot resume");
				serialReplacement(s, a, slot, input.newWorker);
				ensure(
					!slot.packet || slot.packet.status === "blocked",
					"valid completed review cannot be replaced",
				);
				verifyArtifact(root, input.stopped.evidence);
				ensure(
					input.stopped.executor === s.executor &&
						input.stopped.sessions.some((w) => w.id === slot.worker) &&
						(a.wave.mode !== "serial" || input.stopped.sessions.length === 1),
					"old reviewer stopped proof required",
				);
				ensure(
					![s.owner, a.worker, ...slots(a).map((r) => r.worker)].includes(input.newWorker),
					"resume needs a fresh reviewer",
				);
				slot.history ??= [];
				slot.history.push({ worker: slot.worker, packet: slot.packet, stopped: input.stopped });
				slot.worker = input.newWorker;
				slot.packet = null;
			} else if (command === "review-supersede") {
				supersedeReview(root, s, a, input);
			} else if (command === "review-format-retry") {
				source(s, root);
				const slot = slots(a).find((r) => r.id === input.id);
				ensure(slot && !slot.packet && !a.wave.aggregated, "review not replaceable");
				serialReplacement(s, a, slot, input.newWorker);
				const key = `${a.wave.id}/${slot.id}`;
				ensure(!a.formatRetries.includes(key), "one formatting replacement exhausted");
				ensure(
					![s.owner, a.worker, ...slots(a).map((r) => r.worker)].includes(input.newWorker),
					"replacement must be fresh",
				);
				a.formatRetryHistory.push({
					wave: a.wave.id,
					id: slot.id,
					oldWorker: slot.worker,
					newWorker: input.newWorker,
					reason: input.reason,
				});
				slot.worker = input.newWorker;
				a.formatRetries.push(key);
			} else if (command === "review-submit") {
				source(s, root);
				ensure(a.wave.head === a.head && !a.wave.aggregated, "review wave HEAD changed/closed");
				const slot = verifyReview(root, a, input.packet);
				ensure(!slot.packet, "review already recorded");
				slot.packet = input.packet;
			} else if (command === "aggregate") {
				source(s, root);
				reviewOpen(a);
				ensure(a.wave.head === a.head && !a.wave.aggregated, "review wave HEAD changed/closed");
				ensure(
					slots(a).every((r) => r.packet && r.packet.status !== "blocked"),
					"missing/blocked review",
				);
				const grouped = new Map();
				for (const r of slots(a))
					for (const f of r.packet.findings)
						if (reviewObligation(f)) addObligation(grouped, r.id, f);
				a.obligations = orderedObligations(grouped);
				a.aggregateHead = a.head;
				a.wave.aggregated = true;
				a.waveHistory[a.waveHistory.length - 1] = structuredClone(a.wave);
				for (const entry of a.supersedeHistory ?? [])
					if (entry.replacement === a.wave.id)
						entry.disposition = { wave: a.wave.id, head: a.head };
			} else if (command === "receipt") {
				commit(root, input.head);
				ensure(input.head === a.head, "receipt must bind current checkpoint HEAD");
				ensure(!a.receipts.some((r) => r.id === input.id), "receipt ID already exists");
				ensure(
					input.result === "pass"
						? input.tests > 0 && input.suites > 0 && input.reason === null
						: !!input.reason && input.tests === 0 && input.suites === 0,
					"positive counts or explicit non-applicability required",
				);
				verifyArtifact(root, input.evidence);
				for (const p of input.impact.paths) {
					if (p !== ".") safePath(p);
					git(root, "rev-parse", p === "." ? `${input.head}^{tree}` : `${input.head}:${p}`);
				}
				for (const c of input.impact.contracts) trackedArtifact(root, input.head, c);
				a.receipts.push({ ...input, owner: undefined, revision: undefined, validAt: [input.head] });
			} else if (command === "reuse") {
				commit(root, input.head);
				ensure(input.head === a.head, "reuse must bind current HEAD");
				const receipt = a.receipts.find((r) => r.id === input.id);
				ensure(receipt && receipt.result === "pass", "only passing receipt may be reused");
				ensure(input.environment === receipt.impact.environment, "environment changed");
				// Compare every changed path to the declared COMPLETE dependency surface.
				// Missing/unknown impact must be represented as ['.'] by the producer.
				for (const p of receipt.impact.paths)
					ensure(
						git(
							root,
							"rev-parse",
							p === "." ? `${receipt.head}^{tree}` : `${receipt.head}:${p}`,
						) === git(root, "rev-parse", p === "." ? `${input.head}^{tree}` : `${input.head}:${p}`),
						"receipt dependency changed",
					);
				for (const c of receipt.impact.contracts) trackedArtifact(root, input.head, c);
				if (!receipt.validAt.includes(input.head)) receipt.validAt.push(input.head);
			} else if (command === "ruling") {
				source(s, root);
				ensure(
					a.phase === "ruling" && input.head === a.head && a.rulings < 3,
					"ruling state/bound mismatch",
				);
				verifyArtifact(root, input.packet);
				requiredReceipts(a, input.head);
				a.rulings++;
				a.rulingHistory.push({ verdict: input.verdict, head: input.head, packet: input.packet });
				if (input.verdict === "accept")
					a.accepted = { head: a.head, base: a.base, packet: input.packet };
				else {
					a.accepted = null;
					a.obligations = [
						{ invariant: "release-ruling", findings: [input.packet.path], paths: [] },
					];
				}
			} else if (command === "complete-story") {
				ensure(
					a.phase === "complete" && a.accepted?.head === input.candidate,
					"story lifecycle/acceptance incomplete",
				);
				for (const h of [input.candidate, input.landed, input.main, input.bookkeeping])
					commit(root, h);
				ensure(
					input.main === git(root, "rev-parse", "origin/main"),
					"refresh main before completing story",
				);
				ensure(
					git(root, "rev-parse", `${input.candidate}^{tree}`) ===
						git(root, "rev-parse", `${input.landed}^{tree}`),
					"rebase landing tree differs from accepted candidate",
				);
				ensure(
					isAncestor(root, a.accepted.base, input.landed) &&
						isAncestor(root, input.landed, input.bookkeeping) &&
						isAncestor(root, input.bookkeeping, input.main),
					"landing/bookkeeping not on main",
				);
				ensure(
					matchesDoneRecord(root, input.bookkeeping, a.story, input.doneRecord),
					"matching story done record required",
				);
				const receipt = a.receipts.find((r) => r.id === input.postmergeReceipt);
				ensure(
					receipt?.phase === "postmerge" &&
						receipt.result === "pass" &&
						receipt.validAt.includes(input.landed),
					"executed postmerge receipt required",
				);
				ensure(
					input.cleanup === "complete" || !!input.cleanupReason,
					"deferred cleanup needs reason",
				);
				s.completed.push({
					story: a.story,
					pr: input.pr,
					candidate: input.candidate,
					landed: input.landed,
					bookkeeping: input.bookkeeping,
					doneRecord: input.doneRecord,
					cleanup: input.cleanup,
					cleanupReason: input.cleanupReason,
					receipts: a.receipts,
					rulings: a.rulings,
					remediationWaves: a.remediationWaves,
					archive: a,
				});
				s.active = null;
			}
		}
		event(s, command, input);
		return s;
	});
	return { ...digestSummary(result), statePath: path.join(storeRoot(root), `${request}.json`) };
}

export function reviewSchema(root, request, reviewId) {
	const s = load(root, request),
		a = source(s, root);
	reviewOpen(a);
	const slot = slots(a).find((r) => r.id === reviewId);
	ensure(slot, "review not registered");
	return boundReview(slot, a.head);
}
export function validateReview(root, request, packet) {
	const s = load(root, request);
	source(s, root);
	verifyReview(root, current(s), packet);
	return { valid: true };
}
export function cli(args) {
	const command = args.shift();
	if (command === "schema") {
		const name = args.shift();
		ensure(args.length === 0 && schemas[name], "use schema <command>");
		return { $schema: "https://json-schema.org/draft/2020-12/schema", ...schemas[name] };
	}
	if (command === "help")
		return {
			commands: Object.keys(schemas),
			readOnly: [
				"help",
				"schema <command>",
				"review-schema --request <id> --review <id>",
				"validate-review --request <id> --input -",
				"status",
				"summary",
			],
			usage: "node scripts/implementation-loop.mjs <command> --request <id> --input -",
			state: "common Git directory / implementation-loop-015",
		};
	const options = {};
	while (args.length) {
		const key = args.shift();
		ensure(
			["--request", "--input", "--review"].includes(key) &&
				!Object.hasOwn(options, key) &&
				args.length,
			"unknown, duplicate or missing argument",
		);
		options[key] = args.shift();
	}
	validate(options["--request"], id, "request");
	const root = git(process.cwd(), "rev-parse", "--show-toplevel");
	if (command === "review-schema")
		return reviewSchema(root, options["--request"], options["--review"]);
	let input = {};
	if (options["--input"]) {
		ensure(options["--input"] === "-", "use --input -; arbitrary file reads are not supported");
		const raw = fs.readFileSync(0, "utf8");
		ensure(raw.length <= 4 * 1024 * 1024, "input too large");
		try {
			input = JSON.parse(raw);
		} catch {
			throw new Error("invalid JSON; input content withheld");
		}
	}
	if (command === "validate-review") return validateReview(root, options["--request"], input);
	return run(root, command, options["--request"], input);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	try {
		console.log(JSON.stringify(cli(process.argv.slice(2)), null, 2));
	} catch (error) {
		console.error(
			JSON.stringify({
				status: "blocked",
				reason: error.message.startsWith("Command failed:")
					? "Git verification failed; inspect the referenced object locally"
					: error.message,
			}),
		);
		process.exitCode = 1;
	}
}
