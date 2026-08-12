#!/usr/bin/env bash
# ATDD — Story 1.4 AC1/AC3: network-import ban gate.
# Bans fetch( / new XMLHttpRequest / new WebSocket usages and network-capable
# import specifiers (axios, node-fetch, undici, cross-fetch, got, node:http,
# node:https, node:net, node:dgram, ws) in app code. State-machine tokenizer —
# comments and string literals are NOT violations. Enforces the constitution's
# AD-1 "no network layer" rule per ARCHITECTURE-SPINE (Constitution policy row).
# Gate under test: scripts/gates/check-network-ban.sh
set -uo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
source "$REPO_ROOT/scripts/tests/lib/expect.sh"
GATE="$REPO_ROOT/scripts/gates/check-network-ban.sh"
FIX="$REPO_ROOT/scripts/tests/fixtures"

expect_pass "$GATE" "$REPO_ROOT" "repo: app code carries no network usage"
expect_pass "$GATE" "$FIX/network-ban/clean" "fixture: comments and string literals mentioning banned constructs stay green"

expect_fail_named "$GATE" "$FIX/network-ban/bad" "fetch(" "fixture: global fetch( call named"
expect_fail_named "$GATE" "$FIX/network-ban/bad" "XMLHttpRequest" "fixture: new XMLHttpRequest named"
expect_fail_named "$GATE" "$FIX/network-ban/bad" "WebSocket" "fixture: new WebSocket named"
expect_fail_named "$GATE" "$FIX/network-ban/bad" "axios" "fixture: axios import named"
expect_fail_named "$GATE" "$FIX/network-ban/bad" "node:https" "fixture: node:https import named"
expect_fail_named "$GATE" "$FIX/network-ban/bad" "undici" "fixture: require('undici') named"
expect_fail_named "$GATE" "$FIX/network-ban/bad" "got" "fixture: multi-line 'got' import named"
expect_fail_named "$GATE" "$FIX/network-ban/bad" "node:dgram" "fixture: dynamic import() of banned specifier named (step-6 hardening)"
expect_fail_named "$GATE" "$FIX/network-ban/bad" "plants2.ts" "fixture: second-file fetch( named (BH-1/EC-4 lastIndex regression)"
expect_fail_named "$GATE" "$FIX/network-ban/bad" "plants3.ts" "fixture: template-interpolation body plant named by file (BH-2)"
expect_fail_named "$GATE" "$FIX/network-ban/bad" "https" "fixture: unprefixed core-module import named (EC-5)"
# step-6 hardening non-violations live inside the clean fixture tree itself:
#   clean/apps/mobile/src/network-stub.test.ts  — *.test.* excluded (mock stubs)
#   clean/packages/test-utils/src/fake-server.ts — dev/test tooling excluded

summarize "network-import ban gate (AC1/AC3)"
