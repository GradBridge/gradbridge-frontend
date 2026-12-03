#!/usr/bin/env bash
# Fail-fast gate used before every commit: typecheck, lint, tests, build.
set -euo pipefail
npm run typecheck --silent
npm run lint --silent
npx vitest run --reporter=dot 2>&1 | tail -n 8
npm run build --silent >/dev/null
echo "ALL CHECKS PASSED"
