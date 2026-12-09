#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
case "${1:-current}" in
  current|"$ROOT")
    echo "SOURCE-SECURITY: current ordinary/static lane; historical-malformed intentionally unexecuted"
    node --test "$ROOT/scripts/tests/source-security-regression.test.cjs"
    bash "$ROOT/scripts/tests/test-image-size-metro.sh"
    ;;
  --historical-malformed)
    echo "SOURCE-SECURITY: explicit historical-malformed lane requires the pinned 6d9667 graph; not current-source qualification"
    node --test "$ROOT/scripts/tests/source-security-historical-malformed.cjs"
    ;;
  *) echo "Unknown source-security lane" >&2; exit 2 ;;
esac
