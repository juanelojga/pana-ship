# Testing a trick while you build it

[Building a trick backend](backend.md) and [Building a trick GUI](frontend.md) cover what a trick is made of. This page covers how to **check it works** at each step: validation, handlers, the GUI, the install and update loop, automated unit, integration and end-to-end tests, and the mistakes that break tricks most often.

**Sources.** Pana's reading of the trick validator, the installer, the trick gateway, Backstage, the platform's test suites and real installed tricks, plus commands Pana ran on the staging host (asked Dec 5 2026). The test examples come from [`examples/com.example.notes`](../examples/com.example.notes) in this repo, which were run. Each claim carries a tag:

| Tag | Meaning |
| --- | --- |
| **CODE** | Read in source on the Pana host (file and function named where useful) |
| **DOC** | Written in a trick's `SKILL.md` (Trick Builder, Backstage) or the design system docs |
| **HOST** | Checked by Pana running a command on the staging host (Dec 5 2026). Other Pana instances may differ. |
| **SDK** | Read in `trick.v3.js` for [Building a trick GUI](frontend.md) (Dec 5 2026) |
| **RUN** | Run in this repo's example (Python 3.14, Node 24, agent-browser 0.43, local) |
| **INF** | Inferred from the code; not confirmed by running it |
| **NONE** | Looked for and not found |

**Where commands run.** `localhost:8443`, `~/tricks`, `journalctl` and the like are on **your Pana's host**, not your laptop. Ask Pana to run them in chat, or use the commands as a recipe for what to ask for. The handler commands in [§3](#3-test-handlers-by-hand) also work on your own machine.

## Contents

1. [The test ladder](#1-the-test-ladder)
2. [Validation](#2-validation)
3. [Test handlers by hand](#3-test-handlers-by-hand)
4. [Test handlers through the server](#4-test-handlers-through-the-server)
5. [Logs](#5-logs)
6. [Test the GUI](#6-test-the-gui)
7. [The dev loop: edit, reinstall, update](#7-the-dev-loop-edit-reinstall-update)
8. [Test builds with Backstage](#8-test-builds-with-backstage)
9. [Automated tests: what goes where](#9-automated-tests-what-goes-where)
10. [Backend unit tests](#10-backend-unit-tests)
11. [Backend integration tests](#11-backend-integration-tests)
12. [GUI unit tests](#12-gui-unit-tests)
13. [End-to-end tests](#13-end-to-end-tests)
14. [CI on GitHub](#14-ci-on-github)
15. [Common mistakes](#15-common-mistakes)
16. [Pre-install checklist](#16-pre-install-checklist)
17. [Open questions](#open-questions)

## 1. The test ladder

Work up from the cheapest check. Each rung catches what the one below cannot.

| Rung | Where | Catches |
| --- | --- | --- |
| 1. Run a handler with env vars set by hand | Your machine or the host | Logic errors, bad JSON on stdout, payload decoding |
| 2. GUI against a mock SDK | Your machine (`python3 -m http.server`) | Layout, states, themes, widths |
| 3. `validate_trick` | Host | Missing manifest fields, non-executable scripts, undeclared deep-link params, credential access |
| 4. Call the real endpoints with `curl` | Host | Schema validation, the JSON check, timeouts, HTTP status codes |
| 5. The real GUI at `localhost:8443/tricks/<id>/` | Host (Pana's browser) | SDK loading, token, refresh on events |
| 6. A side-by-side `.beta` install from Backstage | Your Pana | `install.sh`, updates, real data kept apart |
| 7. Ask Pana to use it from chat | Your Pana | Whether `SKILL.md` explains events and queries well enough for the agent |

Rungs 1, 2, 4 and 5 become automated tests in [§9–§13](#9-automated-tests-what-goes-where).

## 2. Validation

There are **two** validators. They check different things, so pass both.

### `validate_trick` (Trick Builder)

`com.turbo.trick-builder/scripts/query_validate_trick.sh`. Every failed check is an **error**; there are no warnings. It always exits 0 and prints `{"ok": bool, "errors": [...]}`. [CODE]

1. It looks for the trick in `$MANO_USER_DIR/tricks` (default `~/tricks`), then `/opt/mano/tricks`; otherwise "trick not found".
2. `manifest.json` parses as JSON. If it does not, the manifest checks below are skipped.
3. `id`, `name` and `version` are present.
4. Every `events.*.handler` and `queries.*.handler` exists and is **executable**.
5. Deep links (`check_links.py`): in `gui/**/*.html` and `*.js` (except `design/`), every `trickParams.x`, `trickParams['x']` and `URLSearchParams(location.search).get('x')` must be declared under `links`. `theme` and `token` are exempt. Other ways of reading params are not seen, so it can miss an error but never raises a false one.
6. `SKILL.md` exists.
7. `install.sh` and `uninstall.sh` exist and are executable.
8. Credential guard: no non-`.md` file mentions `.credentials.json` or a Claude/Anthropic OAuth token endpoint.

**Not checked** [CODE]: schema types, that handlers print valid JSON, that the GUI loads, the icon, that `install.sh` runs, and that the manifest `id` matches the folder name.

Run it:

```bash
curl -s 'localhost:8443/tricks/com.turbo.trick-builder/_api/queries/validate_trick?id=com.you.mytrick'
```

### The installer

`/opt/mano/system/trick_installer.py` (`install_trick`). Every failure is a hard error with an HTTP-style code. [CODE]

| Check | Code |
| --- | --- |
| Trick id is letters, digits, dots and hyphens | 400 |
| `manifest.json` exists | 404 |
| Not already installed | 409 |
| No credential access and no terminal or shell launching (same rules as the agent's safety hook) | refused |
| Manifest parses, required fields present, **`id` equals the folder name** | 400 |
| `install.sh` exists, runs with `bash` within **30 s** and exits 0 | 500 `install.sh failed: <stderr>`; the copied folder is removed |

`uninstall.sh` failures and timeouts are only logged; the folder is removed anyway. [CODE]

Shared tricks go through `install-trick`: the package is staged and reviewed by the control plane, a flagged review needs approval, then `install.sh` runs. The review criteria were not found. [CODE header; criteria NONE]

## 3. Test handlers by hand

A handler is `bash <script>` with everything in environment variables (see [the contract](backend.md#2-handlers-the-contract)). Set them yourself and you can run it anywhere, with no Pana:

```bash
cd ~/tricks/com.you.mytrick
export TRICK_ID=com.you.mytrick TRICK_APP_SUPPORT=$(mktemp -d)

# An event: payload values are JSON-encoded, so a string keeps its quotes.
TRICK_EVENT=item_added TRICK_PAYLOAD_TITLE='"Milk"' TRICK_PAYLOAD_QTY='2' \
  timeout 30 bash scripts/on_item_added.sh | python3 -m json.tool; echo "exit=${PIPESTATUS[0]}"

# A query: params are raw strings, no quotes.
TRICK_QUERY=list_items TRICK_PARAM_LIMIT=10 \
  timeout 30 bash scripts/query_list_items.sh | python3 -m json.tool
```

- `python3 -m json.tool` fails exactly when the server would answer "handler returned invalid JSON". [INF]
- `timeout 30` reproduces the server's limit. [INF]
- A throwaway `TRICK_APP_SUPPORT` keeps tests away from real data. Run `install.sh` against it first if it creates the schema.
- This skips the schema check of [§4](#4-test-handlers-through-the-server).

Decode a string payload instead of using it raw:

```bash
title=$(python3 -c 'import json,os; print(json.loads(os.environ["TRICK_PAYLOAD_TITLE"]))')
# or: title=$(jq -r . <<<"$TRICK_PAYLOAD_TITLE")
```

## 4. Test handlers through the server

The gateway (`/opt/mano/system/trick_gateway.py`) adds checks a hand run skips. Loopback calls on the host need no token. [CODE + DOC]

```bash
curl -s -w ' %{http_code}\n' -X POST localhost:8443/tricks/com.you.mytrick/_api/events/item_added \
  -H 'Content-Type: application/json' -d '{"title":"Milk","qty":2}'

curl -s -w ' %{http_code}\n' 'localhost:8443/tricks/com.you.mytrick/_api/queries/list_items?limit=10'
```

**What the server checks** [CODE]

- An event body must be valid JSON, else 400.
- Event fields and query params are checked against the manifest `schema` (`trick_registry.validate_schema`): every key in the schema is **required**; types are `string`, `integer`, `number`, `boolean` (a boolean is not accepted as an integer); unknown types are skipped; extra keys are ignored.
- **Query params arrive as strings, so a query param declared `integer` fails validation. Declare query params as `string` and convert in the handler.** [INF from `validate_schema` + the raw query dict]

**What each status means** [CODE]

| Status | Cause |
| --- | --- |
| 200 | Exit 0 and one JSON document on stdout. `{"ok": false}` with exit 0 is still a 200. |
| 400 | Body not JSON, or the schema check failed |
| 413 | Payload plus environment over about 2 MiB |
| 500 `handler failed` | Non-zero exit (stderr goes to the log, never to the caller) |
| 500 `handler returned invalid JSON` | Anything else on stdout (the first 200 bytes are logged) |
| 504 `handler timeout` | Over 30 s; the handler is killed |

After a 200 **event**, the server broadcasts `trick_event` over SSE and open GUIs re-query. [CODE]

**These calls are real.** They write data, notify the agent and count as usage in analytics. Test against a `.beta` install ([§8](#8-test-builds-with-backstage)) when the data matters. [CODE]

## 5. Logs

| What | Where |
| --- | --- |
| Handler stderr, failures, invalid JSON | The server's journal: `journalctl -u mano-server --no-pager \| grep 'Handler com.you.mytrick'` (system unit; `--user` has nothing) [CODE + checked by Pana] |
| Every call's status | `~/logs/trick_audit.jsonl`: `ts`, `trick_id`, `kind`, `name`, `status`, `caller` [CODE] |

Send debug output to stderr (`echo "debug" >&2`, `print(..., file=sys.stderr)`): it lands in the journal and keeps stdout clean.

## 6. Test the GUI

**Locally, with a mock SDK.** Serve `gui/` with any static server and swap the SDK for a mock when the page is not in an iframe. The pattern is in [Building a trick GUI §16](frontend.md#16-local-development-with-a-mock-sdk); pick the mock by whether Pana rewrote the SDK URL ([§13](#13-end-to-end-tests)). The platform ships no mock SDK of its own. [NONE]

**On the host, for real.** `http://localhost:8443/tricks/<id>/` serves the entrypoint (default `gui/index.html`); a headless trick returns 404, and an entrypoint outside `gui/` returns 400. [CODE]

- Opening `index.html` from disk (`file://`) does not work: on serve, the server rewrites `{{CP_BASE_URL}}` to the fingerprinted SDK URL and injects a context responder. Always go through `:8443`. [CODE `_rewrite_sdk_url`, `_inject_context_responder`]
- Every GUI file is sent with `Cache-Control: no-cache`, so a plain reload picks up edits. No cache-busting needed. [CODE `_GUI_CACHE_HEADERS`]
- Pana's browser (`agent-browser`) can open that URL, screenshot it, read the console and evaluate JS. Ask Pana to do it. [DOC]
- In the app, the trick runs in a **cross-origin iframe**: use your browser's devtools on that frame. The app itself can only see the context responder's snapshot, not the DOM. [CODE]

**What to check**, every time the screens change [DOC]:

- `?theme=light` and `?theme=dark`, and a live switch.
- 375px, and narrow, medium and wide desktop.
- Loading, empty and error states (force them with the mock).
- The host's Back button after every `pushState`.
- Fire an event from `curl` or chat and watch the open GUI refresh.

## 7. The dev loop: edit, reinstall, update

**Editing a trick in place on the host** (`~/tricks/<id>`):

| You changed | Do this |
| --- | --- |
| GUI files | Reload. No cache. [CODE] |
| A handler script | Nothing; each call runs the file. [CODE] |
| `manifest.json` (new events, queries, schema) | Nothing; it is re-read per request. [INF: registry caching not re-checked] |
| The data setup in `install.sh` | Rerun `bash install.sh`. It must be idempotent. [DOC] |
| Anything | Run `validate_trick`, then `bash /opt/mano/system/scripts/refresh-tricks.sh` to refresh the grid. A directory watcher also catches changes within seconds. [CODE] |

Only tricks with a `gui/` get a tile. [DOC]

**Versions.** `version` is required by both validators. Backstage records `from_version` and `to_version` from it, so every change that ships needs a new one. In this repo [`.github/workflows/bump.yml`](../.github/workflows/bump.yml) bumps the patch version of each trick a merge into `release/next` or `main` changed, so PRs leave it alone. [CODE + INF]

**The SDK.** `/sdk/trick.v3.js` is a short-lived (5 minute) redirect to a content-fingerprinted URL. Keep the `{{CP_BASE_URL}}/sdk/trick.v3.js` import exactly as written; never hard-code a control-plane URL or version, and never copy the SDK into the trick. [CODE]

## 8. Test builds with Backstage

Backstage is the closest thing to a staging environment. [DOC: `com.pana.backstage/SKILL.md`]

| Feature | What it does |
| --- | --- |
| **Channels** | Production = `main`, Development = `release/next`, Test/Preview = any other branch, PR heads included |
| **Channel switch** | Backs up the trick and its data first, keeps `state/`, reruns `install.sh`, refreshes |
| **Side by side** | Installs `<id>.beta` with **its own empty data folder**, next to the live trick. A test build never touches live data. |
| **Pin a version** | Installs one commit |
| **Push changes** | Creates a feature branch and a PR into the dev branch; never pushes to `main` |
| **Revert** | Restores from `backups/<id>/*.tar.gz` |

**A test flow for a change:**

1. Push the change to a feature branch.
2. In Backstage, install that branch side by side as `<id>.beta`.
3. Run [§4](#4-test-handlers-through-the-server) and [§6](#6-test-the-gui) against `<id>.beta`, and ask Pana to use it from chat.
4. Merge into `release/next`, then `main`.

**Health checks.** Only Backstage's own self-update calls `GET /_api/queries/overview` (up to 6 times, on Backstage itself) and rolls back on failure (`OT_FORCE_DEAD=1` forces a failure, for testing that path). Installing your trick from a branch only runs `install.sh`: no `overview` call, no rollback. Any JSON object with HTTP 200 passes that check; no fields are required. [CODE, confirmed by Pana Dec 2026] The template still ships an `overview` query that counts rows, as a cheap smoke test you call after an install. [Convention]

## 9. Automated tests: what goes where

Section 1 is the order in which you check things by hand. This section and the next five turn the first rungs into tests you rerun on every change. The working example is [`examples/com.example.notes`](../examples/com.example.notes): the notes trick from [Building a trick backend](backend.md#the-dispatcher-pattern-recommended), with every test below. All of them pass. [RUN]

**Use what is already on the host.** Present: Python 3.12 (`unittest`), Node 22 (`node --test`), npm, sqlite3 3.45, jq 1.7 and `agent-browser`. Missing: pytest, vitest, jest, bats, Playwright and `gh`. So the stack that needs no install is **`unittest` + `node:test` + `agent-browser`**. [HOST] Nothing runs `npm install` when a trick is installed, so a test dependency you add is one you install by hand on every Pana. [CODE + INF]

| Level | Tests | Tool | Where it runs | Speed |
| --- | --- | --- | --- | --- |
| **Backend unit** | Handler functions in-process, a temp data folder, mocks for network and time | `python3 -m unittest` | Anywhere | Milliseconds |
| **Backend integration** | Each handler run as the server runs it (`bash`, env vars, cwd, 30 s, JSON on stdout), `install.sh` twice, the manifest | `python3 -m unittest` + `subprocess` | Anywhere | Under a second |
| **GUI unit** | Pure modules (state, validation, formatting) and the SDK adapter, against a stub | `node --test` | Anywhere | Milliseconds |
| **End to end** | The real page, driven in a browser: load, act, refresh, themes, widths | `agent-browser` from `node --test` | Locally against the mock; on the host against `<id>.beta` | Seconds |
| **Agent** | Pana reads `SKILL.md` and uses the trick from chat | You, in chat | Your Pana | Minutes |

Write many of the first three and a few end-to-end tests: one per user journey, not one per edge case.

**The Svelte template** develops on your machine, not on the host, so its GUI unit tests use **vitest** with jsdom and `@testing-library/svelte` (`ui/src/**/*.test.ts`), and `npm run trick:test -- <folder>` runs them and then `tests/run.sh`. The backend tests are the same `unittest` files as below. `npm run trick:add` writes a stub integration test for each new handler ([svelte §6](svelte.md#6-develop-and-test), [build a trick §5](build-a-trick.md#5-write-the-backend-tests)).

**Layout.** Keep tests out of `gui/`: `check_links.py` scans `gui/**/*.js` for URL params, and the trick serves every file under `gui/`. A `tests/` folder is fine. The validator and the installer scan every file, tests included, for credential paths and terminal launchers, so keep those strings out of test files too. `com.turbo.keypaste` ships a `tests/` folder and installs. [CODE + HOST]

```
com.example.notes/
  manifest.json  SKILL.md  install.sh  uninstall.sh
  scripts/run.sh            one wrapper for every handler
  backend/app.py            the handlers, as functions
  backend/pana_trick.py     the shared handler library (do not edit)
  gui/index.html  gui/app.js
  gui/lib/api.js            the only file that touches the SDK
  gui/lib/view.js           pure: data in, screen state out
  gui/dev/mock-sdk.js       local development only
  tests/run.sh              unit + integration; `e2e` for the browser tests
  tests/backend/test_app.py        backend unit
  tests/backend/test_handlers.py   backend integration + manifest
  tests/backend/test_pana_trick.py the shared handler library
  tests/gui/*.test.mjs             GUI unit
  tests/e2e/notes.e2e.mjs          end to end
```

```bash
bash tests/run.sh                                                  # every unit and integration test
BASE=http://localhost:8765/ bash tests/run.sh e2e                 # e2e against the mock
BASE=http://localhost:8443/tricks/com.example.notes.beta/ bash tests/run.sh e2e   # e2e on the host
```

**Design for testing.** Most of what makes a trick easy to test is in how it is written, not in the tests:

- **Backend:** one dispatcher ([backend](backend.md#the-dispatcher-pattern-recommended)); handlers are plain functions; every path to the outside (the database, the network, the clock) goes through one small helper a test can replace; `trick.run()` turns any exception into `{"ok": false}`.
- **GUI:** logic in pure modules with no DOM and no SDK; the SDK used in exactly one adapter; the DOM code thin enough that end-to-end tests cover it.
- **Data:** everything under `$TRICK_APP_SUPPORT`, so a test points it at a temp folder and the real data is never touched. [CODE: the platform's own tests isolate everything in `tmp_path` the same way]

## 10. Backend unit tests

With [`pana_trick`](backend.md#the-dispatcher-pattern-recommended), import the `trick` from `backend/app.py` and run each handler in-process with `trick.call()`. It points `TRICK_APP_SUPPORT` at a temp folder, encodes the payload as the server does (each value JSON-encoded, params as strings), applies the real migrations and returns the parsed reply, so stdout is checked to be one JSON document too. `tests/run.sh` puts `backend/` on `PYTHONPATH`. This keeps the pattern of the one built-in trick with tests, `com.pana.panas` (in-process calls, `unittest.mock.patch` on network calls), without loading by path or patching `sys.argv`. [HOST]

```python
# tests/backend/test_app.py (excerpt)
from app import trick

class AppTest(unittest.TestCase):
    def setUp(self) -> None:
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.data = tmp.name

    def test_payload_is_decoded(self) -> None:
        trick.call("note_added", app_support=self.data, payload={"text": 'say "hi"'})
        items = trick.call("list_notes", app_support=self.data)["items"]
        self.assertEqual(items[0]["text"], 'say "hi"')

    def test_crash_becomes_ok_false(self) -> None:
        with (
            mock.patch.object(trick, "db", side_effect=RuntimeError("disk full")),
            mock.patch("sys.stderr"),
        ):
            reply = trick.call("list_notes", app_support=self.data)
        self.assertFalse(reply["ok"])
```

`tests/backend/test_pana_trick.py` ships next to it and tests the library itself (migrations, input checks, the reply envelope), so each trick's copy is checked where it runs.

What to cover in every handler:

- **The happy path**, through `trick.call()` so the reply is checked as Pana reads it.
- **Payload encoding:** pass real values (quotes, newlines, non-ASCII) and let `trick.call()` JSON-encode them as the server does. A hand-written `'"Milk"'` hides decoding bugs.
- **Business errors** (blank, too long, not found, not allowed) return `{"ok": false, "error": ...}` with copy a person can read.
- **Crashes** (patch a helper to raise) still print `{"ok": false}`, never a traceback on stdout.
- **Shared tricks:** run as a guest with `TRICK_CALLER_ROLE=guest` and a `TRICK_CALLER_EMAIL`, and check the limits you enforce. [CODE: these variables are set by the server]
- **Anything outside the trick** (HTTP, the clock, `/_api/notify`) is patched. A unit test never calls the network.

## 11. Backend integration tests

Run each handler **exactly as the server does** and check what the server checks. This catches what unit tests cannot: a wrong `handler` path in the manifest, a missing `chmod +x`, a stray `echo` in a shell wrapper, a slow start-up, an `install.sh` that fails the second time.

```python
# tests/backend/test_handlers.py (excerpt)
def call(kind, name, data, app_support):
    spec = MANIFEST["events" if kind == "event" else "queries"][name]
    env = {**os.environ, "TRICK_ID": MANIFEST["id"], "TRICK_APP_SUPPORT": app_support}
    if kind == "event":
        env["TRICK_EVENT"] = name
        env.update({f"TRICK_PAYLOAD_{k.upper()}": json.dumps(v) for k, v in data.items()})
    else:
        env["TRICK_QUERY"] = name
        env.update({f"TRICK_PARAM_{k.upper()}": str(v) for k, v in data.items()})
    p = subprocess.run(["bash", spec["handler"]], cwd=ROOT, env=env,
                       capture_output=True, text=True, timeout=30)
    assert p.returncode == 0, f"{name} exited {p.returncode}: {p.stderr}"
    return json.loads(p.stdout)  # the server's "invalid JSON" check

class HandlersTest(unittest.TestCase):
    def setUp(self):
        ...
        for _ in range(2):  # install.sh must be idempotent
            subprocess.run(["bash", "install.sh"], cwd=ROOT, env=env, check=True, timeout=30)
```

The same file checks the manifest the way the validator and the installer do, so you find out before installing: `id`, `name` and `version` present; `id` equals the folder name; every handler, `install.sh` and `uninstall.sh` executable; schema types are `string`, `integer`, `number` or `boolean`; every query param is `string`. The platform's own suites under `/opt/mano/system/tests` work the same way: autouse fixtures redirect every path into `tmp_path` with `monkeypatch`, and functions are patched instead of calling HTTP. [CODE]

The last integration rung is the real gateway, on the host, against a `.beta` install: the `curl` calls of [§4](#4-test-handlers-through-the-server), with `-w '%{http_code}'`, for each event and query and for a body that breaks the schema (expect 400).

## 12. GUI unit tests

Node 22 runs ES modules and has a test runner built in, so `gui/lib/*.js` is tested with no install and no browser. [HOST + RUN]

Keep the SDK in **one adapter** that takes the `Trick` object. Tests then pass a stub with the same shape. The shape is in [Building a trick GUI §3](frontend.md#3-the-sdk): `query(name, params)` and `sendEvent(name, payload)` resolve to the handler's JSON, **throw** on a non-2xx, and resolve normally on `{"ok": false}`. [SDK, read Dec 5]

```js
// gui/lib/api.js: the only file that knows about the SDK
export function createApi(trick) {
  async function call(request) {
    const r = await request;                 // the SDK throws on non-2xx
    if (r && r.ok === false) throw new Error(r.error || 'Something went wrong');
    return r;
  }
  return {
    listNotes: async () => (await call(trick.query('list_notes'))).items,
    addNote: (text) => call(trick.sendEvent('note_added', { text })),
  };
}
```

```js
// tests/gui/api.test.mjs (excerpt)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApi } from '../../gui/lib/api.js';

function stubTrick(responses = {}) {
  const calls = [];
  const reply = async (name, input) => {
    calls.push([name, input]);
    const r = responses[name];
    if (r instanceof Error) throw r;        // like a non-2xx
    return r;
  };
  return { calls, id: 'com.example.notes', query: reply, sendEvent: reply, notify: async () => {} };
}

test('{ ok: false } from a 200 is treated as an error', async () => {
  const api = createApi(stubTrick({ note_added: { ok: false, error: 'A note needs some text.' } }));
  await assert.rejects(api.addNote(''), /needs some text/);
});

test('a thrown SDK error propagates', async () => {
  const api = createApi(stubTrick({ list_notes: new Error('Request failed: 504') }));
  await assert.rejects(api.listNotes(), /504/);
});
```

Test the screen's **states** as data, not pixels: a pure `load(api)` returns `ready`, `empty` or `error` (with your own copy, never "Request failed: 500"), and the DOM code only renders it. Validation, sorting, date formatting and deep-link parsing are pure functions too.

What a unit test cannot reach, and the end-to-end test must: the DOM, `postMessage` from the app (`pana:theme`, `mano-trick-data-changed`), `history` and Back, CSS. Node has no DOM; adding jsdom means an `npm install` the host does not do for you. [INF]

## 13. End-to-end tests

`agent-browser` is on the host and drives a real Chromium from the command line. Call it from `node --test`, so end-to-end tests use the same runner as the GUI unit tests. `com.turbo.keypaste`'s `tests/ui/ui.test.mjs` is the working template on the host. [HOST]

```js
// tests/e2e/notes.e2e.mjs (excerpt)
const BASE = process.env.BASE || 'http://localhost:8765/';
const onPana = BASE.includes('/tricks/');
const ab = (...args) => execFileSync('agent-browser', args, { encoding: 'utf8' }).trim();
const evalJs = (js) => JSON.parse(ab('eval', js));   // eval prints its result as JSON

async function until(js, ms = 5000) {                  // poll; never sleep a fixed time
  for (const end = Date.now() + ms; Date.now() < end; await new Promise((r) => setTimeout(r, 100))) {
    if (evalJs(js)) return;
  }
  assert.fail(`timed out waiting for ${js}`);
}

test('adding a note shows it', async () => {
  const text = `e2e ${Date.now()}`;                    // unique, so reruns don't collide
  ab('fill', 'input[name=text]', text);
  ab('click', '#add button');
  await until(`[...document.querySelectorAll('#notes li')].some((li) => li.textContent === ${JSON.stringify(text)})`);
});

test('refreshes when data changes outside the page', { skip: !onPana && 'needs Pana' }, async () => {
  const text = `from chat ${Date.now()}`;
  const res = await fetch(`${BASE}_api/events/note_added`, {   // what Pana does from chat
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }),
  });
  assert.equal(res.status, 200);
  // Outside the app there is no parent to forward the server's SSE nudge, so post it ourselves.
  ab('eval', `window.postMessage({ type: 'mano-trick-data-changed' }, '*')`);
  await until(`[...document.querySelectorAll('#notes li')].some((li) => li.textContent === ${JSON.stringify(text)})`);
});
```

**Two targets, one file.**

| | Local | On the host |
| --- | --- | --- |
| `BASE` | `http://localhost:8765/` (`python3 -m http.server --directory gui`) | `http://localhost:8443/tricks/<id>.beta/` |
| SDK | The mock | The real one; loopback needs no token [DOC] |
| Data | The mock's `localStorage`, cleared in `before()` | The `.beta` install's own data folder |
| Outside changes | Skipped | Real event through the gateway, then the nudge posted by the test |

**Choosing the SDK.** Opened directly at `:8443`, the page is the top window, so the "top window means local" check in [Building a trick GUI §16](frontend.md#16-local-development-with-a-mock-sdk) would pick the mock on the host. Pick by whether Pana rewrote the import instead: [INF: the server rewrites `{{CP_BASE_URL}}/sdk/trick.v3.js` in the HTML it serves]

```html
<script type="module">
  import { start } from './app.js';
  // Pana rewrites this URL when it serves the page. Served any other way, it is left as is.
  const SDK_URL = '{{CP_BASE_URL}}/sdk/trick.v3.js';
  const { Trick } = await import(SDK_URL.includes('{{') ? './dev/mock-sdk.js' : SDK_URL);
  start(Trick({ id: location.pathname.split('/')[2] || 'com.example.notes' }));
</script>
```

**Practices** [HOST: keypaste; RUN; INF]

- **Isolate data.** On the host, only ever point end-to-end tests at a side-by-side `<id>.beta` install ([§8](#8-test-builds-with-backstage)). Events fired at the live trick write real data, wake the agent and count as usage.
- **Unique values** (`Date.now()`) in everything a test creates, so reruns and leftover data do not break assertions.
- **Poll, don't sleep.** Wait for a selector or a state (`body[data-state]`), never a fixed time.
- **Expose state for tests** on the DOM (`data-state="loading|ready|empty|error"`), not in a global the app does not need.
- **Assert what leaves the page.** keypaste wraps `fetch`, XHR and `sendBeacon` in the page to record every request, and asserts no secret is sent. Do the same for any trick that handles secrets.
- **Screenshots** at 375px and a desktop width in both themes (`agent-browser set viewport`, `screenshot` with an **absolute** path: the browser daemon has its own working directory). Look at them; they are not assertions.
- **What only the real app shows:** the SSE nudge arriving through the parent, the host's Back button, the toolbar and the token refresh. Check those by hand inside Pana before merging.

## 14. CI on GitHub

Backstage does not read GitHub checks. On a branch or PR it installs the trick by running `install.sh`; it calls no `overview` query and does not roll back a trick that fails (only Backstage's own self-update has a health check). [CODE, confirmed by Pana Dec 2026] So CI is what catches a broken trick before it lands, and branch protection is what gates a merge.

This repo's workflow is [`.github/workflows/check.yml`](../.github/workflows/check.yml). It runs on every pull request and on pushes to `main` and `release/next`, with Node 22 and Python 3.12:

| Step | What it runs |
| --- | --- |
| Code style | `npm run check`: Prettier, ESLint, and for Python `pana_trick.py` in sync, Ruff and `mypy --strict` |
| Generated files | `npm run docs` and `npm run trick`, then fails if `docs/` or the showcase's `gui/` changed: generated files must match the pinned design system |
| Template | Scaffolds a throwaway trick from `templates/svelte-trick/`, adds an event, a query and a component with `trick:add`, then `trick:check`, `trick:test` and `trick:build`, so a broken template fails here and not in your next trick |
| Svelte tricks | For each `*/ui` and `examples/*/ui`: `trick:verify` (`trick:check --strict`, lint, rebuild, the committed `gui/` must match `ui/`) and `trick:test` |
| Plain-JS tricks | Each `*/tests/run.sh` |

The checkout uses `fetch-depth: 0` so `trick:check` can warn when a branch changed a trick's `version` since it left `origin/release/next`.

[`.github/workflows/bump.yml`](../.github/workflows/bump.yml) runs after every push to `release/next` and `main`. It runs `trick:bump -- --changed-since <the commit before the push>`, which bumps the patch version of each trick whose shipped files or manifest changed, and commits the result. After a push to `main` it then merges `main` back into `release/next`, so both branches share the version history and the next release PR does not conflict.

Pin the versions to the host's, so a test never passes in CI on a feature the host lacks. Keep end-to-end tests out of CI unless you also run a static server and the mock in the job; the host-side run against `.beta` is the one that matters. [INF]

## 15. Common mistakes

| Mistake | What happens | Do instead |
| --- | --- | --- |
| Using `$TRICK_PAYLOAD_X` raw | The string has quotes: `"Milk"` | Decode with `json.loads` or `jq -r` [CODE] |
| A stray `echo` on stdout | 500 invalid JSON | One JSON document on stdout; debug to stderr [CODE] |
| `exit 1` for a business error | Caller sees a generic "handler failed" | Exit 0 with `{"ok": false, "error": "..."}` [CODE] |
| Building SQL from payloads | Injection | Parameterized queries; payloads and params are untrusted [DOC + INF] |
| Slow work in a handler | 504 after 30 s | Background it and post to `/_api/notify` when done [CODE] |
| Forgetting `chmod +x` | `validate_trick` fails (runtime ignores the bit) | `chmod +x` handlers, `install.sh`, `uninstall.sh` [CODE] |
| Integer query param in the schema | 400 on every call | Declare `string`, convert in the handler [INF] |
| Reading a URL param not in `links` | `validate_trick` fails | Declare it [CODE] |
| Manifest `id` ≠ folder name | Passes validation, fails install | Keep them equal [CODE] |
| Mentioning credential files or OAuth token URLs, or launching a shell | Refused by validator and installer | Don't; use the platform's secret handling [CODE + DOC] |
| Big data in an event body | 413 over about 2 MiB | Pass a file path or media id [CODE] |
| Previewing from `file://` | SDK does not load | Go through `:8443`, or use the mock [CODE] |
| Testing on live data | Real writes, notifications, usage counted | Throwaway `TRICK_APP_SUPPORT`, or a `.beta` install [CODE] |
| Hand-written payloads in tests (`'"Milk"'`) | Decoding bugs hide | Build them with `json.dumps`, as the server does [CODE] |
| Logic in DOM event handlers | Only a browser can test it | Pure modules plus one SDK adapter [INF] |
| `sleep` in end-to-end tests | Flaky, slow | Poll for a selector or a `data-state` [RUN] |
| A test dependency that needs `npm install` or `pip install` | Not on the host; tests stop running there | `unittest`, `node:test`, `agent-browser` [HOST] |
| Tests inside `gui/` | Served to users; scanned by `check_links.py` | A top-level `tests/` folder [CODE] |

## 16. Pre-install checklist

- [ ] Svelte template: `npm run trick:verify -- <folder>` passes (`trick:check --strict`, lint, a rebuilt `gui/` that matches `ui/`) and so does `npm run trick:test -- <folder>`.
- [ ] `bash tests/run.sh` passes: backend unit, backend integration (manifest included) and GUI unit tests.
- [ ] End-to-end tests pass against the mock locally and against `<id>.beta` on the host.
- [ ] Every handler runs by hand against a temp data folder and prints valid JSON in under 30 s.
- [ ] Every handler returns `{"ok": false, "error": ...}` with exit 0 on bad input.
- [ ] `install.sh` runs twice in a row without error (idempotent) and in under 30 s.
- [ ] `uninstall.sh` removes the data folder.
- [ ] `validate_trick` returns `{"ok": true}`.
- [ ] Manifest `id` equals the folder name; `version` is left for `bump.yml` to bump on merge.
- [ ] Query params in the schema are `string`.
- [ ] The GUI works at `:8443` in both themes, at phone and desktop widths, with Back.
- [ ] The GUI refreshes after an event fired from outside it.
- [ ] `SKILL.md` documents every event and query, and Pana uses them correctly from chat.
- [ ] Tested as `<id>.beta` before merging to `main`.

## Open questions

Confirm these on a real Pana before relying on them:

1. Whether the registry caches manifests: if it does, manifest edits need a refresh to take effect.
2. That an `integer` query param really fails validation (inferred from the code, not run).
3. The criteria of the control-plane review for shared tricks.
4. ~~Whether any installed trick ships its own tests.~~ `com.pana.panas` (Python `unittest`) and `com.turbo.keypaste` (`node --test` and `agent-browser`) do; see [§10](#10-backend-unit-tests) and [§13](#13-end-to-end-tests).
5. That the server rewrites `{{CP_BASE_URL}}/sdk/trick.v3.js` inside a string in an inline script, which the mock switch in [§13](#13-end-to-end-tests) relies on. Inferred from `_rewrite_sdk_url`; confirm on a `.beta` install.
6. A per-call override of `TRICK_APP_SUPPORT` was not found; data isolation on the host relies on `.beta` installs.
7. The exact payload of `pana:theme` and `mano-trick-data-changed` was not re-read for this page; [Building a trick GUI §8](frontend.md#8-the-postmessage-contract) has what was read on Dec 5.
8. The SDK source was not on disk on the host, so its behaviour was not re-read for this page; [Building a trick GUI](frontend.md#3-the-sdk) has what was read on Dec 5.
