#!/bin/bash
# Unit and integration tests. Needs only python3 and node 22+ (both on the Pana host).
# Usage: bash tests/run.sh          unit + integration
#        BASE=<url> bash tests/run.sh e2e   end to end with agent-browser
set -e
cd "$(dirname "$0")/.."
if [ "$1" = e2e ]; then
  exec node --test tests/e2e/*.e2e.mjs
fi
PYTHONPATH="backend${PYTHONPATH:+:$PYTHONPATH}" python3 -m unittest discover -s tests/backend
node --test tests/gui/*.test.mjs
