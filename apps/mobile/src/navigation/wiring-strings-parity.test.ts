import assert from "node:assert/strict";
import { test } from "node:test";
import { strings } from "../strings/en.ts";
import { LIVE_SHAPE, SHAPES } from "./live-shape-pin.ts";

// ATDD Story 2.5 — D-25-3/NFR-10 (X2; Coverage Plan X2-strings-parity-additive, P1). The frozen
// 2.2/2.3 seeded error cells must stay BYTE-IDENTICAL per cell in BOTH D-25-3 shapes (NFR-10);
// the additive taxonomy-journey key pair is present with non-empty values IFF LIVE_SHAPE = A
// (absent under B — zero new keys). New keys ride the existing voice/content suites at terminal
// (auto-cover; counters pass through there). NAMED RED at baseline (shape A): the additive key
// pair does not exist yet — it lands step 5 with the extension.

/** Frozen seeded cells (verbatim pins copied from en.ts at base — byte-identity, per-cell counter). */
const FROZEN_CELLS: Record<string, string> = {
	errorEntryNotFound: "This entry can't be found.",
	errorEntryNotFoundAction: "Back",
	errorPalateDerive: "Your pours are still here — the palate view couldn't be drawn.",
	errorPalateDeriveAction: "Go to Catalog",
	errorShareCompose: "This entry can't be read.",
	errorShareComposeAction: "Back to entry",
	errorRestoreInvalidSentence: "Your current record was not changed.",
	errorStoreRead: "Couldn't load your record.",
	errorStoreReadAction: "Try again",
};

test("X2-strings-parity-additive: frozen cells byte-identical per-cell in BOTH shapes + additive taxonomy keys present iff LIVE_SHAPE=A", () => {
	const table = strings as unknown as Record<string, string>;
	let parityHeld = 0;
	for (const [key, pinned] of Object.entries(FROZEN_CELLS)) {
		assert.equal(
			table[key],
			pinned,
			`X2 NAMED RED: frozen cell '${key}' is NOT byte-identical to the seeded value — NFR-10 parity broken in shape ${LIVE_SHAPE}`,
		);
		parityHeld += 1;
	}
	console.log(
		`[X2] frozen cells verified byte-identical = ${parityHeld}/${Object.keys(FROZEN_CELLS).length} (shape-invariant)`,
	);

	const pins = SHAPES[LIVE_SHAPE];
	if (LIVE_SHAPE === "A") {
		for (const key of [pins.messageKey, pins.actionKey]) {
			assert.ok(
				table[key] !== undefined &&
					typeof table[key] === "string" &&
					(table[key] as string).length > 0,
				`X2 NAMED RED: the additive taxonomy-journey key '${key}' is ABSENT/empty while LIVE_SHAPE='A' — it lands step 5 with the shape-A extension`,
			);
		}
		console.log(
			`[X2] LIVE_SHAPE='A': additive keys present and non-empty (${pins.messageKey}, ${pins.actionKey})`,
		);
	} else {
		for (const key of [SHAPES.A.messageKey, SHAPES.A.actionKey]) {
			assert.ok(
				!(key in table),
				`X2 NAMED RED: LIVE_SHAPE='B' but shape-A additive key '${key}' is still present in the strings surface (src/strings/en.ts) — an unratified or incomplete flip-revert left it behind; shape B reuses 2.3's seeded copy and adds nothing`,
			);
		}
		console.log(
			`[X2] LIVE_SHAPE='B': shape-A additive keys (${SHAPES.A.messageKey}, ${SHAPES.A.actionKey}) absent from the strings surface — the fallback reuses 2.3's seeded copy and adds nothing`,
		);
	}
});
