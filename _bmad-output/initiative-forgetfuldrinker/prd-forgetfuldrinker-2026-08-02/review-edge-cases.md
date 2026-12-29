# Edge-Case Review — The Forgetful Drinker PRD

Method: bmad-review-edge-case-hunter (exhaustive path enumeration; only unhandled paths reported; handled boundaries discarded silently).

Targets reviewed:
- `prd.md` (774 lines, FR-1…FR-49, NFR-1…NFR-14)
- `addendum.md` (93 lines, §A–§G)

Boundaries walked and **handled** (discarded, no finding): empty/zero/one-entry catalogs (FR-17, FR-31, FR-4); 120-char search cap and malformed queries (FR-14); 500+ entry scroll budget (FR-13, NFR-11); unset sliders in derivation (FR-7, FR-29, FR-32); unnamed entry on buy target (FR-36) and friend target (FR-37); backup folder deleted/permission-revoked/roaming between saves (FR-43 generic write-failure + staleness signal); restore of newer-version backup (FR-48 "version compatible" → `ERR_RESTORE_INVALID`); OS share sheet with no target apps (FR-39 — OS owns send, unknowable to app, explicit non-error); 80-char distillery/expression caps (FR-3, FR-4).

Findings (unhandled paths only), per skill output format:

```json
[
  {
    "location": "prd.md:366 + prd.md:327",
    "trigger_condition": "Edit-mode name field is uncapped plain text; detail view never truncates",
    "guard_snippet": "Cap edit name at 161 chars (80+space+80 derivation max) or specify wrap/scale behavior beyond it",
    "potential_consequence": "Pathological name overflows detail layout; copy-parity and no-truncate rules collide"
  },
  {
    "location": "prd.md:366",
    "trigger_condition": "Notes and price fields have no maximum length anywhere in the document",
    "guard_snippet": "Specify max lengths and enforcement for notes and price (e.g. notes ≤ 2000 chars)",
    "potential_consequence": "Unbounded free text bloats snapshots, search index, and 60fps/100ms budgets"
  },
  {
    "location": "prd.md:486 + prd.md:496",
    "trigger_condition": "Find-similar target with type, origin, and all tags/sliders absent (verdict-only entry)",
    "guard_snippet": "Disable find-similar with inline reason when no type/origin/tags exist, mirroring buy-target rule",
    "potential_consequence": "Degenerate prompt ('Find me other s similar to one I loved: ()') sent to AI"
  },
  {
    "location": "prd.md:495",
    "trigger_condition": "Friend artifact when Spirit Type never selected: {category} composes as empty string",
    "guard_snippet": "Define {category} fallback (e.g. 'pour') when both type and origin are absent",
    "potential_consequence": "First line renders 'I loved this :' — broken contractual copy in growth artifact"
  },
  {
    "location": "prd.md:585-591 vs prd.md:219-222",
    "trigger_condition": "Valid restore executes while a persisted in-flight Draft exists",
    "guard_snippet": "Specify restore's effect on the Draft (preserve outside record scope, or discard with quiet notice)",
    "potential_consequence": "Silent draft destruction contradicts byte-for-byte resume guarantee (FR-9)"
  },
  {
    "location": "prd.md:585-589",
    "trigger_condition": "Restore over a non-empty catalog: replace-vs-merge semantics and overwrite confirmation unspecified",
    "guard_snippet": "State restore fully replaces record; require confirm panel showing current vs incoming entry counts",
    "potential_consequence": "Restoring small or empty (count ≥ 0 is valid) backup silently wipes existing catalog"
  },
  {
    "location": "prd.md:545-546",
    "trigger_condition": "Rapid successive saves (create then edit) fire concurrent full-snapshot backup writes",
    "guard_snippet": "Serialize backup writes; newer save supersedes or cancels any older in-flight snapshot write",
    "potential_consequence": "Stale snapshot lands last; fresh 'Last backup' timestamp masks older content"
  },
  {
    "location": "prd.md:672 vs prd.md:327 + prd.md:585",
    "trigger_condition": "Restored entries carry retired taxonomy values (tags/origins absent from current lexicon)",
    "guard_snippet": "Specify rendering of out-of-lexicon values (verbatim, non-interactive) and the version-compat window",
    "potential_consequence": "Unknown chip values crash renderers or silently vanish from detail view"
  },
  {
    "location": "prd.md:311 + prd.md:307 vs prd.md:221",
    "trigger_condition": "Relaunch with existing entries AND persisted draft; ＋Log specified to open 'a fresh Draft'",
    "guard_snippet": "Define precedence: relaunch resumes draft; ＋ resumes existing draft or explicitly discards with confirm",
    "potential_consequence": "'Fresh Draft' silently discards persisted draft; FR-18 routing contradicts FR-9"
  },
  {
    "location": "prd.md:463-466",
    "trigger_condition": "Milestone CTA fires at 10 entries when backup folder was already configured earlier",
    "guard_snippet": "Suppress milestone CTA if a Backup Folder is already configured when Full View is reached",
    "potential_consequence": "'Protect it' prompt shown to already-protected user; false urgency erodes trust copy"
  },
  {
    "location": "prd.md:261 + prd.md:121",
    "trigger_condition": "Activity-timestamp ties: bulk restore assigns identical timestamps; same-tick create+edit",
    "guard_snippet": "Add deterministic tie-break (logged timestamp, then id); define activity timestamp policy on restore",
    "potential_consequence": "Unstable catalog ordering; tied entries reshuffle nondeterministically between opens"
  },
  {
    "location": "prd.md:383-386",
    "trigger_condition": "Save-with-no-changes: 'harmless no-op' vs unconditional 'Save updates the Activity Timestamp'",
    "guard_snippet": "State whether a changeless save updates activity timestamp (recommend: it does not)",
    "potential_consequence": "No-op saves bump entries to top, disturbing catalog position without any change"
  }
]
```

Deletion check (Step 4): not applicable — full-document review, no diff.
