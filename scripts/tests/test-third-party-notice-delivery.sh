#!/usr/bin/env bash
# App-distribution notice freshness: the in-app notice module must be the exact
# canonical THIRD_PARTY_NOTICES.md text. No editing, no temporary state.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
node "$ROOT/scripts/dev/sync-mobile-third-party-notices-module.mjs" --check
