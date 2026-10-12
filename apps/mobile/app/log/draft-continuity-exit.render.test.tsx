import { afterEach, describe, expect, jest, test } from "@jest/globals";
import { render, screen, userEvent, waitFor } from "@testing-library/react-native";
import { AccessibilityInfo, Alert } from "react-native";

import { __control, Stack } from "../../src/__mocks__/expo-router.ts";
import { createDraftRuntime, type StoreRuntime } from "../../src/data/connection.ts";
import * as runtimeAccess from "../../src/data/runtime-access.ts";
import { createWriteQueue } from "../../src/data/writer.ts";
import LogNew from "./new.tsx";

// Heavy composed suites mount the full /log/new screen; the 5,000 ms default
// timed out under post-merge load on byte-identical trees (story 3.8 close).
jest.setTimeout(15000);

// Story 3.8 automation-expansion pass — gaps the frozen C-suite does not own:
// the iOS swipe-pop disable and the pre-boot draft-read rejection arm. The
// frozen harness is not exported, so this file carries a minimal harness.

interface ScreenElement {
	props: { options?: Record<string, unknown> };
}

function seedRuntime(options: { rejectDraftRead?: boolean } = {}): void {
	const database = {
		getAllAsync: async (sql: string): Promise<readonly unknown[]> => {
			if (/FROM "draft"/i.test(sql)) {
				if (options.rejectDraftRead) throw new Error("harness: draft read rejection");
				return [];
			}
			return [];
		},
		runAsync: async (): Promise<unknown> => ({}),
	};
	const writeQueue = createWriteQueue();
	const draft = createDraftRuntime({
		database,
		writeQueue,
		setTimer: (fn: () => void, ms: number) => setTimeout(fn, ms),
		clearTimer: (id: unknown) => clearTimeout(id as ReturnType<typeof setTimeout>),
	});
	runtimeAccess.setStoreRuntime({
		database,
		meta: {},
		writeQueue,
		draft,
	} as unknown as StoreRuntime);
}

afterEach(() => {
	jest.restoreAllMocks();
	__control.reset();
	runtimeAccess.setStoreRuntime(null);
});

describe("Story 3.8 automation expansion (C05 swipe-pop, I01 pre-boot rejection)", () => {
	test("3.8-C05 [P0] the screen disables the iOS interactive swipe-pop so no gesture bypasses the discard confirmation", () => {
		seedRuntime();
		render(<LogNew />);
		const screens = screen.UNSAFE_getAllByType(Stack.Screen) as unknown as ScreenElement[];
		const withOptions = screens.filter((el) => el.props.options !== undefined);
		expect(withOptions.length).toBeGreaterThan(0);
		for (const el of withOptions) {
			expect(el.props.options).toMatchObject({ gestureEnabled: false });
		}
	});

	test("3.8-I01 [P0] a rejected pre-boot draft read resolves to a fresh form with no announcements and no discard prompt", async () => {
		const announce = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => {});
		const alert = jest.spyOn(Alert, "alert");
		seedRuntime({ rejectDraftRead: true });
		render(<LogNew />);

		// The form composes and reaches its default state — no crash, no spinner.
		await waitFor(() => expect(screen.getByTestId("log-flow-expression-section")).toBeTruthy());
		const exit = screen.getByTestId("drill-in-header-exit");
		expect(exit).toBeTruthy();

		// Fresh form is empty: the ✕ exits immediately with no prompt.
		const user = userEvent.setup();
		await user.press(exit);
		// TQ-2 remediation: the POSITIVE exit arm — a dead exit handler after a
		// rejected read must not pass as "fresh" (absence arms alone are not an
		// exit oracle).
		expect(__control.calls).toContainEqual({ method: "back", args: [] });
		expect(alert).not.toHaveBeenCalled();
		expect(announce).not.toHaveBeenCalled();
	});
});
