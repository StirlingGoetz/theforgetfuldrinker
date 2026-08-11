// Public entry point of @forgetfuldrinker/domain.
// Pure domain logic (entry naming, derivePalate, share composition, backup (de)serialize)
// lands in Epics 3+; this placeholder proves the package boundary, purity, and pipeline.
// AD-2/AD-6/AD-9: this package imports nothing outside itself (enforced by scripts/gates/check-purity.sh).
export const PACKAGE_NAME = "domain";
