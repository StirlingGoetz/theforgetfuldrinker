# Story 8.1 — Private-beta account and audience plan

Status: prepared; action-time facts and external confirmations pending. No app record, Expo project, upload, release or invitation has been created by this preparation.

## Scope and evidence

- Authority: `epics.md` at `e021adc2defb59487575929d21d51b2cdc2917a2`, `friendsBetaPlanning`, BETA-FR1/2/5, BETA-NFR4/5 and Story 8.1 (lines 1476–1496). This plan records existing instructions; it does not add authority or change the workflow.
- External observations below were supplied through HOST on 2026-11-17; they are relayed evidence, not direct observations by this leaf. Reconfirm changed or unavailable facts through root → HOST before external action. No direct browser, authentication or account-state access is authorized here.
- Private source: `/workspace/.git/private-beta-inputs/release-inputs.json`. Discover field names first; use only necessary fields. Durable records contain counts and authorization references, never contact values, credentials, legal identity/address or private account identifiers.
- Dependency receipts: `/workspace/.git/implementation-loop-015/private-google-play-beta-20261117/{admission,dependency-status-audit}.json`, source `e021adc2defb59487575929d21d51b2cdc2917a2`. Completed Epics 1–7 are admitted; stale Story 2.6 header is superseded by PR #279 close and the Epic 2 retrospective. No completed work is reopened.

## Account readiness checkpoint

| Item | Evidence and boundary | Remaining action |
|---|---|---|
| Play account | Verified personal account; HOST reports no policy issues, apps or registered packages. | Refresh relevant account/setup and policy views at action time; name any newly required task. |
| Android phone verification | Owner confirms completion; HOST corroborates no remaining web Home task. Direct phone observation: **not performed**. | Preserve owner confirmation as its own evidence; absence of a Home task alone never proves phone verification. |
| Contact email | `contacts.authorization`: all three uses confirmed on 2026-11-17. `contacts.consoleChangeEvidence`: approved Console contact verified by HOST. | Use the private source for authorized values; do not repeat or change the account contact here. |
| Public developer profile | Older address remains on the separately verified public developer profile. | Preserve as observed; authorization for contact/support/feedback does not authorize changing developer-profile or legal details. |
| Package registration | No packages observed; HOST-verified Android guide says new Play apps register their package automatically. | Check availability for `com.forgetfuldrinker` in the actual creation flow; availability is **unverified**. Avoid duplicate registration in a separate verification flow. |
| Submission | New-app form observed; not submitted. | Exact declaration wording and owner factual confirmation remain pending. |

## Exact proposed Play values

| Field | Proposed value | State |
|---|---|---|
| App name | `The Forgetful Drinker` | Prepared |
| Android package | `com.forgetfuldrinker` | Prepared; availability check pending |
| Default language | `English (United States)` / `en-US` | Prepared |
| App or game | `App` | Prepared |
| Free or paid | `Free` | Prepared |
| Distribution | `Internal testing` only; free, invited friends only | Planned; no track/release created |
| Approved Android testers | Exactly **1** Google Play account, held privately | Prepared; no invitation authorized or sent |
| Public support / in-app feedback | Approved private fields `contacts.publicAppSupportEmail` / `contacts.inAppFeedbackEmail` | Both present, same approved recipient; no public value committed |

The account/app creation checkpoint must show these values with the exact live declarations before submission. Creating an app record does not release a build. Production, open testing, paid products and broader audiences remain outside the approved scope.

### Declarations: exact wording pending

HOST observed these declaration subjects; the labels below are descriptions, **not quotations of live checkbox text**. Do not infer checked states or acceptance from this plan.

| Subject observed | Proposed disposition before submission | Evidence still required |
|---|---|---|
| Package availability | Check only the proposed package through the supported flow. | Exact control/result and whether the check reserves/registers anything. |
| Developer Program Policies | Present the complete live declaration and linked terms to the owner. | Exact wording, checkbox grouping/defaults and applicable terms link; owner confirmation of the represented facts and acceptance. |
| Play App Signing terms | Present the complete live declaration and proposed signing enrollment. | Exact wording/terms and owner acceptance; no signing key or certificate is created or claimed here. |
| US export / encryption | Leave unanswered until the complete live statement is read and its factual predicates are confirmed by the owner. | Exact wording, links, required selections and candidate-specific encryption facts. Planning approval is not export factual confirmation. |

HOST_INPUT_NEEDED (read-only relay through root; request already relayed): provide the exact visible declaration wording, checkbox/control grouping and defaults, linked policies/terms, required validation text and final submit-button label from the unsubmitted new-app form. Report package availability only if checking it is confirmed read-only; otherwise identify the effect for a later authorized action. Exclude contacts, legal details and account identifiers. Do not check boxes, reserve/register a package or submit.

Action-time owner questions, to be asked by root after the exact wording is available:

1. For **each quoted US export/encryption statement**, are all its factual assertions true for you and the app candidate? The app uses SQLCipher and SecureStore; this plan does not establish export classification, exemption or eligibility. Identify any assertion you cannot confirm; leave that declaration unanswered.
2. Having read the **quoted live policy and Play App Signing statements and their linked terms**, do you accept each required statement for this exact app record? Record each answer against its quoted statement; do not treat earlier planning approval as the answer.

No statement can be finalized from its subject label alone. Any new factual predicate in the live wording requires its own precise owner question before representational submission.

## Expo ownership and linkage proposal

- Proposed project owner: the account identified by private field `expo.latestIntakeObservation.owner`; proposed slug: `forgetfuldrinker`; proposed project reference: the private owner field combined with proposed slug `forgetfuldrinker`; display name: `The Forgetful Drinker`; Android package: `com.forgetfuldrinker`.
- HOST's latest intake: intended Expo account signed in on Free, **15** included Android builds, **0** used; **2** visible unrelated projects, none matching this app. These are intake observations, not a current entitlement guarantee. Older allowance fields must not override that latest intake.
- Local `apps/mobile/app.json` agrees on name/slug/package and has no `expo.owner` or `extra.eas.projectId`. No matching project has been created or linked; do not invent a project ID or link either unrelated project.
- Decision checkpoint: root obtains explicit confirmation that the private owner field combined with proposed slug `forgetfuldrinker` is the intended new project before creation/linkage. If the slug is unavailable or a matching project appears, return the actual choice for a new decision rather than silently selecting or transferring ownership.
- Before a future authorized build, recheck free allowance and price. An exhausted/changed allowance, paid plan or billed build requires a separate cost decision. No build is started by this plan.
- A later authorized linkage records the actual project ID privately as appropriate and changes app configuration only within that task's assigned scope. EAS internal distribution is distinct from Google Play Internal testing; the store candidate will need the signed production-style Android App Bundle required by BETA-FR2.

## Audience, support and feedback

- Private list source: `testers.androidGoogleAccounts`; count **1**. Use the tester's actual Google Play account; a non-Gmail address is eligible if it is that Google account. Do not infer Google-account eligibility from an email shape.
- Use only that approved account in a private Internal testing audience. No broad Google Group, public/open audience, additional account or invitation is authorized. `testers.invitationSent` was false when inspected.
- Internal testing does not require satisfying the personal-account closed-test production-access quota. That fact does not establish production access or waive other live Internal setup requirements.
- Later opt-in instructions must use the same Google account on the private opt-in page and in Play Store. Private link creation, link delivery, invited-account installation and exclusion of non-invited accounts are **not yet proven**; later stories own those steps and any explicit invitation instruction.
- `contacts.authorization` authorizes the Console contact, public support and in-app feedback uses. All three fields are present and equal in the private input. Actual contacts remain outside Git; no address is embedded in this document or app code by this task.
- Support arrangement: founder receives feedback via the approved private recipient. Working mailbox delivery, store contact publication and replacement of the current app feedback placeholder are not established here; later candidate work must prove them. No message is sent by this preparation.

## Candidate dependencies and handoff

- Story 8.1 has no future-story prerequisite. Logged-pour deletion is independently owned at `/workspace/.worktrees/delete-logged-pour`, supplied HEAD `fa6849edff39963f6c98f25249c291a5bbac7d8e`, still unmerged. Its reviewed merge is a named **Story 8.3 candidate prerequisite**, not an 8.1 blocker. Do not modify or duplicate that worktree.
- Preserve the supplied passing Pixel **375 ms** cold start and **3** scroll passes; do not rerun here or relabel them as final store-candidate qualification. Story 8.4 reconciles evidence against the actual candidate. Existing release obligations remain in force.
- iPhone/Epic 9 remains deferred. GitHub Actions remain paused. No backend, cloud platform, new monitoring, shared-state repair, dependency installation or upstream BMAD setup/registration/cleanup is part of this preparation.
- Parent owns story/sprint edits, helper evidence mutations, acceptance, publishing, merge and retirement. This leaf owns only this plan and its scoped commit.

## Source references and verification boundary

HOST verified these official references on 2026-11-17; this leaf did not fetch them. They support the relayed guidance, not missing form text or current account state:

- [Android developer verification — Play Console guide](https://developer.android.com/developer-verification/guides/google-play-console): new Play app package registration; avoid duplicate registration.
- [Play Console account/device verification](https://support.google.com/googleplay/android-developer/answer/14316361?hl=en): Home task context; absence alone is not direct phone evidence.
- [Personal developer account testing requirements](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en): distinguish Internal testing from closed-test production-access requirements.
- [Internal testing and chosen testers](https://support.google.com/googleplay/android-developer/answer/9845334?hl=en): restricted testers and private opt-in link.

Method: one supplied DevOps skill, PI analytical preparation using its platform-implementation template (scope, decisions, operations and handoff) and infrastructure checklist (access/privacy, governance/costs, deployment and evidence). PI has a template rather than a separate platform workflow. `_bmad/custom/config.toml` owns durable module settings (`hybrid`, no container platform, Terraform, no GitOps); this mobile-only scope requires no platform provisioning. Generic platform sections are inapplicable, not completed checks.

DOX pass: root `AGENTS.md` owns this plan; no intervening child contract exists on `_bmad-output/infra-artifacts/`. Root and existing indexes intentionally remain byte-identical: the artifact records existing friends-beta authority and checkpoint boundaries, with no ownership, structure or rule change. No child contract is needed for one plan.

Prepared evidence is limited to the pinned requirements, local app-config inspection, redacted private-input field checks and supplied HOST observations. No external action, live declaration acceptance, package availability, project linkage, tester delivery or release readiness is claimed. Pending HOST wording and owner factual answers do not prevent completing this bounded preparation; they remain explicit prerequisites to later submission.

## Privacy repair provenance

Expo account identities remain private: `expo.latestIntakeObservation.owner` refers to the intended account in `/workspace/.git/private-beta-inputs/release-inputs.json`; combine that private field with the public proposed slug only at the authorized owner checkpoint. No account-qualified project identifier is published here.

Source IDs and dependency hashes below identify sanitized counterparts of the original dated preparation. Original workflow, scope and unchanged-input statements describe those original executions; this six-document privacy correction does not rerun or recreate them. Original receipts and explicit old-to-new commit/tree/file-hash mappings remain privately bound in `/workspace/.git/implementation-loop-015/private-google-play-beta-20261117/privacy-repair-map.json`. Independent source-and-outgoing-history revalidation and the parent's frozen-candidate integration remain required. No story status, task/AC completion, factual certification, external action or release approval follows from this repair.
