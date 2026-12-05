# Story 8.6 fixtures and offline observations

All O1–O6 **NOT RUN**. Parent plan owns AC1/P0/E8-R07,R09, review and bounds.
Use only the signed code11 candidate and local scratch storage. Baseline bytes
are [story-8-6-fixture.json](story-8-6-fixture.json); freeze its SHA256 before
HOST dispatch. A/B mean suffix001/002. No direct DB/key access, test hooks or
source substitution. Retired/custom facts arrive through valid local restore,
never through invented picker choices.

## Exact record oracle

S0 = fixture entries B,A and its exact meta. Preserve every one of 15 fields:
id,type,distillery,expression,name_override,origin,flavor_tags,slider_sweet_dry,
slider_light_full,slider_smooth_punchy,verdict,notes,price_paid,logged_at,activity_at.
Array order, strings/newlines, null versus zero/midpoint and unknown IDs matter.
Root order is format,version,exportedAt,entryCount,entries,meta. Validate complete
JSON, supported discriminator/version, actual count, unique IDs and authoritative
entry order activity DESC/logged DESC/id ASC; reject extra/missing keys.

UI capture C: type Other, custom distillery `Example Third`, expression
`Example Evening`, Honey selected, all intensity axes untouched, verdict Fine.
Expected C: those facts, name_override/origin/notes/price_paid=null,
flavor_tags=["flavor-honey"], three intensity nulls. App-generated id is nonempty,
unique and distinct from A/B. logged_at/activity_at equal the capture-save instant
within the independently recorded UTC action bracket. Freeze only these dynamic
values from the first complete export after save, before later steps; no accepting
arbitrary observed values as an oracle. If the UI produces different deterministic
facts, retain mismatch as FAIL; do not edit expected values.

S1 = C,B,A, meta unchanged. Preserve an independent byte copy E1 of S1 export.
S2 = B,C,A after editing only B.verdict→Fine and B.notes→`Example corrected
100%_proof`; B.activity_at advances within save bracket, logged_at and every
other field unchanged. Keep/Discard/no-op must not advance that timestamp.
S3 = B,C after confirming deletion of A; all survivor fields/meta unchanged.
S4 = restored E1 → exact S1 rows including original timestamps/meta, not S2/S3.

For each fresh export compare COMPLETE contents against expected stage and prior
raw file; retain both byte SHA256 and canonical content SHA256 with the comparison
output. Only fresh exportedAt may differ: validate UTC and action bracket, record
it separately, then compare the remaining whole object. Sorting object keys for a
canonical digest is permitted; never sort flavor/entry arrays, strip nulls or omit
fields. Compare E1 bytes before/after later writes to prove old export unchanged.
Count-only, screenshots alone and self-reported `equal:true` without named inputs,
hashes, comparison command and expected/actual diff cannot pass.

## O observations

| ID | Procedure and non-vacuous oracle | Result |
|---|---|---|
| O1 | Before/after every O2–O6 phase, retain timestamped connectivity state: no default validated network; airplane enabled; Wi-Fi, mobile data AND cellular radio off; IPv4/IPv6 route observations; no usable egress. Use read-only dumpsys connectivity, airplane/radio/telephony/Wi-Fi states and ip route/get observations. Emulator host/NAT routes, transport state, VPN/Ethernet and validation flags must be accounted for. Airplane icon or failed ping alone is insufficient. | NOT RUN |
| O2 | Launch offline; local picker imports S0 through explicit consent. Compare full S0 export; cancel a subsequent valid restore gate and picker separately, compare unchanged S0. Capture C through UI, including sheet close/keyboard clearance; compare full S1 and retain E1. | NOT RUN |
| O3 | Recall A/B/C by real Catalog doorway. Search `EXAMPLE AMBER`→A; literal `100%_proof`→B; `Sweet`→C,B,A at S1. Fine filter→C; Loved→A; All restores C,B,A. Absent query `Example missing` yields no-results; clear search & filters restores full order and closes keyboard. Raw A ID and verdict word `Loved` alone match nothing. | NOT RUN |
| O4 | Edit B to S2 with keyboard/continuity T cases; fresh detail/search reflect corrected notes and Fine verdict, Fine filter→B,C. Delete gate cancel leaves full S2; confirmation deletes only A; S3 export equals B,C and A is absent after ordinary cold reopen. Retain first failed/unknown results even if reproduction later differs. | NOT RUN |
| O5 | Local Palate S0: 2 pours/1 Liked/1 Loved, no claim; S1: 3/1/1, Emerging Sweet claim with `Sweet — 1 of 3 Liked · 1 of 3 Loved`; claim tap lands Sweet query with All selected and C,B,A supporting rows. S2: 3/0/1, fraction0/1 of3; S3: 2/0/0 and no pattern claim; S4 restores S1. Custom/retired tags add zero support. No fabricated full10+ state qualification. | NOT RUN |
| O6 | Choose local scratch backup folder; prove actual provider identity/offline locality. Read complete settled automatic S3 JSON (not an immediate stale read), compare full S3, E1 unchanged. Manual export must produce a readable local file before claiming saved. Restore E1 with gate m=2,n=3; success count3 plus full S4 export equality. Malformed file `{` and version2 derivative each refuse with correct recovery wording and fresh full S4 equality. Picker/gate cancel are silent and unchanged. | NOT RUN |

Safe negative-egress probe: freeze a non-sensitive endpoint before dispatch,
no credentials/user payload, ≤5s connect+overall deadline, one attempt per O1
bracket. Prefer a route/no-network refusal without packets; any probe request
must remain synthetic. No DNS/private-host scan or live service discovery. A
timeout alone cannot prove offline; correlate routes/default network/radio state.
If no supported safe probe/observer exists, mark its subcase UNAVAILABLE and
continue independent valid paths under the HOST bounds; never claim strong
offline from incomplete evidence. Recheck bracket after background/navigation.

## Provider and recovery boundaries

Local Android DocumentsUI/Downloads SAF with actual complete bytes is the scoped
offline provider result. No cloud-brand picker, mail delivery, store/Play request,
feedback send or upload is exercised. External providers/mail/store may require
network and separate OS apps; say so explicitly. A missing local export target
is UNAVAILABLE, never `Copy saved` proof. Preserve the 7.4 sheet-resolution caveat:
transient text can follow dismissal; test bytes and speech separately.

Use only scratch malformed/unsupported fixtures derived before dispatch. Save,
delete or backup-write faults not safely triggerable on unmodified candidate stay
named UNAVAILABLE for native recovery speech, with lower-layer antecedents only.
No permission revocation, filesystem sabotage, debug hooks or induced process
crash to manufacture those states. Product findings hold acceptance; independent
safe paths continue. SESSION STOP and bounded reproduction live in HOST request.
