#!/bin/bash
# One entry point for every handler: the name comes from TRICK_EVENT or TRICK_QUERY.
DIR="$(cd "$(dirname "$0")" && pwd)"
# The live PR list needs Pana's GitHub connector in the host Python environment.
if [[ "$TRICK_QUERY" == open_pulls && -x /opt/mano/system/.venv/bin/python ]]; then
  exec /opt/mano/system/.venv/bin/python "$DIR/../backend/app.py" "$TRICK_QUERY"
fi
exec python3 "$DIR/../backend/app.py" "${TRICK_EVENT:-$TRICK_QUERY}"
