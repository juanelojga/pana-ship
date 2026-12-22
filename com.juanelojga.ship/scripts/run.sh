#!/bin/bash
# One entry point for every handler: the name comes from TRICK_EVENT or TRICK_QUERY.
DIR="$(cd "$(dirname "$0")" && pwd)"
exec python3 "$DIR/../backend/app.py" "${TRICK_EVENT:-$TRICK_QUERY}"
