"""Tests for backend/pana_trick.py. They ship with every trick, so each copy is checked.
Run with backend/ on the path: bash tests/run.sh."""

import io
import json
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from typing import Any
from unittest import mock

from pana_trick import GENERIC_ERROR, Fail, Result, Trick

BACKEND = Path(__file__).resolve().parents[2] / "backend"


def make_trick(migrations: list[str] | None = None) -> Trick:
    trick = Trick(migrations or ["CREATE TABLE items(id INTEGER PRIMARY KEY, name TEXT NOT NULL)"])

    @trick.handler("add")
    def add() -> Result:
        name = trick.payload("name").strip()
        if not name:
            raise Fail("A name is needed.")
        with trick.db() as conn:
            return {"id": conn.execute("INSERT INTO items(name) VALUES (?)", (name,)).lastrowid}

    @trick.handler("count")
    def count() -> Result:
        with trick.db() as conn:
            return {"n": conn.execute("SELECT count(*) FROM items").fetchone()[0]}

    @trick.handler("add_then_crash")
    def add_then_crash() -> Result:
        with trick.db() as conn:
            conn.execute("INSERT INTO items(name) VALUES ('ghost')")
            raise RuntimeError("disk full")

    @trick.handler("nothing")
    def nothing() -> Result:
        return None

    @trick.handler("unserializable")
    def unserializable() -> Result:
        return {"when": object()}

    return trick


class TrickTest(unittest.TestCase):
    def setUp(self) -> None:
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.data = Path(tmp.name) / "app_support"  # does not exist yet: db() creates it
        self.trick = make_trick()

    def version(self) -> int:
        with sqlite3.connect(self.data / "data.db") as conn:
            return int(conn.execute("PRAGMA user_version").fetchone()[0])


class Replies(TrickTest):
    def test_result_is_merged_into_ok_true(self) -> None:
        self.assertEqual(self.trick.call("add", app_support=self.data, payload={"name": "a"}),
                         {"ok": True, "id": 1})  # fmt: skip
        self.assertEqual(self.trick.call("nothing", app_support=self.data), {"ok": True})

    def test_fail_is_shown_to_the_person(self) -> None:
        reply = self.trick.call("add", app_support=self.data, payload={"name": "  "})
        self.assertEqual(reply, {"ok": False, "error": "A name is needed."})

    def test_crash_is_logged_rolled_back_and_calm(self) -> None:
        err = io.StringIO()
        with mock.patch.object(sys, "stderr", err):
            reply = self.trick.call("add_then_crash", app_support=self.data)
        self.assertEqual(reply, {"ok": False, "error": GENERIC_ERROR})
        self.assertIn("disk full", err.getvalue())
        self.assertEqual(self.trick.call("count", app_support=self.data)["n"], 0)

    def test_unserializable_result_still_one_json_document(self) -> None:
        with mock.patch.object(sys, "stderr", io.StringIO()):
            reply = self.trick.call("unserializable", app_support=self.data)
        self.assertEqual(reply, {"ok": False, "error": GENERIC_ERROR})

    def test_result_cannot_override_ok(self) -> None:
        trick = Trick()
        trick.handler("x")(lambda: {"ok": False, "items": []})
        self.assertEqual(trick.call("x", app_support=self.data), {"ok": True, "items": []})

    def test_non_finite_result_still_valid_json(self) -> None:
        trick = Trick()
        trick.handler("x")(lambda: {"v": float("nan")})
        with mock.patch.object(sys, "stderr", io.StringIO()):
            reply = trick.call("x", app_support=self.data)
        self.assertEqual(reply, {"ok": False, "error": GENERIC_ERROR})

    def test_unknown_handler(self) -> None:
        self.assertFalse(self.trick.call("nope", app_support=self.data)["ok"])

    def test_registering_twice_is_a_bug(self) -> None:
        with self.assertRaises(ValueError):
            self.trick.handler("add")(lambda: None)

    def test_run_prints_one_line_of_json(self) -> None:
        out = io.StringIO()
        trick = Trick(env={})
        trick.handler("hi")(lambda: {"msg": "hello"})
        with redirect_stdout(out):
            trick.run(["hi"])
        self.assertEqual(out.getvalue().splitlines(), ['{"ok": true, "msg": "hello"}'])


class Input(TrickTest):
    def reply(
        self, payload: object = None, param: str | None = None, kind: type[Any] = str
    ) -> dict[str, Any]:
        trick = Trick()
        if param is None:
            trick.handler("x")(lambda: {"value": trick.payload("v", kind)})
            return trick.call("x", app_support=self.data, payload={"v": payload})
        trick.handler("x")(lambda: {"value": trick.param("v", kind)})
        return trick.call("x", app_support=self.data, params={"v": param})

    def test_payload_is_decoded_and_typed(self) -> None:
        self.assertEqual(self.reply('say "hi"'), {"ok": True, "value": 'say "hi"'})
        self.assertEqual(self.reply(3, kind=int)["value"], 3)
        self.assertEqual(self.reply(3, kind=float)["value"], 3.0)
        self.assertEqual(self.reply([1], kind=list)["value"], [1])
        self.assertEqual(self.reply({"a": 1}, kind=dict)["value"], {"a": 1})

    def test_payload_wrong_type_fails(self) -> None:
        self.assertEqual(self.reply(1), {"ok": False, "error": "v must be text."})
        self.assertEqual(self.reply(True, kind=int)["ok"], False)
        self.assertEqual(self.reply(1.5, kind=int)["ok"], False)
        self.assertEqual(self.reply(float("nan"), kind=float)["ok"], False)
        self.assertEqual(self.reply(float("inf"), kind=float)["ok"], False)

    def test_payload_missing_and_default(self) -> None:
        trick = Trick(env={})
        with self.assertRaisesRegex(Fail, "Missing v"):
            trick.payload("v")
        self.assertEqual(trick.payload("v", default="x"), "x")
        self.assertEqual(trick.payload("v", int, default=0), 0)

    def test_payload_bad_json_fails(self) -> None:
        with self.assertRaisesRegex(Fail, "not valid JSON"):
            Trick(env={"TRICK_PAYLOAD_V": "{"}).payload("v")

    def test_params_are_converted(self) -> None:
        self.assertEqual(self.reply(param="7", kind=int)["value"], 7)
        self.assertEqual(self.reply(param="0.5", kind=float)["value"], 0.5)
        self.assertIs(self.reply(param="Yes", kind=bool)["value"], True)
        self.assertIs(self.reply(param="off", kind=bool)["value"], False)
        self.assertEqual(self.reply(param=" raw ")["value"], " raw ")

    def test_bad_param_fails(self) -> None:
        reply = self.reply(param="seven", kind=int)
        self.assertEqual(reply, {"ok": False, "error": "v must be a whole number."})
        self.assertFalse(self.reply(param="maybe", kind=bool)["ok"])
        self.assertFalse(self.reply(param="nan", kind=float)["ok"])
        self.assertFalse(self.reply(param="inf", kind=float)["ok"])

    def test_param_default_and_unsupported_kind(self) -> None:
        trick = Trick(env={})
        self.assertEqual(trick.param("page", int, default=1), 1)
        with self.assertRaises(TypeError):
            trick.param("v", list)


class Migrations(TrickTest):
    def test_applied_once_and_db_folder_created(self) -> None:
        self.trick.call("add", app_support=self.data, payload={"name": "a"})
        self.trick.call("add", app_support=self.data, payload={"name": "b"})
        self.assertEqual(self.version(), 1)
        self.assertEqual(self.trick.call("count", app_support=self.data)["n"], 2)

    def test_new_migrations_run_on_an_old_database(self) -> None:
        self.trick.call("add", app_support=self.data, payload={"name": "a"})
        newer = make_trick(
            [*self.trick.migrations, "ALTER TABLE items ADD COLUMN done INTEGER NOT NULL DEFAULT 0"]
        )
        self.assertEqual(newer.call("count", app_support=self.data)["n"], 1)
        self.assertEqual(self.version(), 2)

    def test_a_failing_migration_changes_nothing(self) -> None:
        broken = make_trick(
            ["CREATE TABLE items(id INTEGER PRIMARY KEY, name TEXT); CREATE TABLE oops(;"]
        )
        with mock.patch.object(sys, "stderr", io.StringIO()):
            self.assertFalse(broken.call("count", app_support=self.data)["ok"])
        self.assertEqual(self.version(), 0)
        with sqlite3.connect(self.data / "data.db") as conn:
            tables = conn.execute("SELECT name FROM sqlite_master").fetchall()
        self.assertEqual(tables, [])

    def test_migrate_flag_for_install_sh(self) -> None:
        script = "from pana_trick import Trick; Trick(['CREATE TABLE t(x)']).run()"
        env = {"TRICK_APP_SUPPORT": str(self.data), "PYTHONPATH": str(BACKEND)}
        for _ in range(2):  # safe to run again
            p = subprocess.run(
                [sys.executable, "-c", script, "--migrate"],
                env=env, capture_output=True, text=True, check=True,
            )  # fmt: skip
            self.assertEqual(p.stdout, "")
        self.assertEqual(self.version(), 1)

    def test_rows_are_sqlite_rows(self) -> None:
        with Trick(env={"TRICK_APP_SUPPORT": str(self.data)}).db() as conn:
            row = conn.execute("SELECT 1 AS one").fetchone()
        self.assertEqual(dict(row), {"one": 1})

    def test_reply_is_valid_json_for_every_path(self) -> None:
        for name in ("add", "count", "nothing", "nope"):
            with mock.patch.object(sys, "stderr", io.StringIO()):
                json.loads(self.trick.respond(name))  # must not raise


if __name__ == "__main__":
    unittest.main()
