#!/bin/bash
set -euo pipefail

# Install Node dependencies so build/lint/tests work in Claude Code on the web.
# Runs only in the remote (web) environment; local sessions skip it.
if [ "${CLAUDE_CODE_REMOTE:-}" != "true" ]; then
  exit 0
fi

cd "${CLAUDE_PROJECT_DIR:-.}"

# Idempotent and cache-friendly: npm install (not npm ci) reuses cached state.
npm install
