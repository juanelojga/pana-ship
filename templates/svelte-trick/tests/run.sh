#!/bin/bash
# Backend tests. Need only python3 (on the Pana host too).
# GUI tests run from the repo root: npm run trick:test -- <trick folder>
set -e
cd "$(dirname "$0")/.."
PYTHONPATH="backend${PYTHONPATH:+:$PYTHONPATH}" python3 -m unittest discover -s tests/backend -v
