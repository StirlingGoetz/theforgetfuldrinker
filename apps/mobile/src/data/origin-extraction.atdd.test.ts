import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";

// Story 3.4 ATDD — frozen-copy externalization, static bans, and the
// no-new-shared-export / no-app-leak negative pins (3.4-INT-002/003;
// test-design-story-3-4 Contract Pin-Down C and R-3.4-04). The frozen FR-24
// re-key copy enters apps/mobile/src/strings/en.ts as a NEW key
// (logOriginRekeyAnnouncement, value verbatim — founder-level change control);
// logTypeDependentResetAnnouncement stays byte-identical and no existing key
// is removed. Production behavior lands ONLY in apps/mobile/app/log/new.tsx,
// apps/mobile/src/data/origin-options.ts, and apps/mobile/src/strings/en.ts
// (story Decision 4): no new packages/ui-native export, no packages/validation
// import from the screen, and no origin-shaped production module under the
// expo-router-scanned app/ surface (CR-3.2-01). RED at the Story 3.4 baseline:
// the frozen copy key is absent — every red names that missing contract; the
// static bans and negative pins are green guards.

const REPO = join(import.meta.dirname, "../../../..");
const read = (path: string): string => readFileSync(join(REPO, path), "utf8");
const STRINGS = "apps/mobile/src/strings/en.ts";
const SCREEN = "apps/mobile/app/log/new.tsx";
const ADAPTER = "apps/mobile/src/data/origin-options.ts";
const APP_LOG_DIR = "apps/mobile/app/log";
const UI_NATIVE_SRC = "packages/ui-native/src";
const SCANNED_MODULES = [SCREEN, ADAPTER] as const;
const FROZEN_REKEY_COPY = "Origin options changed. Previous origin cleared.";
const FROZEN_RESET_COPY =
	"Spirit Type changed. Origin, distillery, and bottling choices were reset.";
const BASELINE_KEYS = [
	"appTitle",
	"tabCatalogLabel",
	"tabPalateLabel",
	"logActionLabel",
	"settingsActionLabel",
	"appHeading",
	"backActionLabel",
	"catalogPlaceholderBody",
	"palatePlaceholderBody",
	"logPlaceholderBody",
	"entryDetailPlaceholderBody",
	"settingsPlaceholderBody",
	"logTypeLabel",
	"logOriginLabel",
	"logTypeScotch",
	"logTypeBourbon",
	"logTypeRye",
	"logTypeRum",
	"logTypeIrish",
	"logTypeOtherExpanded",
	"logTypeAmericanSingleMalt",
	"logTypeJapanese",
	"logTypeCanadian",
	"logTypeWorldWhisky",
	"logTypeDependentResetAnnouncement",
	"logDistilleryLabel",
	"logDistilleryPlaceholder",
	"logDistilleryOtherOption",
	"logDistilleryFieldLabel",
	"logDistilleryFilterLabel",
	"logDistilleryOtherInputLabel",
	"logDistillerySheetOpenedAnnouncement",
	"logExpressionPlaceholder",
	"logExpressionInputLabel",
	"logExpressionSuggestionsAnnouncement",
	"errorEntryWriteLog",
	"errorEntryWriteEdit",
	"errorEntryWriteEditAction",
	"errorEntryNotFound",
	"errorEntryNotFoundAction",
	"errorPalateDerive",
	"errorPalateDeriveAction",
	"errorShareCompose",
	"errorShareComposeAction",
	"errorRestoreInvalidSentence",
	"errorStoreRead",
	"errorStoreReadAction",
	"errorTaxonomyLoad",
	"errorTaxonomyLoadAction",
] as const;
const BANNED_PATTERNS = [
	{ pattern: /\bfetch\s*\(/, label: "fetch" },
	{ pattern: /XMLHttpRequest/, label: "XMLHttpRequest" },
	{ pattern: /WebSocket/, label: "WebSocket" },
	{ pattern: /drizzle-orm/, label: "direct Drizzle access" },
	{ pattern: /node:fs|from\s+"fs"/, label: "runtime file I/O" },
	{ pattern: /ActivityIndicator|loading-spinner/, label: "spinner primitives" },
	// Keying, preselection, and the announcement resolve synchronously per
	// interaction (R-3.4-09) — no scheduling primitive may defer them.
	{ pattern: /\bsetTimeout\s*\(/, label: "setTimeout scheduling" },
	{ pattern: /\bsetInterval\s*\(/, label: "setInterval scheduling" },
	{ pattern: /\bqueueMicrotask\s*\(/, label: "microtask scheduling" },
	{ pattern: /\brequestAnimationFrame\s*\(/, label: "frame scheduling" },
] as const;

describe("Story 3.4 Origin extraction and static bans", () => {
	test("3.4-INT-002 [P1] the frozen re-key copy is a NEW verbatim en.ts key; existing keys stay byte-identical and none are removed", () => {
		const en = read(STRINGS);
		assert.match(
			en,
			new RegExp(`logOriginRekeyAnnouncement:\\s*"${FROZEN_REKEY_COPY.replace(/[.]/g, "\\.")}"`),
			`Story 3.4 RED: ${STRINGS} lacks the frozen key logOriginRekeyAnnouncement ("${FROZEN_REKEY_COPY}" — verbatim, founder-level change control)`,
		);
		assert.match(
			en,
			new RegExp(
				`logTypeDependentResetAnnouncement:\\s*"${FROZEN_RESET_COPY.replace(/[.]/g, "\\.")}"`,
			),
			"logTypeDependentResetAnnouncement stays byte-identical (R-3.4-07)",
		);
		for (const key of BASELINE_KEYS) {
			assert.match(en, new RegExp(`\\b${key}:`), `baseline copy key ${key} must not be removed`);
		}
		assert.doesNotMatch(
			en,
			/PRESELECT_MAP/,
			"the strings module never carries the preselection map — the adapter is the consumer seam",
		);
	});

	test("3.4-INT-003 [P1] origin modules carry the network/Drizzle/IO/spinner/scheduling bans; the screen never imports packages/validation; no app/ leak; no new shared export", () => {
		for (const path of SCANNED_MODULES) {
			const source = read(path);
			for (const { pattern, label } of BANNED_PATTERNS) {
				assert.doesNotMatch(source, pattern, `${path} must not contain ${label}`);
			}
		}
		assert.doesNotMatch(
			read(SCREEN),
			/@forgetfuldrinker\/validation/,
			`${SCREEN} never imports packages/validation — PRESELECT_MAP is consumed through the app-internal adapter (Pin-Down A.2)`,
		);
		assert.doesNotMatch(
			read(SCREEN),
			/PRESELECT_MAP/,
			"the screen never carries a re-derived private preselect map (anti-reinvention, R-3.4-02)",
		);
		// CR-3.2-01 negative arm: no origin-shaped production file under the
		// expo-router-scanned app/log surface (route + colocated render tests only).
		const appLeak = readdirSync(join(REPO, APP_LOG_DIR), { withFileTypes: true })
			.filter(
				(entry) => entry.isFile() && /origin/i.test(entry.name) && !/\.test\./.test(entry.name),
			)
			.map((entry) => entry.name);
		assert.deepEqual(
			appLeak,
			[],
			`CR-3.2-01: origin production modules must not sit under the scanned app/ route surface: ${appLeak.join(", ") || "none"}`,
		);
		// Story Decision 4: nothing origin/preselection/re-key shaped is promoted
		// to packages/ui-native.
		const index = read(join(UI_NATIVE_SRC, "index.ts"));
		assert.doesNotMatch(
			index,
			/Preselect|Rekey|Origin/,
			"Story 3.4 ships no new packages/ui-native export — behavior stays app-side",
		);
		const components = readdirSync(join(REPO, UI_NATIVE_SRC, "components"));
		assert.deepEqual(
			components.filter((name) => /origin|preselect/i.test(name)),
			[],
			"no origin/preselection component may be promoted to packages/ui-native",
		);
	});
});
