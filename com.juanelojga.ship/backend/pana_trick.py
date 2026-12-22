"""pana_trick: the handler side of a Pana trick, standard library only.

Copied from templates/svelte-trick/backend/. Do not edit a copy: change the
template and run `npm run trick:sync-py`. The contract it implements is in
docs/backend.md.

    trick = Trick(migrations=["CREATE TABLE notes(id INTEGER PRIMARY KEY, text TEXT NOT NULL)"])

    @trick.handler("note_added")
    def note_added() -> Result:
        text = trick.payload("text").strip()
        if not text:
            raise Fail("A note needs some text.")
        with trick.db() as conn:
            return {"id": conn.execute("INSERT INTO notes(text) VALUES (?)", (text,)).lastrowid}

    if __name__ == "__main__":
        trick.run()
"""

import json
import math
import os
import sqlite3
import sys
import traceback
from collections.abc import Callable, Iterator, Mapping, Sequence
from contextlib import contextmanager
from pathlib import Path
from typing import Any, Final, overload

__all__ = ["Fail", "Result", "Trick"]

VERSION: Final = "1"
GENERIC_ERROR: Final = "Something went wrong. Try again."

type Result = Mapping[str, object] | None
"""What a handler returns: sent as {"ok": true, **result}. None sends {"ok": true}."""


class Fail(Exception):  # noqa: N818  (it reads as `raise Fail("...")`)
    """An error the person should see: sent as {"ok": false, "error": message}."""

    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message


class _Missing:
    def __repr__(self) -> str:
        return "MISSING"


_MISSING: Final = _Missing()
_TRUE: Final = frozenset({"1", "true", "yes", "on"})
_FALSE: Final = frozenset({"0", "false", "no", "off", ""})
_NAMES: Final = {
    str: "text",
    int: "a whole number",
    float: "a number",
    bool: "true or false",
    list: "a list",
    dict: "an object",
}


def _matches(value: object, kind: type) -> bool:
    if kind is float:  # NaN and Infinity are no number a JSON reply can carry
        if isinstance(value, float):
            return math.isfinite(value)
        return isinstance(value, int) and not isinstance(value, bool)
    if kind is int:
        return isinstance(value, int) and not isinstance(value, bool)
    return isinstance(value, kind)


class Trick:
    """One trick's handlers, input, database and entry point."""

    def __init__(
        self,
        migrations: Sequence[str] = (),
        env: Mapping[str, str] | None = None,
    ) -> None:
        """migrations: SQL scripts run once each, in order, tracked by PRAGMA user_version.
        Only ever append to the list: never edit or reorder a migration that has shipped."""
        self.migrations = tuple(migrations)
        self._handlers: dict[str, Callable[[], Result]] = {}
        self._env: Mapping[str, str] = os.environ if env is None else env

    @property
    def env(self) -> Mapping[str, str]:
        """The handler's environment (TRICK_ID, TRICK_CALLER_ROLE, ...)."""
        return self._env

    # Handlers -----------------------------------------------------------------

    def handler(self, name: str) -> Callable[[Callable[[], Result]], Callable[[], Result]]:
        """Register a function as the handler of the event or query `name`."""

        def register(fn: Callable[[], Result]) -> Callable[[], Result]:
            if name in self._handlers:
                raise ValueError(f"handler {name!r} is registered twice")
            self._handlers[name] = fn
            return fn

        return register

    # Input --------------------------------------------------------------------

    @overload
    def payload(self, key: str) -> str: ...
    @overload
    def payload(self, key: str, *, default: str) -> str: ...
    @overload
    def payload[T](self, key: str, kind: type[T]) -> T: ...
    @overload
    def payload[T](self, key: str, kind: type[T], *, default: T) -> T: ...

    def payload(self, key: str, kind: type[Any] = str, *, default: object = _MISSING) -> Any:
        """An event field (TRICK_PAYLOAD_<KEY>, JSON-encoded), checked against `kind`.
        A missing or mistyped field raises Fail, unless `default` is given for missing."""
        raw = self._env.get(f"TRICK_PAYLOAD_{key.upper()}")
        if raw is None:
            if default is _MISSING:
                raise Fail(f"Missing {key}.")
            return default
        try:
            value = json.loads(raw)
        except json.JSONDecodeError:
            raise Fail(f"{key} is not valid JSON.") from None
        if not _matches(value, kind):
            raise Fail(f"{key} must be {_NAMES.get(kind, kind.__name__)}.")
        return float(value) if kind is float else value

    @overload
    def param(self, key: str) -> str: ...
    @overload
    def param(self, key: str, *, default: str) -> str: ...
    @overload
    def param[T](self, key: str, kind: type[T]) -> T: ...
    @overload
    def param[T](self, key: str, kind: type[T], *, default: T) -> T: ...

    def param(self, key: str, kind: type[Any] = str, *, default: object = _MISSING) -> Any:
        """A query param (TRICK_PARAM_<KEY>, always a raw string), converted to `kind`:
        str, int, float or bool ("1/true/yes/on", "0/false/no/off")."""
        if kind not in (str, int, float, bool):
            raise TypeError(f"param() converts to str, int, float or bool, not {kind!r}")
        raw = self._env.get(f"TRICK_PARAM_{key.upper()}")
        if raw is None:
            if default is _MISSING:
                raise Fail(f"Missing {key}.")
            return default
        if kind is str:
            return raw
        if kind is bool:
            word = raw.strip().lower()
            if word in _TRUE | _FALSE:
                return word in _TRUE
        else:
            try:
                value = kind(raw)
            except ValueError:
                pass
            else:
                if _matches(value, kind):  # rejects "nan" and "inf"
                    return value
        raise Fail(f"{key} must be {_NAMES[kind]}.")

    # Storage ------------------------------------------------------------------

    @property
    def data_dir(self) -> Path:
        """The trick's private folder (TRICK_APP_SUPPORT), created if needed."""
        folder = Path(self._env["TRICK_APP_SUPPORT"])
        folder.mkdir(parents=True, exist_ok=True)
        return folder

    @contextmanager
    def db(self) -> Iterator[sqlite3.Connection]:
        """A connection to data.db, migrated, inside one transaction: commits when the
        block ends, rolls back if it raises, and always closes. Rows are sqlite3.Row."""
        conn = sqlite3.connect(self.data_dir / "data.db", autocommit=True)
        try:
            conn.row_factory = sqlite3.Row
            conn.execute("PRAGMA foreign_keys = ON")
            self._migrate(conn)
            # IMMEDIATE takes the write lock up front: a read-then-write block then waits
            # out the busy timeout instead of failing at once with "database is locked".
            conn.execute("BEGIN IMMEDIATE")
            try:
                yield conn
            except BaseException:
                conn.execute("ROLLBACK")
                raise
            conn.execute("COMMIT")
        finally:
            conn.close()

    def _migrate(self, conn: sqlite3.Connection) -> None:
        def version() -> int:
            row = conn.execute("PRAGMA user_version").fetchone()
            return int(row[0])

        if version() >= len(self.migrations):
            return
        conn.execute("BEGIN IMMEDIATE")  # one writer migrates; the others wait, then see it done
        try:
            start = version()
            for number, script in enumerate(self.migrations[start:], start=start + 1):
                conn.executescript(script)
                conn.execute(f"PRAGMA user_version = {number:d}")
            conn.execute("COMMIT")
        except BaseException:
            conn.execute("ROLLBACK")
            raise

    # Output -------------------------------------------------------------------

    def log(self, message: str) -> None:
        """Write to stderr, which goes to the server log (never to the person)."""
        print(message, file=sys.stderr)

    def respond(self, name: str) -> str:
        """Run handler `name` and return its reply: always exactly one JSON document."""
        fn = self._handlers.get(name)
        if fn is None:
            return json.dumps({"ok": False, "error": f"Unknown handler {name!r}."})
        try:
            reply = {"ok": True, **(fn() or {})}
            reply["ok"] = True  # a result's own "ok" never turns success into failure
            return json.dumps(reply, allow_nan=False)
        except Fail as e:
            return json.dumps({"ok": False, "error": e.message})
        except Exception:  # the detail goes to the log, the person sees something calm
            self.log(f"{name}: {traceback.format_exc()}")
            return json.dumps({"ok": False, "error": GENERIC_ERROR})

    def run(self, argv: Sequence[str] | None = None) -> None:
        """The entry point: `app.py <handler>` prints the reply and exits 0;
        `app.py --migrate` applies pending migrations (for install.sh)."""
        args = sys.argv[1:] if argv is None else argv
        name = args[0] if args else ""
        if name == "--migrate":
            with self.db():
                return
        print(self.respond(name))

    # Tests --------------------------------------------------------------------

    def call(
        self,
        name: str,
        *,
        app_support: str | os.PathLike[str],
        payload: Mapping[str, object] | None = None,
        params: Mapping[str, object] | None = None,
        env: Mapping[str, str] | None = None,
    ) -> dict[str, Any]:
        """Run a handler in-process as Pana would and return the parsed reply.
        Payload values are JSON-encoded and params turned into strings, like the server."""
        values = {"TRICK_APP_SUPPORT": os.fspath(app_support), **(env or {})}
        for key, value in (payload or {}).items():
            values[f"TRICK_PAYLOAD_{key.upper()}"] = json.dumps(value)
        for key, value in (params or {}).items():
            text = str(value).lower() if isinstance(value, bool) else str(value)
            values[f"TRICK_PARAM_{key.upper()}"] = text
        saved, self._env = self._env, values
        try:
            reply: dict[str, Any] = json.loads(self.respond(name))
        finally:
            self._env = saved
        return reply
