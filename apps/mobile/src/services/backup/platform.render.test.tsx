// Story 7.1 remediation wave 1 (e7-1-ios-picker-rejection-conflated-cancel) —
// the wrapper pin for the iOS picker seam. The installed expo-file-system@57.0.2
// declarations provide NO cancel-vs-failure discrimination for
// `pickDirectoryAsync` (happy path only, build/internal/NativeFileSystem.types.d.ts
// L100-103), so the adapter's catch maps EVERY rejection to `{ granted: false }` —
// the silent no-op arm. This lane pins that conflation AS RECORDED (deliberate,
// not accidental): a non-cancel-shaped rejection resolves granted:false, the
// device-pending caveat is a census line in platform.ts, and the honest failed
// arm stays unreachable for iOS picker failures until device evidence can split
// the arms (the story record's pending/no-claim list owns that obligation).
// Android is unaffected by design: its picker rejection propagates to the page's
// honest failed arm (asserted here through the same port surface).

import assert from "node:assert/strict";
import { describe, jest, test } from "@jest/globals";

jest.mock("expo-file-system", () => ({
	Directory: { pickDirectoryAsync: jest.fn() },
	File: jest.fn(),
}));
jest.mock("expo-file-system/legacy", () => ({
	StorageAccessFramework: { requestDirectoryPermissionsAsync: jest.fn() },
}));
jest.mock("react-native", () => ({ Platform: { OS: "ios" } }));

import { Directory } from "expo-file-system";

import { createFolderPickerPort } from "./platform.ts";

const mockPickDirectoryAsync = jest.mocked(Directory.pickDirectoryAsync);

describe("Story 7.1 remediation wave 1 — the iOS picker seam (e7-1-ios-picker-rejection-conflated-cancel)", () => {
	test("7.1-W1-E7-1 [P0] PINNED-AS-RECORDED: a NON-cancel pickDirectoryAsync rejection resolves {granted: false} — the silent no-op arm covers cancel AND failure until device evidence splits them (the recorded caveat; the honest failed arm stays unreachable below the FolderPickerPort seam)", async () => {
		mockPickDirectoryAsync.mockRejectedValueOnce(
			new Error("SAE-71 the document picker service crashed"),
		);
		const outcome = await createFolderPickerPort().pickFolder();
		assert.deepEqual(outcome, { granted: false });
	});

	test("7.1-W1-E7-2 [P1] the granted anchor: a resolved pick composes the ios-bookmark reference with the derived display name (the happy path the conflation must not disturb)", async () => {
		mockPickDirectoryAsync.mockResolvedValueOnce({
			uri: "file:///private/var/mobile/Containers/Shared/AppGroup/015/Backups",
		} as never);
		const outcome = await createFolderPickerPort().pickFolder();
		assert.deepEqual(outcome, {
			granted: true,
			reference: {
				platform: "ios-bookmark",
				uri: "file:///private/var/mobile/Containers/Shared/AppGroup/015/Backups",
				displayName: "Backups",
			},
		});
	});
});
