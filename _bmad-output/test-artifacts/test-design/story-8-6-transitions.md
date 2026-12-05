# Story 8.6 native continuity transitions

T1–T9 **NOT RUN**; AC3/P1/E8-R06,R09, also AC1/2 as noted. This is a
verification table, not new durability code/ATDD. Freeze with the accepted shipped
8.5 table (`../story-8-5-state-transitions.md`), root Draft/Detail/Backup/R1–R4
contracts and relevant existing 3.8/3.9/4.8/7.5 tables. They own FIFO, draft
scheduling, discard precedence, bounded drain and known/unknown commit semantics;
this table supplies native UI events and exact oracles only. Independent review
must bind these inputs before execution; no concurrency/crash/power-loss claims.

Use a sacrificial capture draft D: type Other, distillery `Example Draft`,
expression `Example Unfinished`, Honey selected, intensity initially null.
Record complete entered values before each transition; after the independent
slider subcase, Sweet/Dry accessible increment from null must yield0.6, other
axes unchanged. Notes/edit use B from O fixtures; unsaved edit probe appends
`Example held` to B.notes and does not save unless specified. Compare every field
against the original complete form manifest, never just a selected-count badge.

| ID / current | Event / precondition | Expected next state and persisted effects | Ordering, cancellation, retry and evidence | Result |
|---|---|---|---|---|
| T1 / dirty capture or edit, IME visible | Show/hide keyboard by system Back; focus last editable field; scroll to pinned action | Values/dirty state unchanged; caret and capture verdict/edit Save reachable above IME and navigation inset | First Back dismisses IME, never discards. Capture modal has priority over dirty-exit gate. A4/A5 bounds+screen and before/after form manifest; no write attributed to keyboard | NOT RUN |
| T2 / same dirty form | Home → resume; then Recents → return, at settled foreground input boundary | Exact form values and dirty state retained; no unintended save, reset or announcement; Save/verdict remains reachable | Preserve draft boundary flush; edit stays page-local, no invented edit-draft persistence. Observe offline bracket O1 again. Compare manifest and app destination, not activity name alone | NOT RUN |
| T3 / capture draft D only | Background and allow existing boundary flush to settle; ordinary scratch app force-stop/relaunch once | Draft restores values verbatim/silently, no fabricated selections or reset speech. Explicit Discard then reopen shows empty form, never resurrected D | Record times/settlement basis; an unproven flush leaves persistence UNKNOWN. No force-stop during snapshot/save. Original pending-write diagnostic stays distinct. Capture draft not in exported backup; no DB/key extraction | NOT RUN |
| T4 / dirty capture | Exit chrome and OS back separately; exercise Keep then explicit Discard; repeat with picker open | Picker Back closes picker+IME first. Dirty exit asks Discard this entry?; Keep retains D; Discard clears draft and exits Catalog, including navigation-root launch | Re-enter fresh D for second exit method. No save races induced. After explicit discard start a new session and prove new draft persistence rearms. Speak labels/focus A2/A3; exact form oracle | NOT RUN |
| T5 / B clean or dirty edit | Clean exit/no-op Save; dirty Exit/OS back → Keep editing, then Discard changes | Clean/no-op: exact baseline records/activity timestamp. Keep preserves held input. Discard changes drops only unsaved changes and returns fresh B detail, no backup/save side effect | Compare full export S1 before/after; use native gesture navigation AND three-button Back if supported, preserving scratch settings. If navigation mode cannot safely change, name that subcase UNAVAILABLE | NOT RUN |
| T6 / dirty B edit and capture D | Applicable orientation/layout change while IME open, then background/resume; finally explicit real Save on B | Exact values retained; focused field and pinned Save usable; B changes only designated fields to S2, original logged_at unchanged; fresh detail confirms | Candidate orientation lock is recorded, not overridden. If locked, verify native layout/inset/keyboard changes and mark rotation-reflow not applicable with app-config proof; never invent rotation pass. A4/A5 in changed geometry; one explicit save per intended mutation | NOT RUN |
| T7 / Catalog query/filter and nonzero scroll | Drill into detail → edit/no-op/real Save → Back; then Palate claim navigation | Ordinary round trip retains query/filter, restores offset after reread with native clamp. Real edit detail rereads current truth. Claim is newest explicit action: Sweet query, All, scroll top, correct supporting IDs | Query/filter/offset snapshots before/after; no process persistence promise. Fresh launch starts empty query/All/top. Include notes long-press/copy then return; clipboard contains synthetic content only and is cleared before exit | NOT RUN |
| T8 / local settings A/B and restore gate | Choose/change-folder cancel and success; malformed/unsupported restore; picker/gate cancel; confirm valid E1 | Cancel preserves complete records/meta and applicable folder display, no app announcement. Success status matches established folder/time. Restore cancel zero replacement; invalid recovery correct; confirmed restore produces S4 and clears capture draft | Use only distinct scratch folders. Old folder preserved on change. Wait actual provider settlement; no guessed sleep-as-success. R3 unknown/unverified stays distinct. O6 whole JSON + A speech/geometry; no fault injection or extra permissions | NOT RUN |
| T9 / fixture A detail and recovery | Cancel then confirm Delete; use missing ID-only detail link for deleted A; Back with history and navigation-root link | Cancel retains S2. Confirm deletes A only→S3. Missing-entry Quiet Error Back recovers to Catalog even at nav root; no stale body/actions. No trash/undo promise | Proof of exact A ID required before delete/deep link. Do not delete a retained export; no force-stop mid-write. Full survivor/meta snapshot and native recovered route/speech/bounds | NOT RUN |

All app/native mutations require HOST proof of exact assigned scratch identity
immediately before each call/gesture, including Settings changes and cleanup.
OS navigation, process restart and permission-independent local picker behavior
are native observations; none establishes ARM performance or universal provider
durability. Unsafe/unavailable transitions do not become passes through lower
layers. Product findings block acceptance, not independent safe paths: apply
**HOST refinement within existing user scope**, bounded recovery/reproduction
and distinct original/later receipts in the HOST request. No fixes or authority
expansion follows from this table.
