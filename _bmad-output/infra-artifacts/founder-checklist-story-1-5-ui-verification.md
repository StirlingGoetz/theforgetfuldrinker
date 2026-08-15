# Story 1.5 UI verifications — TEMPORARY TOKEN FLOW (per Stirling directive 2026-08-15)

- **Staged:** 2026-08-14 (checklist), converted 2026-08-15 to the token flow Stirling ordered: *"prompt the user to create a temporary token with the permissions needed via a preconfigured URL, provide steps to securely provide the token, perform the steps yourself, then delete the token."*
- **Step 0 — existing-token re-test (done 2026-08-15 05:12Z):** the session repo-scoped fine-grained PAT still 403s on all three endpoints (`branches/main/protection`, `vulnerability-alerts`, `automated-security-fixes` — "Resource not accessible by personal access token"). **A temporary token is required.**
- **Scope of the ask:** READ-ONLY verification (the four steps below are reads + a billing no-op). One permission suffices: **Administration: Read-only** on `StirlingGoetz/theforgetfuldrinker` only.

## 1. Create the temporary token (one click URL — fields pre-populated)

<https://github.com/settings/personal-access-tokens/new?name=fd-item5-verify-tmp&description=Story%201.5%20read-only%20UI%20verification%20-%20delete%20after%20use&expires_in=7&target_name=StirlingGoetz&administration=read>

The URL pre-fills: name `fd-item5-verify-tmp`, description, **7-day expiry** (auto-revokes even if forgotten), resource owner `StirlingGoetz`, and Administration: Read-only. Two selections the URL cannot reliably pre-fill — check them before hitting **Generate token**:

1. **Repository access** → *Only select repositories* → `theforgetfuldrinker` (never "All repositories").
2. **Permissions** → Repository permissions → **Administration: Read-only** (should already be set; nothing else — zero write scopes).

## 2. Hand the token over WITHOUT pasting it in chat

On the **Windows host** (Docker Desktop running), paste this one-liner, hit Enter, then paste the token (input is hidden) and press Enter:

```powershell
docker run --rm -i -v fd-github-creds:/creds alpine sh -c "read -s -r T; printf %s \"$T\" > /creds/tmp-item5.token; chmod 600 /creds/tmp-item5.token"
```

This places the token on the per-project credentials volume (the accepted §4.4a channel) at `/home/node/.credentials/tmp-item5.token` inside the devcontainer, mode 0600. It never touches chat history, the repo, the image, or git history.

## 3. What the agent then executes (recorded here before it happens)

Using `GH_TOKEN=<file>` (never persisted into the main `gh` config), read-only:

1. `GET /repos/.../branches/main/protection` → expect **404 "Branch not protected"** = proof no rules exist (verifies founder-step 1). A 200 with rules = unexpected finding, recorded.
2. `GET /repos/.../vulnerability-alerts` → **204 = Dependabot alerts ON** (404 = OFF) — founder-step 2, first toggle.
3. `GET /repos/.../automated-security-fixes` → `enabled: true/false` — founder-step 2, security-updates toggle; version-updates state cross-checked via `.github/dependabot.yml` presence + Dependabot PR activity.
4. `GET /repos/...` `security_and_analysis` field → expect absent/`null` = **secret scanning not offered** (GHAS-gated on private Free) — founder-step 3.
5. Founder-step 4 (billing limit left in place) is a no-op — nothing to change.

Results are recorded in `docs/ci-cd.md` §founder-verified toggles + this file's outcome table; any toggle found OFF is reported (not flipped — enabling is a settings mutation reserved for the founder).

## 4. Token teardown (after results are recorded)

- Agent side: `rm -f /home/node/.credentials/tmp-item5.token` (volume file destroyed; no copy exists elsewhere).
- Founder side: delete the token at <https://github.com/settings/personal-access-tokens> → `fd-item5-verify-tmp` → **Delete** (or let the 7-day expiry lapse — but delete now is the directive).

## Outcome recording — EXECUTED 2026-08-15 ~14:02Z (temp fine-grained PAT, Administration: read-only)

| Check | Endpoint result | Date |
|---|---|---|
| Branch protection absent | **CONFIRMED ABSENT** — `GET branches/main/protection` → 403 "Upgrade to GitHub Pro or make this repository public to enable this feature." On Free-private the feature does not exist, so no protection can be in place (consistent with `docs/ci-cd.md` gates-table row). | 2026-08-15 |
| Dependabot alerts | **ON** — initially found OFF (`GET` → 404 at ~14:02Z); founder then delegated a one-time Administration-write token (`fd-dependabot-enable-tmp`, 7-day expiry); `PUT vulnerability-alerts` → **204** at ~14:21Z. Token destroyed in-container; founder deleted it at GitHub. | 2026-08-15 |
| Dependabot security updates | **ON** — initially OFF (`GET` → `{enabled:false}` at ~14:02Z); same delegated mutation: `PUT automated-security-fixes` → **204** at ~14:21Z. Version updates follow the committed `.github/dependabot.yml` (no separate toggle). | 2026-08-15 |
| Secret scanning not offered (GHAS-gated) | **CONFIRMED** — `GET /repos/...` → `security_and_analysis: null` (GHAS-gated on Free private; repo confirmed `visibility: private`). Activation deferred to go-public per the gates table. | 2026-08-15 |
| Billing limit left in place (no-op) | Confirmed no-op — nothing changed, nothing to change. | 2026-08-15 |
| Token file removed / token deleted on GitHub | File `rm`'d in-container 2026-08-15 ~14:03Z (verified: `.credentials/` holds only `gh/` + `git-credentials`). **Pending on founder:** delete `fd-item5-verify-tmp` at <https://github.com/settings/personal-access-tokens> (fine-grained PATs cannot self-revoke via API; 7-day expiry is the backstop). | 2026-08-15 |

---
*Supersedes the 2026-08-14 "ask Stirling to click 4 UI steps" checklist (same 4 verifications, now API-executed per the founder's token-flow directive). Original verbatim steps preserved in `validation-report-story-1-5.md` §Plan-tier audit → Founder steps.*
