#!/bin/bash
DIR="$(cd "$(dirname "$0")" && pwd)"
exec python3 "$DIR/../backend/app.py" "${TRICK_EVENT:-$TRICK_QUERY}"
