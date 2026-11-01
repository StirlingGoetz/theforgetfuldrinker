// Story 5.3 (FR-32; UX-DR9/UX-DR6) — the pure evidence-honesty composition and
// rendering-gate module for the palate home route. Sibling of the 5.2
// `palate-states.ts` decision module: pure, copy-free, store-free, Node-testable.
// It owns the pinned honesty denominators and the forbidden-ornament gate —
// never `packages/domain` (zero engine edits), never `packages/ui-native`
// (UX-DR9: the claim row is built page-local and stays there).
//
// Pinned denominators (the honesty contract 5.4 navigates against):
//   - Family fractions `{Tag} — {liked} of {n} Liked · {loved} of {n} Loved`
//     (2026-10-31 founder decision: BOTH "I'd order it again" verdict words are
//     stored truth and both report): each k = rows among the family's supporting
//     set with verdict EXACTLY that word (locked-vocabulary equality;
//     absent/`null` verdict is absence, never invented), counted in ONE pass over
//     the SAME supporting set so both fractions share ONE denominator; n = the
//     family's observations from the locked 5.1 derivation — consumed verbatim,
//     NEVER re-derived. The supporting set uses the SAME caller-injected
//     `familyForTag` projection the engine consumed with membership-set semantics
//     (an entry counts once per family even with multiple same-family tags;
//     retired/unknown tags contribute nothing), so k <= n always holds for each
//     word. Disliked/Fine are never counted.
//   - Intensity claim row `You lean {pole} over {pole} ({k} of {n} answered)`:
//     the pole rides the locked engine output verbatim (the builder receives NO
//     rows, so recomputation from rows is structurally impossible — no fork);
//     k = that slider's engine `answered` count (explicit null never counted;
//     stored 0 is a value; 0.5 answered leans nowhere — the 5.1 unset-exclusion
//     contract); n = entryCount, never the answered count. Rows exist ONLY while
//     the axis subsection's 5.2 `claimAllowed` (floor = >=3 entries with that
//     slider answered) AND `pole != null` — a tie invents nothing.
//   - Evidence-or-silence (UX-DR6): a below-floor subsection produces NO row at
//     the data layer — silence, never invented copy.
//
// The rendering gate audits the {type, props, children} node trees the render
// lane hands it (render-tester JSON shape) over the EVIDENCE-ROW subtree only —
// never the page's framing copy (the leaning headline's evidence rides the
// leaning family's claim row on the same screen; the headline gains no separate
// ornament and stays OUTSIDE the audited surface). The near-empty counts line
// (bare totals, no denominator) also sits outside: a stated total is not an
// interpretive fraction, and the audited surface is the evidence-row subtree
// only. Fail-closed: every violation
// throws an Error whose message starts with "VIOLATION: <class>" (the 5.2
// planted-arm precedent).
//
// 5.3 remediation wave 1 (ornament-gate-disguise-breadth-gap): the rank class
// also covers ordinal ranks SPELLED OUT (first…tenth — "Second most poured
// spirit" no longer slips past the numeral patterns), and the chart class also
// covers the styled-bars sibling STRUCTURE (>=2 children each carrying
// props.style.height — carrier names are irrelevant). Known residual (recorded,
// parent-dispositioned — NOT an AC waiver): a state-driven count-up animation
// rides no serializable carrier in a static toJSON snapshot and is caught only
// partially (rank/adjective phrases); the audited surface carries no animation
// carrier and no ornament.
import type { PalateDerivation, PalateIntensityAxis } from "@forgetfuldrinker/domain";

import type { PalateStateDecision } from "./palate-states.ts";

/** One family's evidence inputs: the inline fractions' pinned denominators. */
export interface FamilyEvidenceRow {
	readonly family: string;
	/** Supporting rows with verdict EXACTLY "Liked" (membership set; absence is absence). */
	readonly liked: number;
	/** Supporting rows with verdict EXACTLY "Loved" (membership set; absence is absence). */
	readonly loved: number;
	/** The locked 5.1 derivation's observations for the family — consumed, never re-derived. */
	readonly observations: number;
}

/** One intensity axis's evidence inputs for the frozen answered-count template. */
export interface IntensityEvidenceRow {
	readonly axis: PalateIntensityAxis;
	/** Engine pole, verbatim ("low" | "high" — internal identifiers, never user-facing). */
	readonly pole: "low" | "high";
	/** k: that slider's engine `answered` count, verbatim (0 is a value). */
	readonly answered: number;
	/** n: the decision's entryCount, never the answered count. */
	readonly entryCount: number;
	/** Leaning pole word (the frozen cell's FIRST {pole}). */
	readonly leaningWord: string;
	/** Opposite pole word (the frozen cell's SECOND {pole}). */
	readonly oppositeWord: string;
}

export interface FamilyEvidenceInput {
	readonly rows: readonly {
		readonly flavor_tags: readonly string[];
		readonly verdict: string | null;
	}[];
	readonly decision: PalateStateDecision;
	readonly familyForTag: (tagId: string) => string | null | undefined;
}

export interface IntensityEvidenceInput {
	readonly decision: PalateStateDecision;
	readonly derivation: PalateDerivation;
	/** The EXISTING locked endpoint cells per axis ([left/lower, right/upper]). */
	readonly endpointWords: Readonly<Record<PalateIntensityAxis, readonly [string, string]>>;
}

type PalateClaimsDecision = Extract<PalateStateDecision, { state: "full" | "emerging" }>;

function isClaimsDecision(decision: PalateStateDecision): decision is PalateClaimsDecision {
	if (typeof decision !== "object" || decision === null) {
		throw new TypeError("Palate evidence composition received a malformed decision");
	}
	// Only the claims states carry subsections; every other state (and every
	// failure arm) is silence at the data layer.
	return decision.state === "full" || decision.state === "emerging";
}

/**
 * Per-family evidence inputs from the ALREADY-READ rows plus the locked
 * decision (which mirrors the engine verbatim). One row per claimAllowed
 * family subsection, in engine first-discovery order; below-floor subsections
 * produce nothing (UX-DR6 silence at the data layer).
 */
export function buildFamilyEvidenceRows(input: FamilyEvidenceInput): readonly FamilyEvidenceRow[] {
	if (!Array.isArray(input.rows)) {
		throw new TypeError("Palate evidence composition received a malformed rows array");
	}
	if (typeof input.familyForTag !== "function") {
		throw new TypeError("Palate evidence composition received a malformed familyForTag resolver");
	}
	const decision = input.decision;
	if (!isClaimsDecision(decision)) return [];
	const output: FamilyEvidenceRow[] = [];
	for (const subsection of decision.subsections) {
		if (subsection.subsection !== "family" || !subsection.claimAllowed) continue;
		let liked = 0;
		let loved = 0;
		for (const row of input.rows) {
			if (typeof row !== "object" || row === null || !Array.isArray(row.flavor_tags)) {
				throw new TypeError("Palate evidence composition received a malformed stored row");
			}
			// Membership set: ONE tag resolving to the family makes the entry a
			// supporting entry — tag multiplicity never multiplies the count, and
			// retired/unknown tags resolve to nothing (they contribute no k, no n).
			let supports = false;
			for (const tag of row.flavor_tags) {
				if (input.familyForTag(tag) === subsection.family) {
					supports = true;
					break;
				}
			}
			// Verdict equality is EXACT locked-vocabulary equality, judged in the SAME
			// pass over the SAME supporting set; absent/null verdict is absence — such
			// rows stay inside n but never enter either k. Liked and Loved are counted
			// independently (only these two words carry a count).
			if (!supports) continue;
			if (row.verdict === "Liked") liked += 1;
			else if (row.verdict === "Loved") loved += 1;
		}
		output.push({
			family: subsection.family,
			liked,
			loved,
			// n = the subsection's observations from the locked 5.1 derivation —
			// consumed verbatim, never re-derived.
			observations: subsection.observations,
		});
	}
	return output;
}

/**
 * Per-axis intensity evidence inputs. The builder receives NO rows — the pole
 * and answered count ride the locked engine output verbatim (no fork, no
 * recomputation); only the 5.2 decision's `claimAllowed` gate and entryCount
 * join them. One row per claimAllowed axis subsection with a non-null pole, in
 * the locked axis order; a tie or a below-floor axis invents nothing.
 */
export function buildIntensityEvidenceRows(
	input: IntensityEvidenceInput,
): readonly IntensityEvidenceRow[] {
	if (!isClaimsDecision(input.decision)) return [];
	const decision = input.decision;
	const derivation = input.derivation;
	if (
		typeof derivation !== "object" ||
		derivation === null ||
		!Array.isArray(derivation.intensity)
	) {
		throw new TypeError("Palate evidence composition received a malformed derivation");
	}
	const endpointWords = input.endpointWords;
	if (typeof endpointWords !== "object" || endpointWords === null) {
		throw new TypeError("Palate evidence composition received malformed endpoint words");
	}
	const output: IntensityEvidenceRow[] = [];
	for (const subsection of decision.subsections) {
		if (subsection.subsection !== "axis" || !subsection.claimAllowed) continue;
		// The locked engine claim for this axis, consumed verbatim. A missing
		// claim invents nothing (silence, never a guess).
		const claim = derivation.intensity.find((candidate) => candidate?.axis === subsection.axis);
		// Row-gating predicate: claimAllowed AND pole != null — a tie (pole null)
		// yields NO input regardless of the answered count.
		if (!claim || (claim.pole !== "low" && claim.pole !== "high")) continue;
		const endpoints = endpointWords[subsection.axis];
		if (
			!Array.isArray(endpoints) ||
			endpoints.length !== 2 ||
			typeof endpoints[0] !== "string" ||
			typeof endpoints[1] !== "string"
		) {
			throw new TypeError("Palate evidence composition received malformed endpoint words");
		}
		// Engine `low` = the left/lower endpoint, `high` = the right/upper endpoint.
		const leaningWord = claim.pole === "low" ? endpoints[0] : endpoints[1];
		const oppositeWord = claim.pole === "low" ? endpoints[1] : endpoints[0];
		output.push({
			axis: subsection.axis,
			pole: claim.pole,
			// k verbatim from the engine (explicit null never counted; 0 is a value;
			// 0.5 answered leans nowhere — the 5.1 unset-exclusion contract).
			answered: claim.answered,
			// n = entryCount, NEVER the answered count (a crossed swap is dishonest).
			entryCount: decision.entryCount,
			leaningWord,
			oppositeWord,
		});
	}
	return output;
}

// ---------------------------------------------------------------------------
// Rendering gate (5.3-COMP-001): the forbidden-ornament + adjective gate. The
// evidence surface proves its honesty negatively — NO percentages, scores,
// ranks (numeric or spelled-out ordinals), charts (carrier words OR the
// styled-bars sibling structure), radar plots, or count-up animations exist,
// and NO adjective renders without an attached count (every rendered
// interpretive word rides its `k of n`).
// ---------------------------------------------------------------------------

interface AuditNode {
	readonly type?: unknown;
	readonly props?: unknown;
	readonly children?: unknown;
}

function violation(kind: string, detail: string): Error {
	return new Error(`VIOLATION: ${kind} — ${detail}`);
}

function auditChildren(node: AuditNode): unknown[] {
	const propsChildren =
		typeof node.props === "object" && node.props !== null
			? (node.props as { children?: unknown }).children
			: undefined;
	// Render-tester JSON carries children under props; the planted arm shape
	// carries them at the top level. Both carriers are audited.
	const raw = node.children !== undefined ? node.children : propsChildren;
	if (raw === null || raw === undefined) return [];
	return Array.isArray(raw) ? raw : [raw];
}

/** The ornament carrier is the node's type plus its testID (either may carry it). */
function auditCarrier(node: AuditNode): void {
	const type = typeof node.type === "string" ? node.type : "";
	const testID =
		typeof node.props === "object" && node.props !== null
			? (node.props as { testID?: unknown }).testID
			: undefined;
	const carrier = `${type} ${typeof testID === "string" ? testID : ""}`.trim();
	if (!carrier) return;
	if (/chart|graph/i.test(carrier)) throw violation("chart", `ornament carrier "${carrier}"`);
	if (/radar/i.test(carrier)) throw violation("radar", `ornament carrier "${carrier}"`);
	if (/animat|count-?up/i.test(carrier)) {
		throw violation("count-up", `ornament carrier "${carrier}"`);
	}
}

/**
 * A child's `props.style.height` when present — a number, or a nonempty string
 * (a percentage/px length). `style` may be a direct object or an array of
 * style objects (the render-tester serializes array styles). A numeric
 * StyleSheet registry id carries no inspectable height and is skipped.
 */
function styleHeightOf(child: unknown): number | string | null {
	if (typeof child !== "object" || child === null) return null;
	const props = (child as { props?: unknown }).props;
	if (typeof props !== "object" || props === null) return null;
	const style = (props as { style?: unknown }).style;
	if (style === null || style === undefined || typeof style === "string") return null;
	const entries = Array.isArray(style) ? style : [style];
	for (const entry of entries) {
		if (typeof entry !== "object" || entry === null) continue;
		const height = (entry as { height?: unknown }).height;
		if (typeof height === "number") return height;
		if (typeof height === "string" && height.trim() !== "") return height;
	}
	return null;
}

/**
 * The styled-bars chart class (5.3 remediation wave 1): >=2 sibling children
 * each carrying a `style.height` is a proportional-bars chart REGARDLESS of
 * what its type/testID are called (a neutral carrier must not evade the gate).
 */
function auditBarHeightSiblings(node: AuditNode): void {
	let bars = 0;
	for (const child of auditChildren(node)) {
		if (styleHeightOf(child) !== null) bars += 1;
	}
	if (bars >= 2) {
		throw violation(
			"chart",
			`proportional bar-height sibling structure (${bars} siblings carrying style.height)`,
		);
	}
}

/** Interpretive markers that must never render without their attached count. */
const ADJECTIVE_MARKER =
	/\b(?:leans?|leaning|mostly|favorite|dominant|prefers?|tends?|loved|liked)\b/gi;
/** The sanctioned attached-count shape: the frozen templates' `k of n`. */
const ATTACHED_COUNT = /\b\d+\s+of\s+\d+\b/g;

function auditText(text: string): void {
	if (text.trim() === "") return;
	if (/%|\bpercent/i.test(text)) {
		throw violation("percentage", `evidence text ${JSON.stringify(text)}`);
	}
	if (/\bscore/i.test(text) || /\b\d+(?:\.\d+)?\s*\/\s*\d+\b/.test(text)) {
		throw violation("score", `evidence text ${JSON.stringify(text)}`);
	}
	// Rank class covers numeric AND SPELLED ordinal ranks (5.3 remediation wave
	// 1: "Second most poured spirit" must not slip past the numeral patterns).
	if (
		/\brank/i.test(text) ||
		/#\d+/.test(text) ||
		/\b\d+\s*(?:st|nd|rd|th)\b/i.test(text) ||
		/\b(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth)\b/i.test(text)
	) {
		throw violation("rank", `evidence text ${JSON.stringify(text)}`);
	}
	// ONE attached count per DISTINCT interpretive marker: a row carrying both
	// "Liked" and "Loved" must show a count for each (the family fraction's two
	// `k of n` pairs), never one count standing in for two claims.
	const markers = new Set(
		[...text.matchAll(ADJECTIVE_MARKER)].map((match) => match[0].toLowerCase()),
	);
	const attachedCounts = [...text.matchAll(ATTACHED_COUNT)].length;
	if (markers.size > 0 && attachedCounts < markers.size) {
		throw violation(
			"adjective",
			`interpretive word without an attached count in ${JSON.stringify(text)}`,
		);
	}
}

/** The node's aggregated subtree text (string and numeric children, flattened). */
function collectNodeText(node: AuditNode): string {
	const parts: string[] = [];
	const walk = (current: unknown): void => {
		if (typeof current === "string") {
			parts.push(current);
			return;
		}
		if (typeof current === "number") {
			parts.push(String(current));
			return;
		}
		if (current === null || typeof current !== "object") return;
		if (Array.isArray(current)) {
			for (const child of current) walk(child);
			return;
		}
		for (const child of auditChildren(current as AuditNode)) walk(child);
	};
	for (const child of auditChildren(node)) walk(child);
	return parts.join(" ");
}

function auditSubtree(node: unknown): void {
	if (node === null || typeof node !== "object") return;
	if (Array.isArray(node)) {
		for (const child of node) auditSubtree(child);
		return;
	}
	const element = node as AuditNode;
	auditCarrier(element);
	// The styled-bars class hides behind neutral carriers: judge the node's
	// SIBLING structure, not its names.
	auditBarHeightSiblings(element);
	// Each node's aggregated subtree text is audited, so a marker and its count
	// are judged at the row unit they render as.
	auditText(collectNodeText(element));
	for (const child of auditChildren(element)) auditSubtree(child);
}

/**
 * Fail-closed rendering gate over the EVIDENCE-ROW subtree it is handed.
 * Throws `VIOLATION: <class>` for every forbidden ornament class and for any
 * interpretive word rendering without its attached count. The caller owns the
 * audited surface: the page's patterns/tallies evidence rows — never the
 * framing copy or the headline.
 */
export function auditEvidenceRendering(node: unknown): void {
	auditSubtree(node);
}
