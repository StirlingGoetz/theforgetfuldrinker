// Story 7.1 RED SCAFFOLD — the platform binding seam, intentionally NOT implemented.
// Every invocation throws the fail-closed scaffold marker so the settings render
// harness's FolderPickerPort seam (7.1-COMP-001 C01-2/C01-6) has a mockable planned
// module at scaffold time — never an import/compile RED (the 3.8 `draft-payload.ts`
// scaffold precedent). Story 7.1 DEV Task 5 REPLACES this stub with the ONE
// production file that imports `expo-file-system@57.0.2` (Android SAF persisted
// permission + `content://` file operations; iOS file provider) — the stub itself
// imports NOTHING Expo (purity holds from scaffold time, 7.1-STAT-001 ST1-1/ST1-2).

import { type FolderPickerPort, notImplemented } from "./ports.ts";

/**
 * The planned single production binding factory: the OS folder picker requesting a
 * PERSISTED read/write permission (Android SAF `requestDirectoryPermissionsAsync` /
 * iOS file provider) resolved into the `FolderPickerPort` the engine consumes.
 */
export function createFolderPickerPort(): FolderPickerPort {
	notImplemented("createFolderPickerPort");
}
