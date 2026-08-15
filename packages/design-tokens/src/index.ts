// Public entry point of @forgetfuldrinker/design-tokens (Story 2.1, UX-DR1).
// Framework-neutral: plain values, plain-Node testable, zero runtime
// dependencies (purity-gate scanned alongside domain/validation).
// Consumers import via this entry only — deep imports are boundary violations.
export { colors } from "./colors.ts";
export { platformConstants } from "./platform-constants.ts";
export { spacing } from "./spacing.ts";
export { typeScale } from "./type.ts";
