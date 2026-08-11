// Public entry point of @forgetfuldrinker/ui-native.
// The 10 project-owned DS components land from Epic 2 onward (AD-8); this placeholder
// already consumes design-tokens through its public entry point (never deep imports —
// enforced by scripts/gates/check-import-boundaries.sh).
import { tokensVersion } from "@forgetfuldrinker/design-tokens";

export function uiKitVersion(): string {
	return `ui-native@0.0.0-placeholder (tokens ${tokensVersion})`;
}
