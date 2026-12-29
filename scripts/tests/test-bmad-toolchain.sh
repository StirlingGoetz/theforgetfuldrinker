#!/usr/bin/env bash
# The Python shipped with the pinned Loop tool provides the reviewed PyYAML.
set -euo pipefail
cd "$(dirname "$0")/../.."
exec /opt/uv-tools/bmad-loop/bin/python -I -B scripts/tests/bmad-toolchain.py
