# Building a trick backend

The [getting-started guide](getting-started.md) covers a trick's GUI. This page covers its **backend**: the handlers that store data and do work, which both the GUI and the agent (Pana) call.

**Sources.** The trick platform docs (`tricks.md`, the Trick Builder guide) are private. Everything below comes from Pana's own reading of those docs, of the server code that runs handlers and of the trick validator (asked on staging, Dec 5 2026), plus a read-only command run on the staging host the same day. Each claim carries a tag:

| Tag | Meaning |
| --- | --- |
| **DOC** | Written in the Trick Builder guide |
| **CODE** | Read in the server code that runs tricks or in the validator |
| **HOST** | Checked by running a command on the staging host (Dec 5 2026). Other Pana instances may differ. |
| **INF** | Inferred from code or from real installed tricks; not confirmed |

Nothing on this page has been run end to end yet. [Open questions](#open-questions) lists what to test first.

## How it fits together

```
 GUI (iframe)                          Pana (agent, from chat)
 trick.query('list_notes', {...})      reads SKILL.md, calls the same endpoints
 trick.sendEvent('note_added', {...})
        │                                     │
        ▼                                     ▼
 GET  /tricks/<id>/_api/queries/<name>?k=v    POST /tricks/<id>/_api/events/<name>  (JSON body)
        │
        ▼
 Pana server: validates params/payload against manifest.json,
 sets TRICK_* env vars, runs `bash <handler>` in the trick folder (30 s max)
        │
        ▼
 handler prints JSON on stdout, exits 0  ──►  returned verbatim as HTTP 200
```

- A **query** reads. Params come from the URL. [CODE]
- An **event** changes something. Its payload is a JSON body, checked against the event's schema. After a successful event, open GUIs are told to query again. [CODE]
- The GUI and chat use the same path, so they never disagree. The starter GUI makes every change through an event for this reason.

## 1. Manifest fields

`id` (equal to the folder name), `name` and `version` are required [CODE]. A backend adds:

| Field | Shape | Notes |
| --- | --- | --- |
| `events.<name>` | `{ "schema": { "<field>": "<type>" }, "handler": "<relative path>" }` | Every schema key is required; extra keys are ignored. [CODE] |
| `queries.<name>` | `{ "params": { ... }, "handler": "<relative path>", "returns": "object" \| "array" }` | `returns` is descriptive only, not enforced. [CODE] |
| `app_support_dir` | string | Name of the data folder. Defaults to the trick id. [CODE] |
| `links` | `{ "<param>": "what it is, from <query>" }` | Deep-link params the GUI reads. The validator fails if the GUI reads one not declared here. [DOC + CODE] |

**Types:** `string`, `integer`, `number`, `boolean`. A boolean is not an integer. Unknown types are skipped without an error, so a typo silently turns validation off for that field. [CODE]

**Query params are always strings** because they come from the URL, so a param declared `integer` fails. Declare query params as `string` (or use `{}`) and convert in the handler. [INF from CODE]

```json
{
  "id": "com.example.notes",
  "name": "Notes",
  "version": "0.1.0",
  "icon": "hugeicons:note",
  "app_support_dir": "com.example.notes",
  "events": {
    "note_added":   { "schema": { "text": "string" }, "handler": "scripts/on_note_added.sh" },
    "note_removed": { "schema": { "id": "integer" },  "handler": "scripts/on_note_removed.sh" }
  },
  "queries": {
    "list_notes": { "params": {}, "handler": "scripts/query_list_notes.sh", "returns": "array" },
    "get_note":   { "params": { "id": "string" }, "handler": "scripts/query_get_note.sh", "returns": "object" }
  }
}
```

## 2. Handlers: the contract

| | |
| --- | --- |
| **Invocation** | `bash <handler>`. Always bash. [CODE] |
| **Working directory** | The trick folder. [CODE] |
| **Input** | No stdin, no arguments. Everything arrives as environment variables. [CODE] |
| **Event payload** | `TRICK_PAYLOAD_<KEY>` (key uppercased), **JSON-encoded**: a string keeps its quotes (`"hello"`), so parse it. [CODE] |
| **Query params** | `TRICK_PARAM_<KEY>`, raw strings. Declare them `string` in the schema: an `integer` param likely fails validation ([testing](testing.md#4-test-handlers-through-the-server)). [CODE + INF] |
| **Other env** | `TRICK_ID`, `TRICK_EVENT` or `TRICK_QUERY`, `TRICK_APP_SUPPORT` (data folder), `TRICK_CALLER_ROLE` (`owner` or `guest`). The full server environment is inherited too. [CODE] |
| **Guests of a shared trick** | Also `TRICK_CALLER_ID`, `TRICK_CALLER_EMAIL`, `TRICK_CALLER_PERMISSION`, set by the server from a signed token, so the guest cannot fake them. Agent and GUI calls look the same. [CODE] |
| **Output** | Valid JSON on stdout and exit 0, returned verbatim with HTTP 200. Non-zero exit or invalid JSON gives HTTP 500 with a generic error; stderr goes to the server log only. [CODE] |
| **Timeout** | 30 s, then the handler is killed and the caller gets 504. [CODE] |
| **Size** | About 2 MiB for the whole environment; larger payloads get "payload too large". [CODE] |
| **Permissions** | Every handler, `install.sh` and `uninstall.sh` must exist and be executable. [CODE] |

Return `{"ok": true, ...}` / `{"ok": false, "error": "..."}`: the starter GUI checks `r.ok` and shows `r.error`.

## 3. Languages: what you can use

### What is on the host

| | |
| --- | --- |
| **OS / CPU** | Ubuntu 24.04.4 LTS, `x86_64`, glibc 2.39, 2 cores, about 3.8 GB RAM [HOST] |
| **Installed** | `python3` 3.12.3 (its `sqlite3` module links SQLite 3.45.1), `node` (version not checked), `jq`, the `sqlite3` CLI [HOST] |
| **Missing** | `pip3`, `uv`, `cargo`, `rustc`, `go`, `bun`, `deno`, `wasmtime` [HOST] |

### Choosing a language

Because the server runs `bash <handler>`, **the handler file itself must be a bash script**. A Python file, a Node file or a compiled binary set directly as `handler` fails. Any language works behind a one-line bash wrapper that `exec`s it. [CODE + INF]

```bash
#!/bin/bash
DIR="$(cd "$(dirname "$0")" && pwd)"
exec "$DIR/../bin/notes" "$TRICK_EVENT$TRICK_QUERY"   # or: exec python3 "$DIR/app.py"
```

| Language | Works? | How | What to check |
| --- | --- | --- | --- |
| **Bash** | Yes [CODE] | The handler is the script. | `jq` and the `sqlite3` CLI are installed [HOST]. Fine for glue; building SQL strings from input in bash invites injection, so avoid it for real logic. |
| **Python 3** | Yes, the common choice [INF: real tricks such as meeting-todos and claude-login do this] | Wrapper `exec python3 app.py`, or a heredoc as in the example below. `sqlite3` and `json` are in the standard library. | Python 3.12 with SQLite 3.45 [HOST]. Standard library only: there is no `pip3` or `uv` on the host [HOST], so third-party packages are impractical. |
| **Node.js** | Yes [HOST: `node` is installed] | Wrapper `exec node app.mjs`. | Version not checked: built-in `node:sqlite` needs Node 22.5+. No npm packages unless you vendor them. |
| **Rust** | Yes, as a binary behind the wrapper [INF] | Commit a prebuilt binary: `cargo` is not on the host, so it cannot build in `install.sh` [HOST]. | No real trick does this yet. Build `x86_64-unknown-linux-musl` (static) so it does not depend on the host's glibc. |
| **Go, C, Zig, other compiled** | Same as Rust [INF] | Static `x86_64` binary behind the wrapper. | No `go` on the host either [HOST]: build on your machine (`CGO_ENABLED=0 GOOS=linux GOARCH=amd64`). |
| **WASM** | Only through a CLI runtime [INF] | Wrapper `exec wasmtime run app.wasm`. | `wasmtime` is not installed [HOST]; there is no built-in WASM runtime. Not practical. |

**No web framework.** Each call is a fresh process that reads env vars, prints JSON and exits, so FastAPI, Flask, Express, Axum and the like do not apply: Pana's server already does the routing, input validation and HTTP. What you choose is a language and how to organize handlers.

**Recommendation:** Python, standard library only, behind one dispatcher (next section). It is what working tricks use, needs nothing installed, and Python's start-up (tens of milliseconds) is fine for a handler. Use Node if you want one language with the GUI and the host's Node is 22.5+. Use Go or Rust only when a handler is CPU-heavy or close to the 30 s limit, and accept committing a prebuilt binary.

### The dispatcher pattern (recommended)

Point every event and query in `manifest.json` at the same wrapper, and route by name in one Python file built on **`backend/pana_trick.py`**, the small handler library every Python trick in this repo ships:

```bash
#!/bin/bash
# scripts/run.sh: the handler of every event and query
DIR="$(cd "$(dirname "$0")" && pwd)"
exec python3 "$DIR/../backend/app.py" "${TRICK_EVENT:-$TRICK_QUERY}"
```

```python
# backend/app.py
from pana_trick import Fail, Result, Trick

# The database schema, one step per entry. Only ever append: never edit a step that shipped.
MIGRATIONS = [
    # IF NOT EXISTS: installs from before migrations already have this table, at version 0.
    "CREATE TABLE IF NOT EXISTS notes(id INTEGER PRIMARY KEY, text TEXT NOT NULL)",
]

trick = Trick(MIGRATIONS)


@trick.handler("note_added")
def note_added() -> Result:
    text = trick.payload("text").strip()  # decoded from JSON, must be a string
    if not text:
        raise Fail("A note needs some text.")  # {"ok": false, "error": ...}
    with trick.db() as conn:  # migrated, one transaction, always closed
        note_id = conn.execute("INSERT INTO notes(text) VALUES (?)", (text,)).lastrowid
    return {"id": note_id}  # {"ok": true, "id": ...}


@trick.handler("list_notes")
def list_notes() -> Result:
    with trick.db() as conn:
        rows = conn.execute("SELECT id, text FROM notes ORDER BY id").fetchall()
    return {"items": [dict(r) for r in rows]}


if __name__ == "__main__":
    trick.run()
```

```bash
#!/bin/bash
# install.sh: the data folder and the schema, from MIGRATIONS. Safe to run again.
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"
export TRICK_APP_SUPPORT="${TRICK_APP_SUPPORT:-$HOME/app_support/com.example.notes}"
python3 "$DIR/backend/app.py" --migrate
```

```json
"events":  { "note_added": { "schema": { "text": "string" }, "handler": "scripts/run.sh" } },
"queries": { "list_notes": { "params": {}, "handler": "scripts/run.sh", "returns": "array" } }
```

**What `pana_trick` does.** It is one standard-library file, about 250 lines, fully typed. Its source is [`templates/svelte-trick/backend/pana_trick.py`](../templates/svelte-trick/backend/pana_trick.py).

| API | What it does |
| --- | --- |
| `Trick(migrations)` | One trick's handlers, input and database. `migrations` are SQL scripts applied once each, in order, tracked by `PRAGMA user_version`, all in one transaction (a failing step changes nothing). |
| `@trick.handler(name)` | Registers the handler of an event or query. It returns a dict, sent as `{"ok": true, **result}`, or `None` for `{"ok": true}`. |
| `raise Fail(message)` | A business error the person sees: `{"ok": false, "error": message}`. |
| `trick.payload(key, kind=str, *, default=...)` | An event field (`TRICK_PAYLOAD_<KEY>`), JSON-decoded and checked: `str`, `int`, `float`, `bool`, `list`, `dict` (`True` is never an `int`). Missing or wrong becomes a `Fail` with a readable message. |
| `trick.param(key, kind=str, *, default=...)` | A query param (`TRICK_PARAM_<KEY>`, always a raw string) converted to `str`, `int`, `float` or `bool` (`1/true/yes/on`, `0/false/no/off`). |
| `trick.db()` | A connection to `$TRICK_APP_SUPPORT/data.db` with migrations applied: commits when the block ends, rolls back if it raises, always closes. Rows are `sqlite3.Row`, foreign keys are on. |
| `trick.data_dir`, `trick.env`, `trick.log(msg)` | The data folder (created if needed), the handler's environment, and a line in the server log (stderr). |
| `trick.run()` | The entry point. Prints exactly one JSON document and exits 0, whatever happens: an unknown handler or an exception becomes `{"ok": false}`, with the traceback in the log and "Something went wrong. Try again." for the person. `app.py --migrate` applies migrations, for `install.sh`. |
| `trick.call(name, app_support=..., payload=..., params=...)` | For tests: runs a handler in-process as Pana would (payload JSON-encoded, params as strings) and returns the parsed reply ([testing §10](testing.md#10-backend-unit-tests)). |

Why this shape:

- **One entry point.** Adding a handler is a decorated function plus a manifest line; no new script or `chmod`.
- **Errors stay readable.** Every failure returns `{"ok": false, "error": ...}` with exit 0, so the GUI can show it; details go to the server log.
- **Safe by default.** Payloads are decoded and type-checked, SQL uses `?` placeholders, connections never leak, and the schema lives in one place.
- **Testable without Pana:** `TRICK_APP_SUPPORT=/tmp/t TRICK_PAYLOAD_TEXT='"hi"' python3 backend/app.py note_added`.

**Why a copied file and not a package.** The host has no `pip3` or `uv` ([What is on the host](#what-is-on-the-host)), and nothing installs dependencies with a trick. So each trick carries its own copy of `backend/pana_trick.py`, with its tests in `tests/backend/test_pana_trick.py`. `npm run new-trick` copies both from the template. Never edit a copy: change the template's, then run `npm run trick:sync-py` to update every trick in this repo. `npm run check` (and CI) fails when a copy has drifted. A trick outside this repo updates by copying the two files over.

When `app.py` grows, create the `Trick` in its own module (say `backend/trick_app.py`), import it from `app.py` and from each handler module, and have `app.py` import the handler modules before `trick.run()`; the manifest does not change. Never import `trick` from `app` itself: Pana runs `app.py` as `__main__`, so `from app import trick` loads a second copy with its own `Trick`, and the handlers registered on it are unknown to the one that runs.

A trick that already shipped with a schema made by `install.sh` has `user_version` 0, so write its first migration with `IF NOT EXISTS`, as above.

### Add a query or event

With the Svelte template, run `npm run trick:add -- <folder> event|query <name> --field key:type`. It writes the manifest entry, a `@trick.handler` stub that reads each field with `trick.payload()` or `trick.param()`, a typed method in `ui/src/lib/api.ts`, a mock handler, a `SKILL.md` line and an integration test. Fill in each `TODO(trick:add)`; `npm run trick:check -- <folder>` fails while any file names a handler the manifest lacks, or the other way round. The whole flow: [Build a trick](build-a-trick.md#3-add-each-handler).

### Rust sketch

One binary serves every event and query; the wrapper passes the name.

```rust
// src/main.rs  (deps: serde_json, rusqlite with the "bundled" feature)
use std::env;
use serde_json::{json, Value};

fn main() {
    let name = env::args().nth(1).unwrap_or_default();
    let dir = env::var("TRICK_APP_SUPPORT").expect("TRICK_APP_SUPPORT");
    let db = rusqlite::Connection::open(format!("{dir}/n.db")).unwrap();

    let out = match name.as_str() {
        "note_added" => {
            // Event payload values are JSON-encoded, so parse them.
            let text: String = serde_json::from_str(&env::var("TRICK_PAYLOAD_TEXT").unwrap()).unwrap();
            db.execute("INSERT INTO n(text) VALUES (?1)", [&text]).unwrap();
            json!({ "ok": true })
        }
        "list_notes" => {
            let mut stmt = db.prepare("SELECT id, text FROM n").unwrap();
            let notes: Vec<Value> = stmt
                .query_map([], |r| Ok(json!({ "id": r.get::<_, i64>(0)?, "text": r.get::<_, String>(1)? })))
                .unwrap().filter_map(Result::ok).collect();
            json!({ "ok": true, "items": notes })
        }
        other => json!({ "ok": false, "error": format!("unknown {other}") }),
    };
    println!("{out}");
}
```

```bash
#!/bin/bash
# scripts/run.sh: set as the handler of every event and query
DIR="$(cd "$(dirname "$0")" && pwd)"
exec "$DIR/../bin/notes" "${TRICK_EVENT:-$TRICK_QUERY}"
```

Build the static binary on your laptop (`cargo build --release --target x86_64-unknown-linux-musl`), commit it as `bin/notes` with the executable bit, and let `install.sh` create the table. Real errors should still print `{"ok": false, ...}` and exit 0 rather than panic, so the GUI can show a retry.

## 4. Data, install and uninstall

- State lives in `$TRICK_APP_SUPPORT`; SQLite is the norm. [DOC + CODE]
- Use the platform's media helpers rather than writing to media storage directly. [DOC]
- `install.sh` must be **idempotent**: create the data folder, the schema, set script permissions. Backstage reruns it on every update, and updates keep the data. [DOC + CODE]
- `uninstall.sh` removes the data folder. The installer removes only the trick folder, so data you do not delete here stays on the host. `uninstall.sh` runs only on an explicit uninstall: Backstage updates back up the trick and its data, replace the folder and run only the new `install.sh`, so data survives updates. [CODE, confirmed by Pana Dec 2026]
- A compile step in `install.sh` is possible but no real trick does one. [INF]

## 5. How the GUI and the agent call it

- `trick.query('get_note', { id: '3' })` → `GET /tricks/<id>/_api/queries/get_note?id=3` [CODE routes; SDK mapping INF]
- `trick.sendEvent('note_added', { text })` → `POST /tricks/<id>/_api/events/note_added` with a JSON body [CODE routes; SDK mapping INF]
- **The agent** calls the same endpoints from chat, guided by `SKILL.md`. Document every event and query there (name, fields, what it does, when to use it): that is how Pana knows the trick exists and how to use it. [DOC]
- **How the agent calls a handler:** there is no dedicated tool. It runs `curl` from its shell. A handler's `{"ok": false}` still comes back as HTTP 200, so say in `SKILL.md` that the body decides. [CODE, confirmed by Pana Dec 23 2026]

  ```bash
  curl -s -X POST localhost:8443/tricks/<id>/_api/events/<name> -H 'Content-Type: application/json' -d '<json>'
  curl -s 'http://localhost:8443/tricks/<id>/_api/queries/<name>?<params>'
  ```

- **How `SKILL.md` reaches the agent:** a fresh chat loads only the frontmatter `description`, the file's location and the manifest `links`. The agent opens the body when it needs it. Keep the description on one line, because only that line is read, and use the words a person would say. Pana found no length limit on either. [CODE, confirmed by Pana Dec 23 2026]
- **Extra skill files:** put long or rare instructions in Markdown files such as `references/<topic>.md`, and say in `SKILL.md` when to open each. Nothing lists or loads them otherwise. The validator accepts them and Backstage installs the whole trick folder. [CODE, confirmed by Pana Dec 23 2026; a real install with `references/` is not checked yet]
- **Chat or GUI?** A handler cannot tell them apart: `TRICK_CALLER_ROLE` is `owner` for both, and the SDK's `X-Trick-Interface` header is not passed on. Add an event field if it matters, and use it as a preference, never as a permission, since any local caller can fake it. [CODE, confirmed by Pana Dec 23 2026]
- **Waking the agent:** a handler can POST `{"msg": "..."}` (max 500 characters, 1 s debounce) to `/_api/notify`. [CODE]
- **Which session a notification reaches:** a running session gets it with its conversation intact. One that ended under 2 hours ago is normally resumed. Otherwise a fresh session starts with recent messages only. So put every ID the agent needs in the message. The agent can then write to the person in chat. [CODE, confirmed by Pana Dec 23 2026; not run end to end]
- **Shared tricks:** guests' calls (GUI or their Pana) run in the host's folder, against the host's data, with the `TRICK_CALLER_*` values above. Enforce per-guest limits yourself from `TRICK_CALLER_EMAIL` or `TRICK_CALLER_ID`. A revoked share fails with 410 on the next call. [CODE]

## 6. Secrets, scheduling, network, sandbox

| Topic | What is true |
| --- | --- |
| **Secrets** | No manifest field. Pasted in a password field of the GUI (rule in `docs/design.md`), verified on save, stored in a `0700` data folder with files at mode `600`, never returned or logged (claude-login does this). In chat only through Pana's `save-secret` masking. Reading Claude credentials or calling OAuth token endpoints is rejected by the validator. [DOC + CODE + INF] |
| **Scheduled work** | No manifest field. Product rule: scheduled work runs as a routine in Pana's Routines so the user can pause it; routines call your queries and events with the user offline. Backstage itself adds a tagged crontab line in its `install.sh`. [DOC + INF] |
| **Network** | Not restricted. [INF] |
| **Sandbox** | None. Handlers run as the instance user with the full environment. The only limits are the timeout, the payload size, no shell exposure to callers, and the validator. Treat handler code as fully trusted, and treat payloads and params as untrusted input (always use parameterized SQL). [CODE + DOC] |

## 7. Minimal example: `com.example.notes` (Python)

This shows the raw contract with one script per handler and no library, which is useful to see what the server really runs. The [`com.example.notes`](../examples/com.example.notes/) folder in this repo is the same trick written the recommended way, with [the dispatcher and `pana_trick`](#the-dispatcher-pattern-recommended).

```
com.example.notes/
  manifest.json          (the one in section 1, without note_removed/get_note)
  SKILL.md
  install.sh
  uninstall.sh
  scripts/
    on_note_added.sh
    query_list_notes.sh
  gui/ ...
```

`install.sh`

```bash
#!/bin/bash
set -e
D="${TRICK_APP_SUPPORT:-$HOME/app_support/com.example.notes}"
mkdir -p "$D"
chmod +x scripts/*.sh
python3 -c "import sqlite3,sys; sqlite3.connect(sys.argv[1]).execute('CREATE TABLE IF NOT EXISTS n(id INTEGER PRIMARY KEY, text TEXT)')" "$D/n.db"
```

`uninstall.sh`

```bash
#!/bin/bash
rm -rf "${TRICK_APP_SUPPORT:-$HOME/app_support/com.example.notes}"
```

`scripts/on_note_added.sh`

```bash
#!/bin/bash
exec python3 - <<'PY'
import os, json, sqlite3
text = json.loads(os.environ["TRICK_PAYLOAD_TEXT"])   # JSON-encoded
db = sqlite3.connect(os.environ["TRICK_APP_SUPPORT"] + "/n.db")
db.execute("INSERT INTO n(text) VALUES (?)", (text,)); db.commit()
print(json.dumps({"ok": True}))
PY
```

`scripts/query_list_notes.sh`

```bash
#!/bin/bash
exec python3 - <<'PY'
import os, json, sqlite3
db = sqlite3.connect(os.environ["TRICK_APP_SUPPORT"] + "/n.db")
print(json.dumps({"ok": True, "items": [{"id": i, "text": t} for i, t in db.execute("SELECT id, text FROM n")]}))
PY
```

`SKILL.md`

```markdown
---
name: notes
description: Stores short notes the user asks Pana to keep.
---

# Notes

- Event `note_added` `{ text: string }`: save a note. Use when the user says "note that…" or "remember…".
- Query `list_notes`: every note as `{ id, text }`. Use before answering "what are my notes?".
```

GUI: `trick.sendEvent('note_added', { text })` and `trick.query('list_notes')`.

Test a handler locally without Pana by setting the env vars yourself:

```bash
TRICK_APP_SUPPORT=/tmp/notes TRICK_PAYLOAD_TEXT='"hello"' bash scripts/on_note_added.sh
```

## Open questions

Confirm these on a real Pana before building on them:

1. Does `install.sh` get `TRICK_APP_SUPPORT`, or must it build the path itself (Pana's example used `$HOME/app_support/<id>`)? The example above handles both.
2. ~~Host CPU architecture and libc, and which runtimes are installed.~~ Answered for staging in [What is on the host](#what-is-on-the-host). Still open: the `node` version, and whether other Pana instances match staging.
3. The GUI SDK internals (`trick.v3.js`): confirm the query/event URL mapping and the shape of the returned object.
4. OS-level network and sandbox limits were not tested.
5. Whether a guest's event also wakes the host's Pana (token cost on the host).
