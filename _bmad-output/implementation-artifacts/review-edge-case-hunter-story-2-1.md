# Edge Case Hunter — edge-case review of Story 2.1 implementation (loop §3 step 7)

**Date:** 2026-08-15 · **Layer:** Edge Case Hunter (method-driven branch/boundary walk) · **Target:** `agent/E2-S1`

**Method:** every branching path and boundary condition walked with scratch inputs under `/tmp` against the live gate/components; baselines verified green first; worktree untouched.

## Findings + zero-tolerance disposition

| # | Finding | Disposition |
|---|---|---|
| EC-1 | Quoted/computed style keys (`"padding": 12`, `["marginTop"]: 7`) fully evade Rule 2 | **Fixed** — quoted-key channel (comments-masked, strings-restored incl. computed-key bracket) + fixtures; chan-reconstruction closing-quote bug found+fixed during remediation |
| EC-2 | JSX attribute numerics (`height={56}`) invisible to the regex | **Fixed** — JSX_ATTR rule on length/color attrs + fixture |
| EC-3 | Non-decimal forms (`0x10`, `1e3`, `.5`, `-.5`) pass | **Fixed** — NUM_SRC extended (all forms incl. octal-ish `01`) + fixture (3 offenders) |
| EC-4 | Numeric ARGB/int colors bypass (`backgroundColor: 0xFFE8A33D`, `4281931576`) | **Fixed** — numeric-anything bound to color props is violation (no zero exception) + fixture |
| EC-5 | Shared tokenizer: regex-literal / JSX-apostrophe phantom strings mask file remainder (`/"/;` then `gap: 37` passes) | **Documented** — pre-existing scan.mjs class shared with network-ban/purity tokenizers; recorded in gate header as constitution-owned limitation (values-of-this-class are already listed for those gates); copy externalization (Story 2.2) further shrinks the surface |
| EC-6 | Arbitrary `rgb()`/unitless (`p-[13]`)/viewport units (`w-[10vh]`) pass; className string-concat evasion | **Fixed** — bracket raw set extended (vh/vw flagged; `%` stays legal-relative; unitless numerics flagged; named colors in brackets flagged); concat class documented in gate header (constitution + PR review) |
| EC-7 | 9+ digit hex escapes `{3,8}` | **Fixed** — hex rule is now `{3,}` open (invalid/overlong runs are violations too) + fixture `#123456789` |
| EC-8 | Case-variant props (`PADDING: 12`) missed | **Fixed** — case-insensitive prop matching + fixture |
| EC-9 | ActionBar never reaches contracted 56dp | **Fixed** (=BH-1) |
| EC-10 | SectionLabel `space-md` below missing | **Fixed** (=BH-2) |
| EC-11 | `label: ""` ships an empty accessible name silently (all components) | **Fixed** — `requireNonEmpty` invariant in all five components (+ action keys, titles, map labels) with node suite + render throw tests |
| EC-12 | Purity vacuity measured whole-package (empty `src/` + aux file passes) | **Fixed** — vacuity now src-scoped with explicit message; fixture `purity-bad-empty-src` + harness arm |
| EC-13 | Comment-only files count toward non-vacuity | **Documented decision** — counters always printed (`files scanned, string literals checked`); vacuity signal = counters visible, per gate header |
| (note) | `HEX_RE` dead constant | **Fixed** — removed during rewrite |

**Probed but correctly handled (layer-verified, compact):** CRLF/BOM files flagged; nested-array transforms flagged; multiline/colon-spacing forms flagged; escaped quotes honored; zero forms legal; purity missing-package/all-three-packages named; `.cts/.mts` RN imports named; whole-package scan confirmed (`packages/design-tokens/tools/`); throw-before-hook aborts clean (no rules-of-hooks break); `icon: undefined` → no icon node; zero insets flush legal; huge insets pass-through (trusted input); ＋ glyph no RTL mirror contract (noted); no `numberOfLines` anywhere (wraps per PRD); jest `roots` outside app dir resolved; safe-area mock byte-correct for 5.8.1; `withUniwindConfig` cwd-relative options; fresh-checkout typecheck without gitignored `uniwind-types.d.ts` PASSES; biome suppression next-node-scoped and format-only.

## Layer bottom line

All 13 unhandled edge cases are either fixed with fixture proof (12) or written into the gate header as constitution-owned documented limitations (EC-5 phantoms, EC-6 concat, EC-13 counters-decision).
