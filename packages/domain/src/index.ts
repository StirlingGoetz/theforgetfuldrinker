// Public entry point of @forgetfuldrinker/domain.
// Pure domain logic (entry naming, derivePalate, share composition, backup (de)serialize)
// lands in Epics 3+; the placeholder const proves the package boundary, purity, and pipeline.
// Story 2.2 (AD-11/NFR-9): the locked error vocabulary + OS-cancellation classifier seam
// ship here (errors.ts) — internal codes are never rendered (Quiet Error UI only), and
// ERR_SHARE_SEND_FAILED does not exist (AD-9). The set is eight: the original seven plus
// Story 2.5's D-25-3 shape-A extension ERR_TAXONOMY_LOAD_FAILED (founder-level decision
// flagged for Stirling at step 10 close; a fallback-B ruling reverts it — errors.ts header).
// AD-2/AD-6/AD-9: this package imports nothing outside itself (enforced by scripts/gates/check-purity.sh).
export const PACKAGE_NAME = "domain";
export type { EntryNameFallbackTemplate, EntryNameInput } from "./entry-name.ts";
export { deriveEntryName } from "./entry-name.ts";
export type { ErrorCode, QuietErrorDecision } from "./errors.ts";
export {
	classifyOsOutcome,
	ERR_BACKUP_FAILED,
	ERR_ENTRY_NOT_FOUND,
	ERR_ENTRY_WRITE_FAILED,
	ERR_PALATE_DERIVE_FAILED,
	ERR_RESTORE_INVALID,
	ERR_SHARE_COMPOSE_FAILED,
	ERR_STORE_READ_FAILED,
	ERR_TAXONOMY_LOAD_FAILED,
} from "./errors.ts";
// Story 5.1 (FR-29): the pure palate derivation engine — additive public-entry export only
// (5.2–5.4 consume the locked structured-claims shape; purity rules live in palate.ts).
export type {
	PalateDerivation,
	PalateDerivationInput,
	PalateEntryInput,
	PalateFamilyClaim,
	PalateFamilyResolver,
	PalateIntensityAxis,
	PalateIntensityClaim,
	PalateIntensityInput,
} from "./palate.ts";
export { derivePalate, PALATE_INTENSITY_AXES } from "./palate.ts";
// Story 6.2 (FR-37; AD-9): the pure locked-template share payload composer —
// additive public-entry export only; purity rules live in share-payload.ts.
export type { SharePayloadOptions, SharePayloadTarget } from "./share-payload.ts";
export { composeSharePayload } from "./share-payload.ts";
export type { Verdict } from "./verdict.ts";
export { VERDICTS } from "./verdict.ts";
