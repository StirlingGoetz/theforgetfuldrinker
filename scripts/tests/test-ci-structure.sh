#!/usr/bin/env bash
# ATDD — Story 1.4 AC1/AC4: CI/CD workflow set static structure.
# Asserts the .github/ workflow inventory, full-SHA action pinning, read-only
# GITHUB_TOKEN default, no pull_request_target, no long-lived secret usage,
# GHAS gate-off comments/guards on dependency-review.yml + codeql.yml,
# Dependabot config shape, Maestro placeholder flow single-sourced from the
# app source, and docs/ci-cd.md required sections.
# Harness: bash + scripts/tests/lib/expect.sh (FAILURES accumulate; red reports every arm).
set -uo pipefail

HARNESS_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
REPO_ROOT="${1:-$HARNESS_ROOT}"
cd "$REPO_ROOT"
source "$HARNESS_ROOT/scripts/tests/lib/expect.sh"
source "$HARNESS_ROOT/scripts/tests/lib/workflow-location.sh"
WORKFLOW_DIR="$(workflow_definitions_dir "$REPO_ROOT")" || { echo "FAIL [CI/CD static structure]: workflow definition locations are ambiguous" >&2; exit 1; }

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
req_dir "$WORKFLOW_DIR" "inventory"
for wf in $WORKFLOWS; do
	req_file "$WORKFLOW_DIR/$wf.yml" "inventory"
done
req_file ".github/dependabot.yml" "inventory"
# Story 2.4 TD-5 re-point (baseline-green → edit → re-red): the inventory now requires
# the AC3 REAL flow .maestro/shell-smoke.yaml (DELETED-by-DEV placeholder-smoke.yaml
# is no longer inventoried — an in-place swap would keep it in the real-flow count and
# TRIP the tripwire). At ATDD the real flow is absent (DEV's step-5 artifact) ⇒ this is
# a named inventory red, not a skip.
req_file ".maestro/shell-smoke.yaml" "inventory"
req_file "apps/mobile/eas.json" "inventory"
req_file "docs/ci-cd.md" "inventory"

# --- Supply-chain posture per workflow (AC1) -----------------------------------
for wf in $WORKFLOWS; do
	f="$WORKFLOW_DIR/$wf.yml"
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
grep_req "$WORKFLOW_DIR/ci.yml" "pnpm-lock.yaml drift" "ci lockfile-drift diagnostic"
grep_req "$WORKFLOW_DIR/ci.yml" "check-no-secrets.sh" "ci no-secret sweep wiring"
grep_req "$WORKFLOW_DIR/ci.yml" "check-network-ban.sh" "ci network-ban wiring"
grep_req "$WORKFLOW_DIR/ci.yml" "fetch-depth: 0" "ci full-history checkout for sweep"
grep_req "$WORKFLOW_DIR/ci.yml" "pnpm audit" "ci audit job"
grep_req_re "$WORKFLOW_DIR/ci.yml" 'osv-scanner' "ci osv job"
grep_req_re "$WORKFLOW_DIR/ci.yml" 'semgrep' "ci semgrep job"
# Story 2.6 (D-26-2) — ATDD re-anchor M1 (design §H, test-design-story-2-6.md): the 1.4
# Maestro tripwire is RETIRED by this story. Post-retirement ci.yml must carry NO textual
# mention of the deleted harness filename ANYWHERE — including comments (grep_forbid strips
# only trailing space-anchored comments; a full-line comment would false-fire, so Task 6's
# diff must not add one). RED on the PRE-retirement tree at step-4 baseline (the step is
# still wired); GREEN from Task 6 onward — any red after Task 6 = finding with attribution,
# never accepted drift (design Coverage Plan M1 exit condition).
grep_forbid "$WORKFLOW_DIR/ci.yml" 'check-maestro-tripwire\.sh' "ci tripwire RETIRED"
# POSITIVE haystack guard (§H): the gates job still carries its other named gates — the
# tripwire's absence is by design, not an emptied file (absence asserted BY DESIGN).
# Re-anchored at step 4 from §H's proposed token "check-skeleton-shape.sh": ci.yml's Hygiene
# gate loop references gates WITHOUT extension (`for g in check-skeleton-shape …`), so the
# literal ".sh" form occurs nowhere — same pin semantics (Hygiene job intact), recorded in the
# ATDD checklist deviation register.
grep_req "$WORKFLOW_DIR/ci.yml" "check-skeleton-shape" "ci tripwire RETIRED (haystack: Hygiene gates intact)"
grep_req_re "$WORKFLOW_DIR/ci.yml" 'node-version(-file)?:' "ci node pin"

# Local smoke uses the assigned host AVD, while scheduled/manual CI continues
# to invoke its self-owned emulator lifecycle directly. Keep the workflow out
# of the local selector so these ownership policies cannot collapse together.
grep_req_re "$WORKFLOW_DIR/mobile-e2e.yml" '^[[:space:]]*run:[[:space:]]+bash scripts/e2e/run-android-smoke\.sh([[:space:]]|$)' "mobile-e2e CI-owned smoke runner"
grep_forbid "$WORKFLOW_DIR/mobile-e2e.yml" 'scripts/dev/test-e2e\.sh([[:space:]]|$)' "mobile-e2e local-wrapper isolation"
grep_req "scripts/dev/test-e2e.sh" 'RUNNER=(bash "$REPO_ROOT/scripts/e2e/run-android-smoke.sh")' "explicit android-smoke CI runner"
grep_req "scripts/dev/test-e2e.sh" 'RUNNER=(bash "$REPO_ROOT/scripts/e2e/run-shell-cold-start-arms.sh" --smoke-only)' "local host-safe smoke runner"

# --- GHAS gate-off (AC4) --------------------------------------------------------
GHAS_COMMENT="GHAS-gated on GitHub Free private repos — deferred-with-trigger, activate on repo going public; compensated by OSV-Scanner/pnpm audit/Semgrep CE meanwhile"
grep_req "$WORKFLOW_DIR/dependency-review.yml" "$GHAS_COMMENT" "ghas dependency-review comment"
grep_req "$WORKFLOW_DIR/codeql.yml" "$GHAS_COMMENT" "ghas codeql comment"
grep_req "$WORKFLOW_DIR/dependency-review.yml" "vars.GHAS_ENABLED == 'true'" "ghas dependency-review guard"
grep_req "$WORKFLOW_DIR/codeql.yml" "vars.GHAS_ENABLED == 'true'" "ghas codeql guard"

# --- Dependabot (AC1) -----------------------------------------------------------
grep_req ".github/dependabot.yml" 'interval: "weekly"' "dependabot weekly"
grep_req ".github/dependabot.yml" "groups:" "dependabot grouped"
grep_req ".github/dependabot.yml" "open-pull-requests-limit:" "dependabot PR limit"
# no broad auto-merge anywhere
for wf in $WORKFLOWS; do
	f="$WORKFLOW_DIR/$wf.yml"
	[ -f "$REPO_ROOT/$f" ] || continue
	grep_forbid "$f" 'gh pr merge' "$wf no-auto-merge"
	grep_forbid "$f" '--auto' "$wf no-auto-merge"
	grep_forbid "$f" 'enablePullRequestAutoMerge' "$wf no-auto-merge"
done

# --- Maestro flow single-source (re-pointed Story 2.2, design §E; REWORKED Story 2.4
# --- §J/TD-6 per-string key-anchored, 2.2 handoff BH-13/EC-5) -------------------------
# THE FLOW COPY IS ANCHORED TO THE strings MODULE. 2.2's DEFECT (design R-001, both
# directions) was a MODULE-anchored "any value" check: it walked the module's values
# (any one >=6-char value appearing in the flow = pass, capped at head -20) — so a flow
# could pin ONE coincidental value while the other asserted strings drifted undetected
# (false-green), and a matching value past row 20 false-RED'd. This rework INVERTS the
# anchor to the FLOW: parse the flow's ASSERTED string values; a module's key=>value
# table holds the source of truth. PASS iff the flow asserts >= 1 string (else a vacuous
# flow is a named RED, never a pass) AND EVERY asserted value resolves to >= 1 module
# KEY (per-string, key-anchored: the resolved value's KEY NAME is printed, so the anchor
# is provably the key, not an anonymous value). FAIL names EVERY drifted value IN FULL
# (2.3 F-6b-2 lesson: a naming cap must never un-name a fired value). ALL module values
# are walked — the head -20 truncation is DELETED (the anti-truncation fixture below
# pins the removed defect dead).
# maestro_flow_sourced <strings-module> <flow-yaml> — rc 0 single-sourced, 1 drifted.
maestro_flow_sourced() {
	local module="$1" flow="$2"
	local asserted n_asserted table n_values checked resolved resolved_keys v key drifted
	# (1) the flow's asserted user-facing VALUES (assertVisible / assertNotVisible literals).
	# EC-4 shutter (step-7 finding, 2.2 comment-span class shut at the LINE level):
	# whole-line YAML comments (a leading #, leading whitespace allowed) are filtered
	# BEFORE the assert scan — the prefix-substring grep matches inside comment text,
	# so a FUTURE flow comment carrying the literal token (e.g. "# note:
	# assertVisible: \"some copied string\" must stay sourced") would otherwise
	# contribute an unresolvable asserted value and false-drift a fully-sourced flow.
	# The planted-comment fixture arm below pins the shutter dead (must stay GREEN).
	asserted=$(grep -vE '^[[:space:]]*#' "$flow" 2>/dev/null \
		| grep -Eo '(assertVisible|assertNotVisible):.*' \
		| sed -E 's/^(assertVisible|assertNotVisible):[[:space:]]*//; s/[[:space:]]+$//' \
		| sed -E 's/^"(.*)"$/\1/')
	n_asserted=$(printf '%s\n' "$asserted" | grep -c .)
	if [ "$n_asserted" -eq 0 ]; then
		printf '    maestro flow: %s asserts ZERO user-facing strings — a flow that checks no copy is a vacuous pass, named (never green)\n' "$flow" >&2
		return 1
	fi
	# (2) the module key=>value table — EVERY value walked (the head -20 is gone).
	table=$(awk 'match($0, /"[^"]*"/) {
			key=$0; gsub(/^[[:space:]]*/, "", key); sub(/:.*$/, "", key)
			if (key ~ /^[A-Za-z_][A-Za-z0-9_]*$/) print key "\t" substr($0, RSTART+1, RLENGTH-2)
		}' "$module")
	n_values=$(printf '%s\n' "$table" | grep -c .)
	# (3) per-string: EVERY asserted value must resolve to >= 1 module key (the anchor).
	checked=0; resolved=0; resolved_keys=""
	while IFS= read -r v; do
		[ -n "$v" ] || continue
		checked=$((checked+1))
		key=$(printf '%s\n' "$table" | awk -F'\t' -v want="$v" '$2==want {print $1; exit}')
		if [ -n "$key" ]; then
			resolved=$((resolved+1)); resolved_keys="${resolved_keys}${resolved_keys:+, }$key"
		else
			printf '    maestro flow DRIFT (%s): asserted value not sourced from any module key: "%s"\n' "$flow" "$v" >&2
		fi
	done <<< "$asserted"
	drifted=$((checked - resolved))
	if [ "$drifted" -gt 0 ]; then
		printf '    maestro flow: %d asserted, %d resolved to module keys, %d DRIFTED (named above) — not single-sourced\n' "$checked" "$resolved" "$drifted" >&2
		return 1
	fi
	printf '    maestro flow: OK — %d/%d asserted value(s) all resolve to module keys%s; module values walked: %d (per-string key-anchored, TD-6; head -20 removed)\n' \
		"$resolved" "$checked" "${resolved_keys:+ [$resolved_keys]}" "$n_values"
	return 0
}
# 6b TR-3 (loop manual §3 — fail loudly naming the precondition): the strings module is
# this arm's precondition; req_file names it if absent instead of the arm skipping green.
req_file "apps/mobile/src/strings/en.ts" "maestro flow single-source"
if [ -f "$REPO_ROOT/apps/mobile/src/strings/en.ts" ]; then
	# TD-5 re-point: the live single-source arm runs against the AC3 REAL flow
	# (.maestro/shell-smoke.yaml — DEV's step-5 artifact). An absent flow = the NAMED
	# ATDD red (honest, never skip-green); a present-but-drifted flow = the bite.
	if [ -f "$REPO_ROOT/.maestro/shell-smoke.yaml" ]; then
		if ! maestro_flow_sourced "$REPO_ROOT/apps/mobile/src/strings/en.ts" "$REPO_ROOT/.maestro/shell-smoke.yaml"; then
			FAILURES+=("maestro flow single-source: the live .maestro/shell-smoke.yaml is NOT single-sourced from apps/mobile/src/strings/en.ts (an asserted value does not resolve to a module key)")
		fi
	else
		FAILURES+=("maestro flow single-source (M4): .maestro/shell-smoke.yaml ABSENT — the AC3 real flow is DEV's step-5 artifact; the named precondition red at ATDD (never skip-green)")
	fi
	# --- The reworked-extractor FIXTURE TRIAD + THE EC-4 SHUTTER ARM (self-contained;
	# --- ALWAYS runnable — no device, no live flow needed). Each fixture is a flow +
	# --- module PAIR under scripts/tests/fixtures/; the arms assert the reworked
	# --- per-string extractor behaves correctly on all (design R-001, the honesty
	# --- control):
	#   legal     : matching pair                 => extractor PASSES  (anti-FALSE-RED)
	#   drift     : one asserted value drifted    => extractor MUST BITE, naming it in full
	#   trunc     : >=25-value module, last-value-only flow => extractor PASSES
	#               (the removed head -20 would have false-red'd — anti-rot, pins the
	#               deleted defect dead)
	#   comment   : a flow whose COMMENT LINE carries the literal assert token with an
	#               unsourced value => extractor MUST PASS (step-7 EC-4: an assert
	#               token in a whole-line comment is NOT an asserted value; if the
	#               line-level filter regresses, the planted value false-drifts the
	#               fully-sourced flow — the 2.2 comment-span defect class, pinned
	#               dead at the line level)
	LF="$REPO_ROOT/scripts/tests/fixtures/maestro-flow-legal"
	DF="$REPO_ROOT/scripts/tests/fixtures/maestro-flow-drift"
	TF="$REPO_ROOT/scripts/tests/fixtures/maestro-flow-trunc"
	if [ -f "$LF/apps/mobile/src/strings/en.ts" ] && [ -f "$LF/.maestro/shell-smoke.yaml" ]; then
		if ! maestro_flow_sourced "$LF/apps/mobile/src/strings/en.ts" "$LF/.maestro/shell-smoke.yaml"; then
			FAILURES+=("maestro flow legal-pair fixture: a MATCHING pair FAILED the single-source check — the reworked extractor false-REDs (R-001 anti-false-red defect)")
		fi
	else
		FAILURES+=("maestro-flow-legal fixture missing under scripts/tests/fixtures/ (the anti-false-red arm cannot run — fail loudly naming the precondition)")
	fi
	if [ -f "$DF/apps/mobile/src/strings/en.ts" ] && [ -f "$DF/.maestro/shell-smoke.yaml" ]; then
		if maestro_flow_sourced "$DF/apps/mobile/src/strings/en.ts" "$DF/.maestro/shell-smoke.yaml"; then
			FAILURES+=("maestro flow planted-drift fixture: a DRIFTED pair PASSED — the reworked extractor no longer bites (R-001)")
		fi
	else
		FAILURES+=("maestro-flow-drift fixture missing under scripts/tests/fixtures/ (R-001 arm cannot run — fail loudly naming the precondition)")
	fi
	if [ -f "$TF/apps/mobile/src/strings/en.ts" ] && [ -f "$TF/.maestro/shell-smoke.yaml" ]; then
		if ! maestro_flow_sourced "$TF/apps/mobile/src/strings/en.ts" "$TF/.maestro/shell-smoke.yaml"; then
			FAILURES+=("maestro-flow-trunc fixture (anti-truncation): FAILED — the removed head -20 module truncation is back (R-001 anti-rot; the last value must still resolve)")
		fi
	else
		FAILURES+=("maestro-flow-trunc fixture missing under scripts/tests/fixtures/ (anti-rot arm cannot run — fail loudly naming the precondition)")
	fi
	# --- The EC-4 COMMENT-SHUTTER arm (step-7): a flow whose FULL-LINE COMMENTS carry
	# --- the literal assert token with unsourced bait values MUST stay GREEN — the
	# --- line-level filter is the shutter; if it regresses, the bait becomes an
	# --- unresolvable asserted value and the extractor false-drifts the fully-sourced
	# --- flow (the 2.2 comment-span class back).
	CF="$REPO_ROOT/scripts/tests/fixtures/maestro-flow-comment"
	if [ -f "$CF/apps/mobile/src/strings/en.ts" ] && [ -f "$CF/.maestro/shell-smoke.yaml" ]; then
		if ! maestro_flow_sourced "$CF/apps/mobile/src/strings/en.ts" "$CF/.maestro/shell-smoke.yaml"; then
			FAILURES+=("maestro-flow-comment fixture (EC-4 comment-line shutter): the planted assert token in a flow COMMENT false-drifted the fully-sourced flow — the line-level comment filter is off (the 2.2 comment-span defect class is back)")
		fi
	else
		FAILURES+=("maestro-flow-comment fixture missing under scripts/tests/fixtures/ (the EC-4 shutter arm cannot run — fail loudly naming the precondition)")
	fi
fi

# --- image-size upstream replacement: no expired mitigation preconditions ------
req_file "security/dependency-change-image-size-20261208.json" "image-size source receipt"
grep_req "pnpm-workspace.yaml" '"metro@0.84.4>image-size": 2.0.3' "exact fixed image-size requester"
grep_req "pnpm-workspace.yaml" 'metro@0.84.4: patches/metro-0.84.4.patch' "Metro byte-call compatibility patch"
grep_req "pnpm-lock.yaml" '  image-size@2.0.3:' "fixed image-size package tuple"
grep_forbid "pnpm-lock.yaml" '^  image-size@1\.2\.1[:(]' "retired image-size graph"
grep_forbid "osv-scanner.toml" 'GHSA-(5p2g-fcmc-qvqq|w3rx-r6r6-pgpr)' "retired image-size OSV ignores"
grep_forbid "pnpm-workspace.yaml" 'GHSA-(5p2g-fcmc-qvqq|w3rx-r6r6-pgpr)' "retired image-size pnpm ignores"
grep_req "scripts/tests/test-source-security.sh" 'source-security-regression.test.cjs' "mandatory current source-security wiring"
grep_req "scripts/tests/test-source-security.sh" 'test-image-size-metro.sh' "mandatory ordinary Metro compatibility wiring"

# --- docs/ci-cd.md required sections (AC1/AC4/AC5) -------------------------------
grep_req "docs/ci-cd.md" "pins" "docs pins table"
grep_req "docs/ci-cd.md" "deferred-with-trigger" "docs deferred inventory"
# Story 2.6 (D-26-2) — ATDD re-anchor M1 (design §H): the section header is RETAINED in
# place ("## Maestro tripwire" replaced-in-place, not deleted); its first content line
# becomes a status line carrying BOTH pinned tokens RETIRED + Story 2.6 on ONE line
# (proposed seed: "Status: RETIRED — Story 2.6 retired the tripwire …"; the sentence tail
# is DEV-final at Task 6, the two tokens + Status prefix are the pin). Compound design of
# record: whole-file grep cannot scope to a region, and bare "tripwire" occurs in ratified
# HISTORICAL records that stay byte-stable (DR governance line; inventory row L13) — only
# the RETIRED-marker token is unique to the retirement event. RED at step-4 baseline
# (RETIRED count verified 0); GREEN from Task 6 onward.
grep_req "docs/ci-cd.md" "## Maestro tripwire" "docs tripwire section header retained in place"
grep_req_re "docs/ci-cd.md" 'Status:[[:space:]]*RETIRED[^\n]*Story 2\.6' "docs tripwire RETIRED marker (compound §H pin — both tokens on one status line)"
grep_req "docs/ci-cd.md" "EAS" "docs EAS channels record"
grep_req "docs/ci-cd.md" "permissions" "docs permissions model"

summarize "CI/CD workflow structure (AC1/AC4)"
