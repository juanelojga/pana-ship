#!/bin/bash
# Creates the data folder and applies the database migrations (backend/app.py). Safe to run again.
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"
export TRICK_APP_SUPPORT="${TRICK_APP_SUPPORT:-$HOME/app_support/__ID__}"
python3 "$DIR/backend/app.py" --migrate
