---
schema: travelsync.technology-stack
schema_version: "1.0"
status: approved
validated_on: "2026-07-26"
architecture_style: open-source-first
canonical_path: docs/architecture/technology-stack.md

version_policy:
  dependencies: "Pin exact versions in package.json and pnpm-lock.yaml."
  node: "Pin the active LTS release in the devcontainer, CI, and .nvmrc/.node-version."
  github_actions: "Pin third-party Actions to full commit SHAs."
  upgrades: "Use isolated pull requests and run the full compatibility gate."

stack:
  language:
    primary: TypeScript
    version: "7.0.2"
    pin_exact: true
    type_checking: "TypeScript compiler"
    legacy_fallback: "TypeScript 6 alias only for a verified tool that requires the legacy compiler API"

  runtime_and_repo:
    runtime: "Node.js Active LTS"
    package_manager: pnpm
    package_manager_enforcement: [Corepack, packageManager-field, frozen-lockfile-in-CI]
    monorepo: Turborepo
    source_control: GitHub

  web:
    framework: "TanStack Start"
    includes: [React, Vite, TanStack-Router]
    maturity: "Release candidate; feature-complete and API-stable"
    controls:
      - "Pin the exact compatible TanStack, Nitro, Vite, React, Node.js, and pnpm version set."
      - "Require local production-build and Vercel-preview acceptance tests for compatibility changes."
      - "Keep TanStack server functions thin."
      - "Keep domain logic and authorization in Convex."
      - "Avoid experimental React Server Components initially."

  mobile:
    framework: "React Native"
    platform: Expo
    routing: "Expo Router"
    build_and_release: [Expo-development-builds, EAS-Build, EAS-Submit]
    ota_updates:
      technology: "EAS Update"
      controls: [runtime-version-compatibility, separate-release-channels, rollback-procedure]

  backend:
    platform: Convex
    responsibilities:
      - authoritative-cloud-database
      - reactive-queries-and-subscriptions
      - mutations-and-domain-transactions
      - actions-and-external-integrations
      - scheduled-functions
      - file-storage
      - audit-events
    boundary_rule: "Do not create a parallel application API in TanStack Start."

  deployment_architecture:
    style: "Managed serverless-first modular monolith"
    web: "TanStack Start on Vercel Pro using Node.js functions and global static delivery"
    backend: "Managed Convex Cloud; do not self-host production by default"
    mobile: "Expo EAS and native app stores"
    region_policy: "Start single-region and colocate Vercel compute with the selected Convex region."
    development: "Use local Convex and local TanStack/Nitro builds for fast feedback; use hosted previews for integration truth."

  authentication:
    primary: "Better Auth Convex Component"
    fallback: Clerk
    decision_basis: "Previously proven in another web and mobile application"
    acceptance_suite:
      - email-verification
      - password-recovery-or-passwordless
      - Google-sign-in
      - Apple-sign-in
      - Expo-deep-link-callbacks
      - web-and-mobile-session-persistence
      - account-linking
      - invite-acceptance-before-and-after-registration
      - token-refresh-after-mobile-suspension
      - sign-out-and-session-revocation
      - multiple-device-behavior
      - preview-and-production-environments
      - deleted-and-disabled-accounts
      - Convex-authorization-during-auth-transitions

  authorization:
    enforcement_location: "Every public Convex function"
    roles: [coordinator, co-organizer, participant, invited-participant, read-only-participant]
    controls: [central-helpers, identity-check, trip-membership-check, object-level-authorization, audit-logging]

  ui:
    web:
      styling: "Tailwind CSS 4"
      components: "shadcn/ui"
    mobile:
      styling: "Uniwind open-source edition"
      components: "Project-owned React Native components"
    shared: "Framework-neutral semantic design tokens"
    rule: "Share tokens and interaction specifications, not rendered components."

  offline_mobile:
    requirement: "MVP architecture requirement"
    authority: Convex
    local_database: "Expo SQLite"
    encryption: SQLCipher
    orm_and_migrations: "Drizzle ORM"
    key_storage: "Expo SecureStore"
    offline_files: "Expo FileSystem"
    sync_pattern: "Transactional local projection plus persistent outbox"
    operation_fields: [operationId, entityId, tripId, operationType, baseRevision, createdAt, payload]
    server_controls: [idempotency, deduplication, authorization-revalidation, revision-check, canonical-state-response]
    client_controls: [atomic-local-write-and-outbox, pending-sync-state, ordered-replay, reconciliation, restart-recovery]
    conflict_policy:
      participant_rsvp: "Last accepted update by the participant"
      preference: "Last accepted update by the owning user"
      comments_messages: append-only
      itinerary_edit: "Revision check; coordinator resolves true conflicts"
      activity_ordering: "Versioned reorder operation"
      deletion: "Tombstone plus revision"
      expenses: "Append and correction entries; no silent overwrite"
      notification_ack: idempotent-set
    justification:
      - "Survives app termination, device restart, and prolonged loss of connectivity."
      - "Keeps Convex as the only authoritative cloud database."
      - "Supports transactional itinerary data and durable queued writes."
      - "Provides explicit TravelSync conflict handling."
      - "Encrypts sensitive travel data on the device."

  validation:
    convex_boundaries: "Convex validators"
    forms_and_external_integrations: Zod

  code_quality:
    formatter_linter_imports: Biome
    full_type_checking: "TypeScript 7 compiler"
    optional_eslint: "Only for a specific required rule unavailable in Biome"

  testing:
    web_unit_component: [Vitest, React-Testing-Library]
    mobile_unit_component: [jest-expo, React-Native-Testing-Library]
    web_e2e: Playwright
    mobile_e2e: Maestro
    accessibility: [automated-checks, keyboard-testing, screen-reader-testing, manual-critical-flow-validation]

  observability:
    errors_and_tracing: Sentry
    backend_exceptions: "Convex-to-Sentry integration"
    product_analytics: PostHog
    feature_flags: PostHog
    logging_controls: [structured-logs, release-correlation, PII-redaction, secret-redaction, retention-policy]

  communications_and_integrations:
    push_notifications: "Expo Notifications"
    notification_scheduling: "Convex scheduled functions"
    transactional_email:
      templates: "React Email"
      delivery: "Provider selected during implementation"
    device_calendar: "Expo Calendar"
    initial_calendar_interop: "ICS feeds"
    later_calendar_interop: [Google-Calendar-API, Microsoft-Graph]
    cloud_files: "Convex file storage"

  ci_cd:
    platform: "GitHub Actions"
    execution_policy:
      authoritative: "GitHub-hosted clean runners gate merges and production deployments."
      local: "The developer workstation runs fast pre-push validation but does not authorize releases."
      self_hosted: "Use only isolated ephemeral runners for justified non-deployment workloads."
    workflows:
      ci.yml:
        - pinned-Node-and-pnpm
        - pnpm-install-frozen-lockfile
        - Biome-CI
        - TypeScript-typecheck
        - unit-and-component-tests
        - Convex-codegen-and-validation
        - TanStack-production-build
        - Expo-config-and-bundle-smoke-test
        - generated-files-clean-check
      web-e2e.yml: [preview-environment, Playwright-critical-journeys, failure-artifacts]
      mobile-preview.yml: [EAS-internal-distribution-build, PR-build-reference]
      mobile-e2e.yml: [Android-PR-smoke, nightly-Android-and-iOS, pre-release-full-suite, offline-sync-scenarios]
      codeql.yml: [JavaScript-TypeScript, GitHub-Actions]
      dependency-review.yml: [block-high-critical-vulnerabilities, license-policy]
      release.yml: [protected-production-environment, Convex-deploy, web-deploy, native-build-or-promotion, smoke-tests, release-notes, SBOM, provenance]
      scheduled-security.yml: [scheduled-CodeQL, dependency-health, IaC-scanning, secret-controls]
    dependency_updates:
      technology: Dependabot
      policy: [weekly-grouped-updates, separate-high-impact-framework-upgrades, security-updates, no-broad-runtime-auto-merge]

  github_security:
    branch_controls:
      - pull-request-required
      - independent-approval
      - CODEOWNERS-for-sensitive-paths
      - dismiss-stale-approvals
      - approval-after-latest-push
      - required-status-checks
      - resolved-conversations
      - linear-history
      - no-force-push
      - no-branch-deletion
      - no-routine-admin-bypass
    code_and_dependency_security:
      - CodeQL
      - dependency-review
      - Dependabot-vulnerability-alerts
      - Dependabot-malware-alerts
      - Dependabot-security-updates
      - secret-scanning
      - push-protection
      - private-vulnerability-reporting-when-appropriate
    actions_hardening:
      - default-GITHUB_TOKEN-read-only
      - minimum-explicit-job-permissions
      - full-SHA-pinning
      - approved-Actions-only
      - OIDC-short-lived-deployment-credentials
      - protected-production-environments
      - self-approval-disabled
      - preview-production-secret-separation
    supply_chain:
      - frozen-lockfile
      - SBOM
      - artifact-attestations
      - immutable-releases
      - lifecycle-script-review-before-trust

  infrastructure_as_code:
    method: "Community BMAD IaC module plus project-specific controls"
    controls:
      - "Treat the module as untrusted until reviewed."
      - "Pin it to a release or commit."
      - "Inspect scripts, hooks, prompts, and shell commands."
      - "Run inside the devcontainer."
      - "Use least-privilege, short-lived credentials."
      - "Run formatting, validation, policy, and security scans."
      - "Require reviewed plans and human approval before production apply."
      - "Never permit autonomous production apply."

  ai_development:
    framework: "BMAD Method"
    modules: [Core, AI-Dev, TEA, Creative-Suite, BMAD-loop, BMAD-Builder, community-IaC]
    host: "Codex CLI and VS Code"
    model: "GPT-5.6 Sol"
    model_id: "gpt-5.6-sol"
    environment: devcontainer
    integration: [Codex-skills, BMAD-agents, BMAD-workflows, project-specific-skills, fresh-context-subagents, git-worktrees]
    reasoning_policy:
      default: high
      planner: high
      architect: xhigh
      UX_and_creative: high
      routine_implementation: medium
      complex_implementation: high
      test_architect: high
      routine_test_generation: medium
      code_reviewer: high
      security_reviewer: xhigh
      difficult_debugging: "high, then xhigh"
      release_gate: xhigh
      mechanical_changes: "low or medium"
      exceptional_escalation: "max when supported and justified"
    process_controls:
      - "BMAD governs the lifecycle; coding agents do not improvise the process."
      - "Use approved stories with explicit acceptance criteria and exclusions."
      - "Separate planner, implementer, tester, reviewer, repair, and release-gate contexts."
      - "Bound loops by scope, repair-cycle limit, evidence, and escalation criteria."
      - "Require human approval for architecture changes, security exceptions, production deployment, destructive operations, and IaC apply."
      - "Retrieve only relevant project context for each agent."
      - "Verify AI-proposed package names before installation."

  preview_environments:
    backend: "Convex preview deployments"
    web: "Vercel preview deployments"
    mobile: "EAS internal-distribution previews"

deferred_decisions:
  - transactional-email-provider
  - malware-scanning-provider
  - cloud-provider-and-IaC-technology
  - Google-and-Microsoft-calendar-timing
  - payment-provider-and-regulated-payment-architecture
  - international-data-residency

review_triggers:
  - "TanStack Start reaches v1 GA."
  - "TypeScript 7.1 stabilizes the programmatic compiler API."
  - "A major Expo, Convex, Better Auth, or TanStack upgrade is proposed."
  - "Offline scope expands beyond current and upcoming trips."
  - "Payment splitting enters implementation."
  - "International data-residency requirements appear."
---

# TravelSync Technology Stack

This file is both:

- **Machine-readable:** the YAML frontmatter is the canonical structured representation.
- **Human-readable:** the sections below summarize the approved architecture and operating policies.

## Core architecture

| Layer | Selection | Notes |
|---|---|---|
| Language | TypeScript 7.0.2 | Pin exactly; retain a TypeScript 6 alias only for verified compatibility needs |
| Runtime | Node.js Active LTS | Pin in the devcontainer, CI, and local version file |
| Package manager | pnpm + Corepack | Frozen lockfile in CI |
| Monorepo | Turborepo | Separate applications and reusable packages |
| Web | TanStack Start | React, Vite, and TanStack Router |
| Mobile | React Native + Expo | Expo Router and development builds |
| Backend | Convex | Authoritative state, domain logic, authorization, schedules, and files |
| Authentication | Better Auth Convex Component | Clerk is the fallback |
| Web UI | Tailwind CSS 4 + shadcn/ui | Project-owned components |
| Mobile UI | Uniwind OSS | Project-owned React Native components |
| Formatting/linting | Biome | TypeScript remains the semantic type checker |

## Deployment approach

Use a managed, serverless-first modular monolith: Vercel Pro hosts the TanStack Start web application, managed Convex remains the single backend, and Expo EAS delivers the native applications. Start in one region with Vercel compute colocated with Convex.

Develop quickly against local Convex and local TanStack/Nitro builds, then use paired Convex and Vercel previews as the integration gate. GitHub-hosted Actions remain authoritative for merges and production releases; workstation checks accelerate feedback, and any self-hosted runners must be isolated and ephemeral. Treat the pinned TanStack, Nitro, Vite, React, Node.js, and pnpm versions as one tested compatibility set.

## Router decision

Keep both routers because they run in different applications:

- **TanStack Router** serves the web application through TanStack Start.
- **Expo Router** serves native navigation and deep linking for Android and iOS.

Share route conventions and entity identifiers, not router configuration or rendered screens.

## Offline-first mobile design

Offline operation is an MVP requirement. Convex remains authoritative while the mobile application uses:

- Expo SQLite with SQLCipher encryption.
- Drizzle ORM and migrations.
- Expo SecureStore for the database key.
- Expo FileSystem for selected offline travel documents.
- A persistent transactional outbox with idempotency, revision checks, ordered replay, and reconciliation.

This design survives prolonged connectivity loss, app termination, and device restart without introducing a second cloud database.

## Quality and tests

| Capability | Tooling |
|---|---|
| Formatting, linting, import organization | Biome |
| Type checking | TypeScript 7 compiler |
| Web unit/component | Vitest + React Testing Library |
| Mobile unit/component | jest-expo + React Native Testing Library |
| Web end-to-end | Playwright |
| Mobile end-to-end | Maestro |
| Boundary validation | Convex validators |
| Forms and external input | Zod |

Typical root commands:

```bash
pnpm biome ci .
pnpm typecheck
pnpm test
pnpm build
```

## Observability and integrations

- **Sentry:** web, mobile, and Convex exception monitoring.
- **PostHog:** product analytics and feature flags.
- **Expo Notifications:** push notifications.
- **Convex scheduled functions:** reminders and scheduled work.
- **React Email:** provider-independent transactional email templates.
- **Expo Calendar:** device calendar integration.
- **ICS first:** Google Calendar and Microsoft Graph integrations later.

## GitHub Actions

Create these workflows:

1. `ci.yml` — Biome, TypeScript, tests, Convex codegen, web build, Expo smoke validation.
2. `web-e2e.yml` — Playwright against a preview environment.
3. `mobile-preview.yml` — EAS internal-distribution builds.
4. `mobile-e2e.yml` — Maestro PR smoke, nightly, and release suites.
5. `codeql.yml` — JavaScript/TypeScript and Actions workflow scanning.
6. `dependency-review.yml` — vulnerability and license gates.
7. `release.yml` — protected backend, web, and mobile release pipeline.
8. `scheduled-security.yml` — scheduled security, dependency, secret, and IaC checks.

## GitHub security baseline

- Protected `main` ruleset with required PRs, reviews, CODEOWNERS, checks, and resolved conversations.
- CodeQL, dependency review, Dependabot, secret scanning, and push protection.
- Read-only default `GITHUB_TOKEN` and minimum explicit permissions.
- Full-SHA Action pinning and an Action allowlist.
- OIDC and short-lived deployment credentials.
- Protected production environments with self-approval disabled.
- Frozen lockfile, SBOM generation, artifact attestations, and immutable releases.
- Review lifecycle scripts before allowing them to execute.

## BMAD and Codex

Use BMAD Core and AI Development with TEA, Creative Suite, BMAD-loop, BMAD Builder, and the reviewed community IaC module. Integrate them into Codex CLI and VS Code through skills, agents, and workflows inside the devcontainer.

### GPT-5.6 Sol reasoning policy

| Activity | Effort |
|---|---|
| Default orchestration | High |
| Planning | High |
| Architecture | xHigh |
| UX and creative work | High |
| Routine implementation | Medium |
| Complex implementation | High |
| TEA and test architecture | High |
| Routine test generation | Medium |
| Code review | High |
| Security review | xHigh |
| Difficult debugging | High, then xHigh |
| Release gate | xHigh |
| Mechanical work | Low or Medium |
| Rare exceptional escalation | Max, when supported and justified |

Use separate contexts for planner, implementer, tester, reviewer, repair agent, and release gate. Every autonomous loop must have explicit scope, iteration limits, evidence requirements, and escalation conditions.

## Suggested repository layout

```text
apps/
  web/
  mobile/

packages/
  domain/
  validation/
  design-tokens/
  ui-web/
  ui-native/
  config-typescript/
  test-utils/

convex/
  auth/
  trips/
  itineraries/
  activities/
  memberships/
  invitations/
  notifications/
  files/
  audit/

.agents/skills/
.codex/
_bmad/
_bmad-output/

docs/
  architecture/
  decisions/
  security/
  runbooks/

.github/
  workflows/
  CODEOWNERS
  dependabot.yml
```

## Known maturity controls

- **TanStack Start on Vercel:** still release candidate and deployed through Nitro; pin the compatibility set, isolate upgrades, and pass local production-build and Vercel-preview acceptance tests.
- **TypeScript 7:** use by default; enable a TypeScript 6 compatibility alias only for a verified programmatic-API dependency.
- **Better Auth:** retain it, but enforce the documented acceptance suite.
- **Uniwind:** validate against the selected Expo SDK, monorepo discovery, themes, safe areas, keyboard behavior, and release builds.
- **Community BMAD IaC module:** review, pin, sandbox, scan, and require human approval before production apply.
