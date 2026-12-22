#!/bin/bash
# Runs only on an explicit uninstall, never on an update. Pana removes the trick folder but not
# the data, so delete it here (docs/backend.md §4). Backstage's Remove backs it up first.
rm -rf "${TRICK_APP_SUPPORT:-$HOME/app_support/com.example.svelte-notes}"
