// Story 1.4 — the governed palette module (and every staged repo source under
// apps/, packages/, and scripts/) is linted on commit: `biome check` runs over
// the staged file list and fails closed on any lint/format/organize-imports
// finding. Fixture trees stay out (biome.json excludes them). The security
// gate in .githooks/secret-pii-gate.sh always runs first and is never skipped.
export default {
	"{apps,packages,scripts}/**/*.{ts,tsx,js,mjs,cjs,jsx}": "biome check",
};
