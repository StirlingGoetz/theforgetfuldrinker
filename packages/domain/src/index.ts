// Public entry point of @forgetfuldrinker/domain.
// Pure domain logic (entry naming, derivePalate, share composition, backup (de)serialize)
// lands in Epics 3+; the placeholder const proves the package boundary, purity, and pipeline.
// Story 2.2 (AD-11/NFR-9): the locked seven-code error vocabulary + OS-cancellation
// classifier seam ship here (errors.ts) — internal codes are never rendered (Quiet Error
// UI only), and ERR_SHARE_SEND_FAILED does not exist (AD-9).
// AD-2/AD-6/AD-9: this package imports nothing outside itself (enforced by scripts/gates/check-purity.sh).
export const PACKAGE_NAME = "domain";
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
} from "./errors.ts";
