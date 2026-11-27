---
stepsCompleted: [1, 2, 3]
workflow_completed: true
reviewMode: yolo
reviewDate: 2026-11-26
reviewScope: Project 015 source publication readiness
decision: keep-private
ownerDecisions: [keep-private, protect-operational-details, default-copyright]
finalReportValidation: accepted under owner-delegated decision authority
baseline: 05840c82a6eb1ce31bc85f6324b212b89c49285c
---

# Project 015 public repository readiness

**Decision: keep the repository private.** The scanned material yielded no confirmed live credential or match to the private tester roster. Source and history contain real operational details. The owner requires those details to stay private. Some hosted edit history remains unverified. A visibility change would expose more than the current files on the default branch.

## Coverage and limits

| Surface at the audit baseline | Evidence and result |
| --- | --- |
| Hosted Git history | Inventoried 39 branch heads, 770 pull request heads and 13 merge refs. GitHub advertised no tags. Walked 2,330 distinct commits, 5,582 file blobs and commit identities. The default branch contained 1,784 tracked entries. |
| Secret checks | Ran Gitleaks 8.30.1 with repository rules and independently with default rules and inline exemptions disabled. Repository rules yielded zero history hits. The second scan produced 280 findings on six paths: 242 manifest checksums, five encoded public-key records and 33 regression-fixture matches. Scanning each distinct blob and commit message separately found the same classes. No credential was sent to a provider for testing. |
| Additional local history | Compared HEAD and local branch, tag and remote-tracking refs with the hosted object set. The 682 local-only objects included 51 commits and 296 blobs. Independent scanning found no secret rule match or tester match there. Local-only work remains outside the hosted count. |
| Identity and assets | Checked author and committer metadata, mail and contact indicators, archive members, image metadata, document properties and LFS pointers. The approved support address is intentional. Three historical UI screenshots were checked with offline OCR. All 22 PNG payloads lacked text and EXIF chunks. Both Office author properties matched an independently generated, empty presentation from the same exporter family. These values are exporter defaults. The historical Gradle wrapper matches the official 9.3.1 JAR checksum. |
| GitHub discussion and assets | Scanned all 770 current PR descriptions and titles, 633 conversation comments and one submitted review. Observed zero Issues, inline reviews, commit comments, releases, downloadable workflow artifacts and Actions caches. Reviewed repository access and CI settings. The scoped credential could enumerate 220 description-edit records on 56 PRs but could not read their diffs. The signed-in owner view exposed individual revisions, including all nine records on PR 770. Some larger diffs were truncated and UI access subsequently stopped. Partial viewing cannot clear this surface. |
| Actions logs | Accounted for 3,042 attempts across 3,034 runs. GitHub returned 1,746 archives, including 892 empty archives. The 165,337,362 uncompressed bytes in the available logs yielded zero secret-rule hits. GitHub returned HTTP 410 for 1,296 expired archives. Retained log records include workstation-path and private-network indicators. |
| Scope boundary | The review covers repository disclosure. Platform secret values, private device records, account vaults, unrelated projects and the contents of expired archives are outside the evidence. GitHub disclosed alert counts and severities. Its detailed private alert list was unavailable to the scoped identity. A separate offline advisory comparison is recorded below. App store, signing, testing and distribution approvals are separate. |

## BMAD DevOps checklist

| Section | Assessment | Outcome in this review |
| --- | --- | --- |
| 1. Security and compliance | Action required | Tested both repository and independent secret rules, including positive regression controls. Explicit permission is required before credential rotation, rewriting history or permanent deletion. |
| 2. Infrastructure as code | Action required | Versioned workstation setup and firewall configuration contain real operating parameters. Changing them requires a backward-compatible private configuration and dry-run coverage. |
| 3. Resilience and availability | Satisfactory for this change | Source filtering and attribution changes are reversible. No application or runtime migration is involved. |
| 4. Backup and disaster recovery | Scoped evidence | Verified same-day snapshots covering the project and its Git metadata in two existing backup repositories. This establishes snapshot coverage, not a new restore drill or cloud replica verification. |
| 5. Monitoring and observability | Limited historical coverage | Scanned retrievable Actions logs. Expired logs and inaccessible edit payloads are recorded as coverage limits. |
| 6. Performance and optimization | Satisfactory for this change | The audit reused Git objects and processed hosted archives locally. No application performance retest or paid infrastructure was needed. |
| 7. Operations and governance | Owner decisions required | Default branch protection was off and the project relies on local review rules. The owner retained default copyright for original code and requires the internal operating records to stay private. |
| 8. CI/CD and deployment | Remediated | Main had no runnable workflow files. Seventeen live branches had workflows spanning eleven definitions. The owner approved a repository-wide pause. GitHub confirmed the setting update and the disabled selection after reload. |
| 9. Networking and connectivity | Action required | Genuine private-network configuration occurs in operational files. Across history, 328 blob versions contained network-shaped strings and 96 contained host-path indicators. Numeric version strings and standard emulator addresses are also counted. |
| 10. Compliance and documentation | Partly remediated | Added the full upstream notices covering five vendored BMAD components. Verified fourteen distinct checked-in paths against release tags. The separate seccomp license is retained. Also matched 49 historical Whiteport Design Studio files to publisher source and restored their distinct license and trademark notice. The owner retained default copyright for original app code. A neutral exporter control resolved the presentation author metadata. |
| 11. BMAD workflow integration | Verified within scope | Used the installed optional DevOps review checklist and the project's native hierarchy. The independent reviewer passed the ignore and notice changes it inspected, identified the hosted CI discrepancy, and confirmed closure of its worker processes. |
| 12. Architecture documentation | Action required | Operational and recovery runbooks include workstation and cross-project details. Keep exact private recovery instructions available when preparing public-safe documentation. |
| 13. Container platform | Developer environment only | The existing devcontainer hosted the audit. Image rebuilds, cluster controls and application changes are outside this visibility change. |
| 14. GitOps workflows | No deployment controller in scope | Repository-wide Actions execution is paused. A future Pages deployment requires a separate decision on how the site is built and deployed. |
| 15. Service mesh | Not applicable | This source visibility change does not introduce a networked service mesh. |
| 16. Developer experience | Remediated | Added narrow ignore rules for signing files, installable artifacts, private beta inputs and device journal/backup files. Tested 29 protected paths and 12 intentionally trackable paths. Twenty-five previously stageable paths are now ignored. |

## Findings, priorities and owners

| Priority | Finding and consequence | Next action and owner |
| --- | --- | --- |
| Critical advisory, existing dependency work | GitHub reported 35 default-branch alerts: one critical, 18 high, ten moderate and six low. The critical advisory affects the shell-quoting library brought in by React developer tooling. Static dependency presence does not establish reachability in the signed Android app. | The existing update in [PR 701](https://github.com/StirlingGoetz/theforgetfuldrinker/pull/701) targets 1.12.0 and conflicts with main. Its owner must reconcile it with the current lockfile, verify project security receipts and requalify the build, or document a supported disposition. |
| High, before visibility change | Earlier pull request text can expose material missing from current descriptions. Hosted logs and old branches form additional disclosure surfaces. | DevOps should obtain a read-only, complete export of the 220 edit records or equivalent owner-visible evidence, scan it privately, and reconcile it to the per-PR counts. Record expired logs separately. |
| High, before visibility change | Operational configurations and runbooks identify local infrastructure and backup arrangements. Confirmed markers occur in 15 current paths and 193 historical file versions. Every one of the 39 branch heads and 770 PR heads in the snapshot has affected history. | The owner requires these details to stay private. DevOps must preserve the private recovery instructions, map affected files and refs and verify sanitized setup before any cutover. Any proposed rewrite or removal requires separate owner approval and an assessment of GitHub's PR refs, logs and retained copies. |
| Addressed for the identified artifacts | Public source exposes original and third-party material under different permissions. | The owner retained default copyright for original code. The notices cover the identified current and historical components. The Office author fields matched a neutral export. Recheck newly added assets before publication. |
| Medium, before enabling public contributions or workflows | Branch protection was off across all 39 branches. Some historical workflow definitions request writes or reference secrets. | Retain the verified Actions pause. At any later visibility or CI change, recheck branch policy, permission defaults, fork event handling, dependency alerts and the exact workflow allowed to deploy Pages. |
| Addressed | Previously stageable Android artifacts, private inputs, keys in fixture directories and local tasting data could be committed by accident. | Narrow ignore rules now cover the identified names. Secret and personal-data hooks still provide independent enforcement. Arbitrarily renamed exports still require content review. |

## Operational priorities and escalation

**Security.** The critical package advisory requires dependency-owner review. Historical operational details and incomplete PR edits prevent source publication. The ignore rules and paused workflows address future accidental staging and execution.

**Reliability.** Private recovery instructions and signed evidence depend on exact paths, source bytes or commit identities. Preserve the originals and verify a restore before considering a cutover. The verified private merge can be reversed independently.

**Performance.** Source publication does not alter app startup or scrolling. Reuse the existing measurements under their recorded build limitations. No performance benchmarking is part of this remediation.

**Cost.** The repository-wide Actions pause is in force. A website-only public GitHub Pages repository can host the approved documents on the free plan without changing the app repository's visibility. Any alternative involving paid private-repository hosting is an owner choice.

### Owners, timing and impact

The following estimates cover active effort and exclude waiting for GitHub or an owner decision. Time windows are relative to audit closure. Publication gates also apply if the proposed visibility change occurs later.

| Finding | Owner and timing | Estimated effort and expected outcome | Architectural escalation |
| --- | --- | --- | --- |
| Critical dependency advisory | Dependency maintainer and security reviewer. Triage in the first week, before accepting a release impact assessment. | 1 to 2 days to reconcile PR 701 and verify the exact dependency graph, or provide an evidence-backed disposition. Build and device requalification is estimated separately if the graph changes. | Operational. Use the existing dependency and release-review processes. An advisory severity alone does not establish an architectural defect. |
| Confidential historical files, refs and logs | Infrastructure owner. Preserve evidence now. Review the private file-and-ref map before any future source-publication decision. | 1 to 3 days for a feasibility assessment and a recovery rehearsal. A rewrite or provider purge needs its own estimate and owner approval. Keeps current recovery and signing evidence intact. | Significant. Consult the architect before any proposal that would change provenance or invalidate signed references. |
| Incomplete hosted PR revisions | Repository owner and DevOps. Reconcile the 220 records before considering public source. | Allow half a day to a day once readable revisions are available. Reconcile the per-PR counts, scan privately, and document any remaining coverage limit. | Unclear. GitHub controls retention and accessibility. Keep the source private if the missing evidence cannot be resolved. |
| Original and third-party licensing | Repository maintainer. Completed for the identified components at audit closure. Review new assets at intake. | About one hour to recheck the existing notices after an asset change. Preserves the chosen copyright and required attribution. | Operational. Escalate a disputed right to the owner before including the affected material. |
| CI execution and contribution settings | Repository administrator. Pause enforced. Recheck within 30 days if a public source or CI change is proposed, and before enabling workflows. | 1 to 2 hours to review permissions, fork events and required checks. Limits exposure to unreviewed automation. | Operational. Existing repository controls cover the finding. |
| Accidental staging of release or device files | Repository maintainer. Completed in PR 771. Extend the checks when a release introduces a new filename. | Less than one hour for a new pattern and positive and negative test cases. Protects private artifacts while preserving legitimate tracked files. | Operational. The reviewed ignore and commit controls address the known paths. |

**Critical architectural escalation.** None identified at closure. An architecture review becomes necessary before altering the provenance model for a public-source migration. Day-to-day private Android beta work can continue under its existing signed-build gates.

**BMAD integration.** Development impact is low for the landed controls. Product impact is concentrated on public-source hosting and the unresolved dependency assessment. Architecture impact is significant only for a future migration of historical evidence. At the next release review, DevOps owns the evidence update, the dependency owner owns PR 701 and the release owner decides on the exact signed build.

## Release and recovery plan

1. Keep this private baseline and its restricted evidence until the owner resolves the remaining decisions. The aggregate report can travel with the source. Matched values, tester details and unredacted log archives do not belong in the report.
2. Retain the two existing recovery copies and operator procedures. Before any future history operation, prove the intended recovery path and obtain explicit authorization for that operation.
3. Re-run the scans on a fresh snapshot immediately before any visibility change. Include new branches, pull requests, comments, edit history and available run logs. Verify access controls and obtain a separate decision to publish.
4. Treat public source, Pages hosting and Play distribution as independent decisions. Standard GitHub public repository terms allow viewing and forking. Copies can persist if visibility later changes.

## Verification and integration impact

The secret pre-commit, personal-data pre-commit and no-secret sweep regression suites passed in the isolated worktree. Ignore verification also confirmed that the set of ten pre-existing tracked files matching ignore rules did not grow. The independent native review exercised forty ignore cases and confirmed the need to enforce the Actions pause. The host added three private-input path checks and a trackable template control after that review. The two current notices and the separate historical WDS notice were verified against the tagged upstream Git blobs, allowing only trailing whitespace normalization.

A local comparison downloaded the public OSV npm catalogue without sending project dependencies to an external scanner. It evaluated 1,008 locked package versions against 233,174 advisory records. All 787 versions reachable from the mobile production dependencies were resolved, including tooling. Across the lockfile there were 35 affected package-version/advisory pairs across ten packages and 33 unique advisories. The offline records count 17 high and 11 moderate pairs, compared with 18 high and ten moderate reported by GitHub. The project has two existing exact-source dispositions for patched image-size. No additional suppression was applied. Direct comparison to the individual private GitHub alerts and signed-artifact reachability remain open. [OSV data source](https://google.github.io/osv.dev/data/#data-dumps) and [critical advisory](https://github.com/advisories/GHSA-pqg4-j6r4-53mv).

Source publication findings concern operational exposure and governance. No critical product architecture change or application performance regression was identified in the scope of this review. The immediate decision affects source publication and free Pages hosting. It does not require changes to the signed Android build or the physical test device.

[GitHub repository visibility](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/setting-repository-visibility) · [GitHub licensing](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository) · [Gradle wrapper checksums](https://gradle.org/release-checksums/)
