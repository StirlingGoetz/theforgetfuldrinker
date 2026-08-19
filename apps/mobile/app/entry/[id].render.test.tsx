// UNIT-LEVEL (mocked expo-router + store bridges) — never cited as native navigation/routing proof.
//
// ATDD Story 2.4 — AC1 S7 single-doorway drill-in (entry/[id]) — Coverage Plan
// S7-doorway + S7-seam (design §E; R-012: the NATIVE doorway coverage — tap-through
// from a catalog row — is impossible at E2 (no entries data) and stays NAMED,
// deferred to 4.5/4.6; this L2 doorway arm is the binding E2 proof). Contract:
//   - the route receives the entry ID from route params ONLY (the mock
//     useLocalSearchParams supplies {id: FIXT...}; no data props exist — the
//     doorway is single and parent-agnostic);
//   - the entry-read seam (mocked module, recording double) is called EXACTLY
//     ONCE with the route-param id as a parameter (params deep-equal [id] —
//     the seam signature readEntryRow(query, id): the screen passes the id,
//     never forwarded data — the L1 S7-seam arm pins the query-side capture);
//   - the E2 not-found resolution renders the string-keyed placeholder detail
//     body (strings.entryDetailPlaceholderBody — 4.5/4.6 replace the body,
//     the doorway stays);
//   - back-only DrillInHeader chrome; NO BottomBar/GlobalHeader.
// RED at baseline 8f218cb: app/entry/[id].tsx absent — ERR_MODULE_NOT_FOUND
// names the route module (and the entry-read mock registry names its module
// if the real seam is still absent at mock-application time — both name the
// missing piece; never a config crash).

import { render, screen } from "@testing-library/react-native";
import { beforeEach, describe, expect, jest, test } from "@jest/globals";

import { strings } from "../../src/strings/en.ts";
import { __control } from "../../src/__mocks__/expo-router.ts";
// Baseline 8f218cb: the route module below is the ATDD red — jest names the missing module
// at suite load (file-level red, 2.3 precedent). The seam mock above registers against the
// same specifier the route imports, so post-DEV the mock applies to the route's call.
import EntryDetail from "./[id].tsx";

const FIXT_ID = "FIXT-ENTRY-0001"; // FIXT-class fictional id (2.3 fixture discipline)

// The seam double: the single-doorway proof rides on its recorded call shape.
jest.mock("../../src/data/entry-read.ts", () => ({
	readEntryRow: jest.fn(async () => null),
}));

import { readEntryRow } from "../../src/data/entry-read.ts";

const mockRead = jest.mocked(readEntryRow);

describe("S7-doorway: entry/[id] single-doorway drill-in (unit-level)", () => {
	beforeEach(() => {
		jest.clearAllMocks();
		__control.reset();
	});

	test("params-only input ⇒ the seam is called EXACTLY once with the route-param id; the not-found placeholder detail renders", () => {
		
		__control.setParams({ id: FIXT_ID });
		render(<EntryDetail />);
		expect(mockRead).toHaveBeenCalledTimes(1);
		const [first, ...rest] = mockRead.mock.calls[0];
		expect(mockRead.mock.calls[0].length).toBe(2);
		expect(rest.length).toBe(1);
		// the seam's first argument is the app's query seam object (pinned seam shape —
		// the L1 S7-seam arm pins its statement/param capture); it must be an object,
		// never a data payload
		expect(typeof first).toBe("object");
		expect(first).not.toBeNull();
		// the id travels as the seam's id argument (no forwarded data — single doorway)
		expect(mockRead.mock.calls[0][1]).toBe(FIXT_ID);
		// E2 not-found ⇒ the placeholder detail body (key-anchored)
		expect(screen.queryByText(strings.entryDetailPlaceholderBody)).toBeTruthy();
		// drill-in chrome contract
		expect(screen.queryByTestId("drill-in-header")).toBeTruthy();
		expect(screen.getAllByTestId("drill-in-header-exit")).toHaveLength(1);
		expect(screen.queryByTestId("global-bottom-bar")).toBeNull();
		expect(screen.queryByTestId("global-header")).toBeNull();
	});

	test("no route params ⇒ no seam call with an id (the doorway is id-driven — vacuous ids never reach the store)", () => {
		
		__control.setParams({});
		render(<EntryDetail />);
		for (const call of mockRead.mock.calls) {
			expect(call[1]).not.toBeUndefined();
		}
	});
});

