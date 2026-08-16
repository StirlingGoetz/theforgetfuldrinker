#!/usr/bin/env bash
# ATDD — Story 1.4 AC1/AC4: CI/CD workflow set static structure.
# Asserts the .github/ workflow inventory, full-SHA action pinning, read-only
# GITHUB_TOKEN default, no pull_request_target, no long-lived secret usage,
# GHAS gate-off comments/guards on dependency-review.yml + codeql.yml,
# Dependabot config shape, Maestro placeholder flow single-sourced from the
# app source, and docs/ci-cd.md required sections.
# Harness: bash + scripts/tests/lib/expect.sh (FAILURES accumulate; red reports every arm).
set -uo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$REPO_ROOT"
source "$REPO_ROOT/scripts/tests/lib/expect.sh"

FAILURES=()

req_file() { # <rel-path> <label>
	[ -f "$REPO_ROOT/$1" ] || FAILURES+=("$2: missing file $1")
}
req_dir() { # <rel-path> <label>
	[ -d "$REPO_ROOT/$1" ] || FAILURES+=("$2: missing directory $1")
}
grep_req() { # <file> <fixed-string> <label>
	[ -f "$REPO_ROOT/$1" ] || return
	grep -qF -- "$2" "$REPO_ROOT/$1" || FAILURES+=("$3: $1 missing required content: $2")
}
grep_req_re() { # <file> <regex> <label>
	[ -f "$REPO_ROOT/$1" ] || return
	grep -qE -- "$2" "$REPO_ROOT/$1" || FAILURES+=("$3: $1 missing required pattern: $2")
}
grep_forbid() { # <file> <regex> <label>
	[ -f "$REPO_ROOT/$1" ] || return
	# EC-14: forbid-patterns must not match INSIDE YAML comments — strip
	# trailing " #..." (space-anchored) before matching. Documentation comments
	# are load-bearing in this repo; they must never false-fire the forbids.
	if sed 's/[[:space:]]#.*$//' "$REPO_ROOT/$1" | grep -nE -- "$2" >/dev/null; then
		FAILURES+=("$3: $1 contains forbidden pattern '$2': $(sed 's/[[:space:]]#.*$//' "$REPO_ROOT/$1" | grep -nE -- "$2" | head -2 | cut -c1-160)")
	fi
}

WORKFLOWS="ci mobile-preview mobile-e2e scheduled-security release dependency-review codeql"

# --- Inventory (AC1) ----------------------------------------------------------
req_dir ".github/workflows" "inventory"
for wf in $WORKFLOWS; do
	req_file ".github/workflows/$wf.yml" "inventory"
done
req_file ".github/dependabot.yml" "inventory"
req_file ".maestro/placeholder-smoke.yaml" "inventory"
req_file "apps/mobile/eas.json" "inventory"
req_file "docs/ci-cd.md" "inventory"

# --- Supply-chain posture per workflow (AC1) -----------------------------------
for wf in $WORKFLOWS; do
	f=".github/workflows/$wf.yml"
	[ -f "$REPO_ROOT/$f" ] || continue
	# every uses: line is pinned to a full 40-hex commit SHA with a version comment
	PIN_RE='[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+(/[A-Za-z0-9_.-]+)*@[0-9a-f]{40}[[:space:]]*#'
	if grep -hE '^[[:space:]]*-?[[:space:]]*uses:' "$REPO_ROOT/$f" | \
		grep -vE "^[[:space:]]*-?[[:space:]]*uses:[[:space:]]*$PIN_RE" | grep -n . >/dev/null 2>&1; then
		FAILURES+=("$wf: a uses: line is not pinned to a 40-hex SHA with a version comment: $(grep -hE '^[[:space:]]*-?[[:space:]]*uses:' "$REPO_ROOT/$f" | grep -vE '@[0-9a-f]{40}[[:space:]]*#' | head -2)")
	fi
	grep_forbid "$f" 'pull_request_target' "$wf"
	grep_forbid "$f" '\$\{\{[^}]*secrets\.' "$wf long-lived-secret"
	grep_req_re "$f" '^permissions:' "$wf permissions-model"
	grep_req "$f" 'contents: read' "$wf permissions-model"
done

# --- ci.yml content (AC1-AC3) ---------------------------------------------------
grep_req ".github/workflows/ci.yml" "pnpm-lock.yaml drift" "ci lockfile-drift diagnostic"
grep_req ".github/workflows/ci.yml" "check-no-secrets.sh" "ci no-secret sweep wiring"
grep_req ".github/workflows/ci.yml" "check-network-ban.sh" "ci network-ban wiring"
grep_req ".github/workflows/ci.yml" "fetch-depth: 0" "ci full-history checkout for sweep"
grep_req ".github/workflows/ci.yml" "pnpm audit" "ci audit job"
grep_req_re ".github/workflows/ci.yml" 'osv-scanner' "ci osv job"
grep_req_re ".github/workflows/ci.yml" 'semgrep' "ci semgrep job"
grep_req ".github/workflows/ci.yml" "check-maestro-tripwire.sh" "ci tripwire wiring"
grep_req_re ".github/workflows/ci.yml" 'node-version(-file)?:' "ci node pin"

# --- GHAS gate-off (AC4) --------------------------------------------------------
GHAS_COMMENT="GHAS-gated on GitHub Free private repos — deferred-with-trigger, activate on repo going public; compensated by OSV-Scanner/pnpm audit/Semgrep CE meanwhile"
grep_req ".github/workflows/dependency-review.yml" "$GHAS_COMMENT" "ghas dependency-review comment"
grep_req ".github/workflows/codeql.yml" "$GHAS_COMMENT" "ghas codeql comment"
grep_req ".github/workflows/dependency-review.yml" "vars.GHAS_ENABLED == 'true'" "ghas dependency-review guard"
grep_req ".github/workflows/codeql.yml" "vars.GHAS_ENABLED == 'true'" "ghas codeql guard"

# --- Dependabot (AC1) -----------------------------------------------------------
grep_req ".github/dependabot.yml" 'interval: "weekly"' "dependabot weekly"
grep_req ".github/dependabot.yml" "groups:" "dependabot grouped"
grep_req ".github/dependabot.yml" "open-pull-requests-limit:" "dependabot PR limit"
# no broad auto-merge anywhere
for wf in $WORKFLOWS; do
	f=".github/workflows/$wf.yml"
	[ -f "$REPO_ROOT/$f" ] || continue
	grep_forbid "$f" 'gh pr merge' "$wf no-auto-merge"
	grep_forbid "$f" '--auto' "$wf no-auto-merge"
	grep_forbid "$f" 'enablePullRequestAutoMerge' "$wf no-auto-merge"
done

# --- Maestro flow single-source (AC1; re-pointed Story 2.2, design §E) -------------
# The placeholder title lives ONCE in the externalized strings module
# (apps/mobile/src/strings/en.ts); app code renders it by key, so there is no JSX
# text node to read anymore (the 1.4-era line-wise extractor on app/index.tsx was
# re-pointed here in the same pass as the migration, per R-003). Assert at least one
# 6+ char value from the strings module appears in the flow — the flow stays
# single-sourced from the module, never drifted. Planted-drift arm below proves the
# check still bites when flow and module disagree.
# maestro_flow_sourced <strings-module> <flow-yaml> — rc 0 sourced, 1 drifted.
maestro_flow_sourced() {
	local module="$1" flow="$2" s
	while IFS= read -r s; do
		[ ${#s} -ge 6 ] || continue
		if grep -qF -- "$s" "$flow"; then
			return 0
		fi
	done <<< "$(grep -oE '"[^"]{6,}"' "$module" | sed 's/^"//; s/"$//' | head -20)"
	return 1
}
# 6b TR-3 (loop manual §3 — fail loudly naming the precondition): the strings
# module is this arm's precondition; an absent module records a named failure
# below instead of the arm silently skipping green.
req_file "apps/mobile/src/strings/en.ts" "maestro flow single-source"
if [ -f "$REPO_ROOT/apps/mobile/src/strings/en.ts" ] && [ -f "$REPO_ROOT/.maestro/placeholder-smoke.yaml" ]; then
	if ! maestro_flow_sourced "$REPO_ROOT/apps/mobile/src/strings/en.ts" "$REPO_ROOT/.maestro/placeholder-smoke.yaml"; then
		FAILURES+=("maestro flow: placeholder-smoke.yaml asserts no string found in apps/mobile/src/strings/en.ts (flow not single-sourced from the strings module — Story 2.2 externalized copy)")
	fi
	# Planted-drift arm (Story 2.2 R-003): a flow that lost its module anchor MUST fail.
	DRIFT_FIX="$REPO_ROOT/scripts/tests/fixtures/maestro-flow-drift"
	if [ -f "$DRIFT_FIX/apps/mobile/src/strings/en.ts" ] && [ -f "$DRIFT_FIX/.maestro/placeholder-smoke.yaml" ]; then
		if maestro_flow_sourced "$DRIFT_FIX/apps/mobile/src/strings/en.ts" "$DRIFT_FIX/.maestro/placeholder-smoke.yaml"; then
			FAILURES+=("maestro flow planted-drift arm: drifted fixture PASSED the single-source check — the extractor no longer bites (R-003)")
		fi
	else
		FAILURES+=("maestro flow planted-drift fixture missing under scripts/tests/fixtures/maestro-flow-drift/ (R-003 arm cannot run — fail loudly naming the precondition)")
	fi
fi

# --- image-size allowlist expiry (EC-15): the OSV half auto-expires ------------
grep_req "osv-scanner.toml" 'ignoreUntil = 2026-09-12' "allowlist OSV expiry"
grep_req "osv-scanner.toml" 'GHSA-5p2g-fcmc-qvqq' "allowlist OSV scope"
grep_req "osv-scanner.toml" 'GHSA-w3rx-r6r6-pgpr' "allowlist OSV scope"
grep_req "pnpm-workspace.yaml" 'auditConfig:' "allowlist audit half present"
grep_req "pnpm-workspace.yaml" 'REMOVE 2026-09-12' "allowlist audit half removal marker"

# --- docs/ci-cd.md required sections (AC1/AC4/AC5) -------------------------------
grep_req "docs/ci-cd.md" "pins" "docs pins table"
grep_req "docs/ci-cd.md" "deferred-with-trigger" "docs deferred inventory"
grep_req "docs/ci-cd.md" "tripwire" "docs tripwire contract"
grep_req "docs/ci-cd.md" "EAS" "docs EAS channels record"
grep_req "docs/ci-cd.md" "permissions" "docs permissions model"

summarize "CI/CD workflow structure (AC1/AC4)"
