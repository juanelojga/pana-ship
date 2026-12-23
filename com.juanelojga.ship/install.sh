#!/bin/bash
# Creates the data folder and applies the database migrations (backend/app.py). Safe to run again.
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"
source "$DIR/scripts/support.sh"
python3 "$DIR/backend/app.py" --migrate
