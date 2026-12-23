# A calling trick can pass down its own environment during installation.
# Only touch Ship's folder. Handlers also migrate lazily in their own environment.
export TRICK_APP_SUPPORT="${TRICK_APP_SUPPORT:-$HOME/app_support/com.juanelojga.ship}"
support="${TRICK_APP_SUPPORT%/}"
case "${support##*/}" in
  com.juanelojga.ship|com.juanelojga.ship.beta) ;;
  *.*.*) exit 0 ;;
esac
case "${TRICK_ID:-}" in
  ""|com.juanelojga.ship|com.juanelojga.ship.beta) ;;
  *) exit 0 ;;
esac
