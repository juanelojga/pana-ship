"""Handlers for com.example.svelte-notes. See docs/backend.md for the contract.

The notes handlers below are the scaffold's sample, wired to the sample GUI in ui/:
replace them with your own. pana_trick.py is shared by every trick; do not edit it here.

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
        note_id = conn.execute("INSERT INTO notes(text) VALUES (?)", (text,)).lastrowid
    return {"id": note_id}


@trick.handler("note_removed")
def note_removed() -> Result:
    note_id = trick.payload("id", int)
    with trick.db() as conn:
        removed = conn.execute("DELETE FROM notes WHERE id = ?", (note_id,)).rowcount
    if removed == 0:
        raise Fail("That note no longer exists.")
    return None


@trick.handler("list_notes")
def list_notes() -> Result:
    with trick.db() as conn:
        rows = conn.execute("SELECT id, text FROM notes ORDER BY id").fetchall()
    return {"items": [dict(r) for r in rows]}


# A cheap read-only query that touches the data: a smoke test after each install
# (`curl .../_api/queries/overview`). A convention, not a platform requirement (docs/testing.md §8).
@trick.handler("overview")
def overview() -> Result:
    with trick.db() as conn:
        count = conn.execute("SELECT COUNT(*) FROM notes").fetchone()[0]
    return {"count": count}


# pana:handlers (npm run trick:add inserts new handlers above this line)


if __name__ == "__main__":
    trick.run()
