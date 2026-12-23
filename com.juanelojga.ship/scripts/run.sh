#!/bin/bash
# One entry point for every handler: the name comes from TRICK_EVENT or TRICK_QUERY.
DIR="$(cd "$(dirname "$0")" && pwd)"
# Listing PRs needs Pana's GitHub connector in the host Python environment.
handler="${TRICK_EVENT:-$TRICK_QUERY}"
if [[ "$handler" == open_pulls && -x /opt/mano/system/.venv/bin/python ]]; then
  exec /opt/mano/system/.venv/bin/python "$DIR/../backend/app.py" "$handler"
fi
exec python3 "$DIR/../backend/app.py" "$handler"
