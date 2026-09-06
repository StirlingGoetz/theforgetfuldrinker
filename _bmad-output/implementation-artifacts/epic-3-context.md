# Epic 3 Context: Capture — Log a Pour Between Sips

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Deliver a new-entry flow that records a pour one-handed in a dark setting in under 60 seconds. It must open immediately, work offline, preserve unfinished input, accept sparse but honest data, and turn the verdict tap into a reliable local save.

## Stories

- Story 3.1: Log Flow Shell, Type Cascade & Entries Table
- Story 3.2: Distillery Picker from Bundled Data
- Story 3.3: Expression Capture with Own-Catalog Autocomplete
- Story 3.4: Adaptive Origin Selection
- Story 3.5: Closed-Lexicon Flavor Tagging
- Story 3.6: Unset-by-Default Intensity Sliders
- Story 3.7: Derived Entry Naming
- Story 3.8: Draft Continuity & Discard
- Story 3.9: Verdict-as-Save & Write-Failure Handling

## Requirements & Constraints

- First-ever launch opens capture. The center Log action resumes a persisted draft. There is no account, onboarding, network wait, spinner, or runtime reference-data fetch.
- Spirit type immediately filters distilleries, loads origin options, and enables origin. Origin is visibly disabled before selection. Changing or deselecting type visibly clears invalid dependents so stale type/origin pairs cannot survive.
- Distillery is optional and uses bundled, type-filtered data with previously used values pinned first, live filtering, one-tap selection, and inline Other text capped at 80 characters. Expression is optional, capped at 80 characters, retained across keyboard dismissal, and suggested only from the local catalog.
- Origins use the bundled type-keyed taxonomy, including the specified country defaults for Irish, Japanese, and Canadian types. Flavor tags come only from the bundled closed lexicon: show the starter ten, reveal seven families inline, allow unlimited selection, and provide no free-text path.
- Sweet–Dry, Light–Full, and Smooth–Punchy are independent optional axes. Each starts visibly unanswered and becomes answered through interaction. Persist unanswered as `NULL`; never substitute the midpoint. Position values are normalized on `[0, 1]`, and zero, midpoint, and unanswered remain distinct.
- Verdict vocabulary and order are fixed as Disliked, Fine, Liked, Loved with established icons. A tap performs haptic feedback, local write, saved feedback, then catalog navigation. There is no separate save, confirmation, summary, or promotion. Reduced motion uses an immediate state change.
- Every interaction persists the complete draft, debounced to at most 500 ms. Relaunch restores it silently and byte-for-byte. Empty exit is immediate; dirty exit uses the frozen Keep/Discard confirmation. Navigation never clears a draft. Failed writes retain input for retry; explicit discard remains available.
- Identity enrichment may be omitted. Display names derive from available distillery and expression values, then fall back to `Untitled {Type}`; they must never be blank or use “Unknown.” Capture excludes notes, price, photo, ABV, education, share prompts, palate teasers, and a “log another” action.
- Externalize all user-facing strings. Meet the under-60-second budget, AA contrast, platform touch-target floors, 130% font scaling, one scroll container, screen-reader reset announcements, and non-color state cues.

## Technical Decisions

- The app is a local-only layered monolith. Screens use repositories rather than querying Drizzle. Pure naming logic belongs in the domain package; capture orchestration and persistence remain in mobile.
- Store entries in SQLCipher-encrypted Expo SQLite through OTA-safe Drizzle migrations. Entries contain a local UUID; required type and verdict; optional identity/origin/enrichment fields; flavor-tag IDs; three nullable real intensities; immutable `logged_at`; and ordering-only `activity_at`. Derive display names when read.
- The draft is the existing singleton JSON row. Successful insert and draft clear form one transaction; failure leaves in-memory and persisted drafts intact. Use one long-lived database connection and local queries.
- `distilleries.json`, `origin-options.json`, and `flavor-lexicon.json` are versioned bundled assets. Persist stable taxonomy identifiers. Retired flavor values remain stored but never become selectable.
- Shared components ship complete mode families at first use: chip group supports single, adaptive-single, multi, read, and edit; slider supports capture, read, and edit; verdict supports capture, filter, display, and edit. Keep the distillery picker page-local until a second use.
- Use design tokens and controlled, explicit capture values. UI simulations do not replace persistence evidence for nullable intensities or transactions.

## UX & Interaction Patterns

Capture follows type → identity/origin → flavor/intensity → verdict while allowing optional enrichment to be skipped. Changes are synchronous and inline. The dark baseline reserves amber for committed selections, answered sliders, and save feedback. Chips use fill plus checkmark; sliders use solid/hollow treatment. Screen readers receive contextual labels, plain-language slider positions, word-form verdict actions, and type-change reset announcements.

## Cross-Story Dependencies

Epic 2 supplies the shell, launch routing, encrypted store, draft/meta tables, migrations, Quiet Errors, strings, tokens, and bundled data. Story 3.1 establishes the shell, cascade, shared chip behavior, and entries schema. All capture state must compose into one draft before continuity and save; naming must precede save. Epic 4 consumes entries, timestamps, shared read/edit modes, and names. Epic 5 depends on closed flavor IDs and nullable intensities. Configured backup behavior treats a successful entry write as the save event.
