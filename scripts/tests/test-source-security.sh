#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
case "${1:-current}" in
  current|"$ROOT")
    echo "SOURCE-SECURITY: current ordinary/frozen-source/structural lane; malformed-input behavioral proof deferred"
    node --test "$ROOT/scripts/tests/source-security-regression.test.cjs"
    bash "$ROOT/scripts/tests/test-image-size-metro.sh"
    ;;
  --historical-malformed)
    echo "SOURCE-SECURITY: historical bodies remain at immutable Git baseline 6d9667; execution is not authorized by this wrapper" >&2
    exit 2
    ;;
  *) echo "Unknown source-security lane" >&2; exit 2 ;;
esac
