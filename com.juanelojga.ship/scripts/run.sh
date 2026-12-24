#!/bin/bash
# One entry point for every handler: the name comes from TRICK_EVENT or TRICK_QUERY.
DIR="$(cd "$(dirname "$0")" && pwd)"
# Live PR actions need Pana's GitHub connector in the host Python environment.
handler="${TRICK_EVENT:-$TRICK_QUERY}"
if [[ ( "$handler" == review_estimate || "$handler" == review_preflight || "$handler" == publication_decided || "$handler" == open_pulls || "$handler" == pr_squash_merged || "$handler" == paco_conflict_draft || "$handler" == paco_conflict_confirmed || "$handler" == paco_request_prepared || "$handler" == paco_request_confirmed || "$handler" == paco_send_requested || "$handler" == paco_send_claimed ) && -x /opt/mano/system/.venv/bin/python ]]; then
  exec /opt/mano/system/.venv/bin/python "$DIR/../backend/app.py" "$handler"
fi
exec python3 "$DIR/../backend/app.py" "$handler"
