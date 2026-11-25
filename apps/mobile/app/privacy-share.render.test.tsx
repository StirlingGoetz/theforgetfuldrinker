import { afterEach, beforeEach, describe, expect, jest, test } from "@jest/globals";

declare const R5_SHARE_JEST_BARRIER: unique symbol;

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Share, TextInput } from "react-native";
import { __control } from "../src/__mocks__/expo-router.ts";
import { setStoreRuntime } from "../src/data/runtime-access.ts";
import {
	createR3Fixture,
	type R3Fixture,
} from "../src/services/backup/restore-outcomes-sqlite.test.helpers.ts";
import { strings } from "../src/strings/en.ts";
import EntryShare from "./entry/[id]/share.tsx";

// No composer/read/projection replacement: real route reads real migrated rows.
let fixture: R3Fixture | undefined;
beforeEach(() => {
	__control.reset();
	jest.spyOn(Share, "share").mockResolvedValue({ action: Share.dismissedAction });
	jest.spyOn(AccessibilityInfo, "announceForAccessibility").mockImplementation(() => undefined);
});
afterEach(async () => {
	const errors: unknown[] = [];
	try {
		cleanup();
		await act(async () => {});
	} catch (error) {
		errors.push(error);
	}
	try {
		if (fixture) {
			await fixture.cleanup();
			expect(fixture.cleanupState()).toEqual({
				closed: true,
				destroyed: true,
				pending: 0,
				intListener: false,
				termListener: false,
			});
		}
	} catch (error) {
		errors.push(error);
	} finally {
		fixture = undefined;
		setStoreRuntime(null);
		jest.restoreAllMocks();
		__control.reset();
	}
	if (errors.length) throw new AggregateError(errors, "R5-SHARE-CLEANUP-FAILED");
});
async function mount() {
	fixture = createR3Fixture({ installSignals: true });
	setStoreRuntime({
		database: fixture.database,
		meta: fixture.meta,
		writeQueue: fixture.writeQueue,
		draft: fixture.options.draft,
	} as never);
	__control.setParams({ id: "r3-old-a" });
	render(<EntryShare />);
	await act(async () => {});
}
async function edit(value: string) {
	await act(async () => {
		fireEvent.press(screen.getByTestId("share-preview-edit"));
	});
	const editor = screen.UNSAFE_getAllByType(TextInput).find((node) => node.props.multiline);
	expect(editor).toBeDefined();
	await act(async () => {
		fireEvent.changeText(editor!, value);
	});
}
async function send() {
	await act(async () => {
		fireEvent.press(screen.getByRole("button", { name: strings.shareSendLabel }));
	});
}

describe("R5 editable preview disclosure uses actual composer and share seam", () => {
	test("R5-P04 synthetic identity redaction while editing stays open sends previous finished text only", async () => {
		await mount();
		const before = fixture!.state();
		const counts = fixture!.counts();
		// First finish an edit that explicitly contains a synthetic bottle identity.
		const finished = "SYNTHETIC BOTTLE IDENTITY — previous finished preview";
		await edit(finished);
		await act(async () => {
			fireEvent.press(screen.getByTestId("share-preview-edit"));
		});
		expect(screen.getByText(finished)).toBeTruthy();
		const redacted = "Bottle identity removed — SYNTHETIC unfinished redaction";
		await edit(redacted);
		const editor = () =>
			screen.UNSAFE_getAllByType(TextInput).find((node) => node.props.multiline)!;
		expect(editor().props.value).toBe(redacted);
		await send();
		expect(jest.mocked(Share.share).mock.calls).toEqual([[{ message: finished }]]);
		expect(editor().props.value).toBe(redacted);
		// Finishing the same edit changes the next message, never stored record data.
		await act(async () => {
			fireEvent.press(screen.getByTestId("share-preview-edit"));
		});
		await send();
		expect(jest.mocked(Share.share).mock.calls).toEqual([
			[{ message: finished }],
			[{ message: redacted }],
		]);
		expect(fixture!.state()).toBe(before);
		expect(fixture!.counts()).toEqual(counts);
		expect(fixture!.writerRequests).toHaveLength(0);
		expect(__control.calls).toEqual([]);
		expect(AccessibilityInfo.announceForAccessibility).not.toHaveBeenCalled();
	});
	test("R5-P04 whitespace-only finished edit reverts to composed message without store effects", async () => {
		await mount();
		const before = fixture!.state();
		const counts = fixture!.counts();
		await send();
		const composed = jest.mocked(Share.share).mock.calls[0]![0].message!;
		await edit(" \n\t\u200b\u2060 ");
		await act(async () => {
			fireEvent.press(screen.getByTestId("share-preview-edit"));
		});
		expect(screen.getByText(composed)).toBeTruthy();
		await send();
		expect(jest.mocked(Share.share).mock.calls).toEqual([
			[{ message: composed }],
			[{ message: composed }],
		]);
		expect(fixture!.state()).toBe(before);
		expect(fixture!.counts()).toEqual(counts);
		expect(fixture!.writerRequests).toHaveLength(0);
		expect(__control.calls).toEqual([]);
		expect(AccessibilityInfo.announceForAccessibility).not.toHaveBeenCalled();
	});

	test("R5-P04 user-added synthetic private text goes verbatim to OS message only; dismiss retains editor", async () => {
		await mount();
		const before = fixture!.state();
		const counts = fixture!.counts();
		const value = "  SYNTHETIC user-added private note\nSYNTHETIC price £13.25 🍂  ";
		await edit(value);
		// The existing toggle commits the editor into the held preview before Send.
		await act(async () => {
			fireEvent.press(screen.getByTestId("share-preview-edit"));
		});
		await send();
		expect(Share.share).toHaveBeenCalledTimes(1);
		expect(jest.mocked(Share.share).mock.calls[0]).toEqual([{ message: value }]);
		expect(screen.getByText(value)).toBeTruthy();
		await act(async () => {
			fireEvent.press(screen.getByTestId("share-preview-edit"));
		});
		expect(
			screen.UNSAFE_getAllByType(TextInput).find((node) => node.props.multiline)!.props.value,
		).toBe(value);
		expect(fixture!.state()).toBe(before);
		expect(fixture!.counts()).toEqual(counts);
		expect(fixture!.writerRequests).toHaveLength(0);
		expect(__control.calls).toEqual([]);
		expect(AccessibilityInfo.announceForAccessibility).not.toHaveBeenCalled();
	});
	test("R5-P04 target switch resets private edit; fresh composition never carries notes/price", async () => {
		await mount();
		const before = fixture!.state();
		await edit("SYNTHETIC PRIVATE EDIT SHOULD RESET");
		await act(async () => {
			fireEvent.press(screen.getByTestId("share-target-ai-find-similar"));
		});
		await send();
		const args = jest.mocked(Share.share).mock.calls[0];
		expect(args).toBeDefined();
		expect(args).toHaveLength(1);
		expect(Object.keys(args![0])).toEqual(["message"]);
		const value = args![0].message!;
		expect(value).not.toContain("SYNTHETIC PRIVATE EDIT SHOULD RESET");
		expect(value).not.toContain("Synthetic\nverbatim {n} 🍂");
		expect(value).not.toContain("£0.00");
		expect(fixture!.state()).toBe(before);
		expect(fixture!.writerRequests).toHaveLength(0);
	});
});
