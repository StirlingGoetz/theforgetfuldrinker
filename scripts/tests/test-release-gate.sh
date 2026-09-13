#!/usr/bin/env bash
# ATDD — Story 1.4 AC5: release.yml manual-gate machinery (static proof) +
# plan-tier verification record + EAS channels record.
# Ordering is parse-verifiable: exactly one typed-confirmation input, one gate
# step computing the output, publish-shaped steps gated on that output, and
# SBOM (Syft) + provenance (cosign, keyless/OIDC) steps NOT gated (artifacts
# are produced even in dry-run/reject mode; nothing publishes without confirm).
set -uo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$REPO_ROOT"
source "$REPO_ROOT/scripts/tests/lib/expect.sh"

FAILURES=()
source "$REPO_ROOT/scripts/tests/lib/workflow-location.sh"
WORKFLOW_DIR="$(workflow_definitions_dir "$REPO_ROOT")" || FAILURES+=("workflow definition locations are ambiguous")
F="$WORKFLOW_DIR/release.yml"
DOCS="docs/ci-cd.md"

[ -f "$REPO_ROOT/$F" ] || FAILURES+=("release.yml missing")

req() { # <file> <fixed-string> <label>
	[ -f "$REPO_ROOT/$1" ] || return
	grep -qF -- "$2" "$REPO_ROOT/$1" || FAILURES+=("$3: $1 missing: $2")
}
req_re() { # <file> <regex> <label>
	[ -f "$REPO_ROOT/$1" ] || return
	grep -qE -- "$2" "$REPO_ROOT/$1" || FAILURES+=("$3: $1 missing pattern: $2")
}
forbid() { # <file> <regex> <label>
	[ -f "$REPO_ROOT/$1" ] || return
	if grep -nE -- "$2" "$REPO_ROOT/$1" >/dev/null; then
		FAILURES+=("$3: $1 forbidden pattern '$2': $(grep -nE -- "$2" "$REPO_ROOT/$1" | head -2 | cut -c1-160)")
	fi
}

if [ -f "$REPO_ROOT/$F" ]; then
	# dispatch-only triggers — release never fires on push/PR
	req "$F" "workflow_dispatch:" "trigger"
	forbid "$F" '^  push:' "trigger no-push"
	forbid "$F" '^  pull_request:' "trigger no-pull_request"

	# typed confirmation input, required
	req_re "$F" 'inputs:' "confirm input"
	req_re "$F" 'confirm:' "confirm input"
	req_re "$F" 'required: true' "confirm required"

	# exact-literal gate step producing a step output
	req_re "$F" 'id: gate' "gate step"
	req_re "$F" 'RELEASE' "typed confirmation literal"
	req_re "$F" 'steps\.gate\.outputs\.ok' "gate output consumed"

	# SBOM via Syft + provenance via cosign (keyless = OIDC), uploaded as artifacts
	req_re "$F" 'sbom-action|syft' "sbom step"
	req_re "$F" 'cosign' "provenance step"
	req_re "$F" 'actions/upload-artifact' "artifact upload"
	req_re "$F" 'id-token: write' "oidc permission"
	# least privilege: no unconsumed permission grants (provenance is a cosign
	# bundle; if a future step uses gh/artifact attestation it must re-declare)
	forbid "$F" 'attestations: write' "no unconsumed attestation permission"
	# expression-injection hardening: input reaches run: only via env (shell compare)
	req "$F" 'CONFIRM: ${{ inputs.confirm }}' "env-indirect confirm"
	forbid "$F" '\[ "\$\{\{ inputs.confirm \}\}" = ' "no raw inputs interpolation in run"
	req "$F" '[ "$CONFIRM" = "RELEASE" ]' "shell-literal compare"
	req "$F" 'bash scripts/gates/check-cold-start-budget.sh "$PWD"' "development evidence check"
	req "$F" 'bash scripts/gates/check-cold-start-budget.sh --release "$PWD"' "ARM release qualification"

	# artifact-producing steps are NOT gated on confirmation; publish-shaped
	# steps ARE — assert by step-block scan (blocks start at '- name:')
	node - "$REPO_ROOT/$F" <<'EOF' || FAILURES+=("release gate ordering: publish-shaped steps ungated or artifact steps gated (step-block scan)")
const fs = require("node:fs");
const src = fs.readFileSync(process.argv[2], "utf8");
const blocks = src.split(/^\s*- name: /m).slice(1).map((b) => "- name: " + b);
// EC-13: every step MUST be named — step entries never collapse into a
// previous block, and no unnamed step escapes classification.
const stepEntries = src.match(/^\s{6}- (name:|uses:|run:)/gm) || [];
const unnamed = stepEntries.filter((e) => !/^\s{6}- name:/.test(e));
let bad = unnamed.length;
for (const b of blocks) {
	const name = b.split("\n")[0].toLowerCase();
	const gated = /if:\s*[^\n]*steps\.gate\.outputs\.ok\s*==\s*'true'/.test(b);
	const isPublish = /publish/.test(name) || /\bid:\s*publish\b/.test(b) || /release-publish-boundary/.test(b) || /\b(?:eas|npm)\s+(?:submit|update|publish)\b|\bgh\s+release\b|\bdocker\s+push\b/i.test(b);
	const isArtifact = /sbom|provenance|attest|upload/.test(name);
	if (isPublish && !gated) bad++;
	if (isArtifact && gated) bad++;
}
process.exit(bad === 0 ? 0 : 1);
EOF

	# Development evidence is checked in dry-run mode. Representative ARM qualification is gated on
	# exact confirmation and must complete before every publish-shaped step.
	node - "$REPO_ROOT/$F" <<'EOF' || FAILURES+=("release qualification ordering: development evidence or ARM qualification is missing/mis-gated, or publishing can precede qualification")
const fs = require("node:fs");
const src = fs.readFileSync(process.argv[2], "utf8");
const blocks = src.split(/^\s*- name: /m).slice(1).map((b) => "- name: " + b);
const manualIndex = blocks.findIndex((b) => /^- name: Manual gate \(typed confirmation\)/m.test(b));
const nodeIndex = blocks.findIndex((b) => /^- name: Set up Node 24/m.test(b));
const developmentIndex = blocks.findIndex((b) => /^- name: Cold-start development evidence integrity/m.test(b));
const qualificationIndex = blocks.findIndex((b) => /^- name: Cold-start representative ARM release qualification/m.test(b));
const development = blocks[developmentIndex] || "";
const qualification = blocks[qualificationIndex] || "";
let bad = manualIndex < 0 || nodeIndex < 0 || developmentIndex < 0 || qualificationIndex < 0;
if (!(manualIndex < qualificationIndex && nodeIndex < developmentIndex && developmentIndex < qualificationIndex)) bad = true;
if (/if:\s*[^\n]*steps\.gate\.outputs\.ok/.test(development)) bad = true;
if (!/if:\s*[^\n]*steps\.gate\.outputs\.ok\s*==\s*'true'/.test(qualification)) bad = true;
if (!/check-cold-start-budget\.sh --release "\$PWD"/.test(qualification)) bad = true;
for (let i = 0; i < blocks.length; i++) {
	if ((/^- name: .*publish/i.test(blocks[i]) || /\bid:\s*publish\b/.test(blocks[i]) || /release-publish-boundary/.test(blocks[i])) && i <= qualificationIndex) bad = true;
}
process.exit(bad ? 1 : 0);
EOF
fi

# plan-tier verification record + EAS channels record (AC5)
req "$DOCS" "plan-tier verification" "plan-tier record"
req "$DOCS" "environment" "environment record"
req "$DOCS" "workflow_dispatch" "compensating control record"
req "$DOCS" "channel" "eas channel record"
req "$DOCS" "runtime-version" "eas runtime-version record"
[ -f "$REPO_ROOT/apps/mobile/eas.json" ] || FAILURES+=("eas.json missing")
if [ -f "$REPO_ROOT/apps/mobile/eas.json" ]; then
	node -e '
const cfg = require(process.argv[1]);
const builds = cfg.build || {};
const missing = Object.entries(builds).filter(([, v]) => !v.channel).map(([k]) => k);
if (Object.keys(builds).length === 0) { console.error("eas.json has no build profiles"); process.exit(1); }
if (missing.length) { console.error("profiles missing channel: " + missing.join(",")); process.exit(1); }
' "$REPO_ROOT/apps/mobile/eas.json" || FAILURES+=("eas.json build profiles must each carry a channel")
fi

summarize "release gate machinery (AC5)"
