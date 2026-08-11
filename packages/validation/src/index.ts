// Public entry point of @forgetfuldrinker/validation.
// Zod boundary schemas (entry, backup snapshot, taxonomy) land in Epic 2; this placeholder
// proves the package boundary. Purity note: the AC5 gate bans ANY import outside this
// package today; adding zod here later requires the formally-narrowed purity rule recorded
// in docs/monorepo.md (story 1.2 deviation note) — a decision, not a drift.
export const PACKAGE_NAME = "validation";
