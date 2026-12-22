"""Handlers for com.example.notes. See docs/backend.md for the contract.

Try it: TRICK_APP_SUPPORT=/tmp/t TRICK_PAYLOAD_TEXT='"hi"' python3 backend/app.py note_added
"""

from pana_trick import Fail, Result, Trick

# The database schema, one step per entry. Only ever append: never edit a step that shipped.
MIGRATIONS = [
    # IF NOT EXISTS: installs from before migrations already have this table, at version 0.
    "CREATE TABLE IF NOT EXISTS notes(id INTEGER PRIMARY KEY, text TEXT NOT NULL)",
]

trick = Trick(MIGRATIONS)


@trick.handler("note_added")
def note_added() -> Result:
    text = trick.payload("text").strip()
    if not text:
        raise Fail("A note needs some text.")
    with trick.db() as conn:
        conn.execute("INSERT INTO notes(text) VALUES (?)", (text,))
    return None


@trick.handler("list_notes")
def list_notes() -> Result:
    with trick.db() as conn:
        rows = conn.execute("SELECT id, text FROM notes ORDER BY id").fetchall()
    return {"items": [dict(r) for r in rows]}


if __name__ == "__main__":
    trick.run()
