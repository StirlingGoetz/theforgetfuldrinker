// UNIT-LEVEL (mocked native bridges) — never cited as at-rest/keychain/real-migration proof.
//
// ATDD Story 2.3 — AC2/AC3 A2-initfail arm + P1 A2-retry (test-design-story-2-3.md
// contract pin-down §G failure surface: REAL 2.2 QuietError full-page + REAL
// strings module; ONLY errorStoreRead + errorStoreReadAction consumed; NO ERR_
// literal in the tree — vacuity-guarded after the message presence half; exactly
// one recovery action; code exact-match ERR_STORE_READ_FAILED via the pinned
// re-export, never string-produced in the boundary per static-corpus §G arm).
// L2 jest-expo/RNTL suite: RED at baseline ae77ae4 — ./init-failure-boundary.ts absent.

import { QuietError } from "@forgetfuldrinker/ui-native";
import { describe, expect, jest, test } from "@jest/globals";
import { render, screen, userEvent, waitFor } from "@testing-library/react-native";
import { useState } from "react";
import { strings } from "../strings/en.ts";

import { StoreInitFailureView, storeInitFailureCode } from "./init-failure-boundary.ts";

describe("A2-initfail harness self-proof: red is the missing boundary module, never a config crash", () => {
	test("REAL QuietError + REAL strings modules resolve (they are 2.2 canon, consumed never relitigated)", () => {
		expect(QuietError).toBeDefined();
		expect(typeof strings.errorStoreRead).toBe("string");
		expect(typeof strings.errorStoreReadAction).toBe("string");
	});
});

describe("A2-initfail: the raised code exact-matches the domain public-entry vocabulary (never string-produced)", () => {
	test("pinned re-export carries the exact locked code", () => {
		expect(storeInitFailureCode).toBe("ERR_STORE_READ_FAILED");
	});
});

describe("A2-initfail: forced init rejection renders the seeded pair through the REAL QuietError full-page", () => {
	test("renders errorStoreRead + errorStoreReadAction verbatim (2.2-seeded copy, no new user-facing copy)", () => {
		render(<StoreInitFailureView retryInit={async () => {}} />);
		expect(screen.getByText(strings.errorStoreRead)).toBeTruthy();
		expect(screen.getByText(strings.errorStoreReadAction)).toBeTruthy();
	});

	test("composed through the REAL QuietError (full-page variant, copy-free contract — message arrives via props)", () => {
		const tree = render(<StoreInitFailureView retryInit={async () => {}} />).toJSON();
		expect(tree).toBeTruthy();
		// Presence-half first: the seeded message is rendered (vacuity guard).
		expect(screen.getByText(strings.errorStoreRead)).toBeTruthy();
		expect(screen.getByTestId("quiet-error")).toBeTruthy();
	});

	test("the tree carries NO ERR_ literal anywhere (vacuity-guarded: message proven present above)", () => {
		render(<StoreInitFailureView retryInit={async () => {}} />);
		expect(screen.getByText(strings.errorStoreRead)).toBeTruthy();
		const allText = screen.toJSON();
		const flat = JSON.stringify(allText);
		expect(/ERR_[A-Z_]+/.test(flat)).toBe(false);
	});

	test("exactly one recovery action (Quiet Error convention — single recovery path)", () => {
		render(<StoreInitFailureView retryInit={async () => {}} />);
		const actions = screen.getAllByRole("button");
		expect(actions).toHaveLength(1);
	});
});

describe("A2-retry (P1): Try again re-invokes the init seam — failure re-arms, success clears", () => {
	const retrySpy = jest.fn<() => Promise<void>>();

	function Harness({ succeedOnAttempt }: { succeedOnAttempt: number }) {
		const [failed, setFailed] = useState(true);
		const attempts = useRefLike(0);
		const retryInit = async () => {
			attempts.current += 1;
			await retrySpy();
			if (attempts.current >= succeedOnAttempt) setFailed(false);
		};
		return failed ? <StoreInitFailureView retryInit={retryInit} /> : null;
	}

	// Minimal ref harness (jest-expo: useRef works; a tiny helper keeps the counter
	// stable across failure renders without re-mounting).
	function useRefLike<T>(initial: T) {
		const ref = useState(() => ({ current: initial }))[0];
		return ref;
	}

	test("press fires the init seam exactly once per press", async () => {
		retrySpy.mockClear().mockResolvedValue(undefined);
		render(<Harness succeedOnAttempt={2} />);
		const action = screen.getByText(strings.errorStoreReadAction);
		const user = userEvent.setup();
		await user.press(action);
		await waitFor(() => {
			expect(retrySpy).toHaveBeenCalledTimes(1);
		});
		await user.press(action);
		await waitFor(() => {
			expect(retrySpy).toHaveBeenCalledTimes(2);
		});
	});

	test("failure re-arms the Quiet Error; success on a later attempt renders the normal path", async () => {
		render(<Harness succeedOnAttempt={2} />);
		expect(screen.getByText(strings.errorStoreRead)).toBeTruthy();
		const action = screen.getByText(strings.errorStoreReadAction);
		const user = userEvent.setup();
		await user.press(action);
		// first attempt fails: view re-armed (message still present — never blank, never a crash)
		await waitFor(() => {
			expect(screen.getByText(strings.errorStoreRead)).toBeTruthy();
		});
		await user.press(action);
		// second attempt succeeds: the Quiet Error clears, normal path renders
		await waitFor(() => {
			expect(screen.queryByText(strings.errorStoreRead)).toBeNull();
		});
	});
});
