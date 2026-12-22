"""Integration tests: run handlers exactly as the server does (bash, env vars, cwd,
30 s limit, one JSON document on stdout), plus the manifest checks the validator
and the server make."""

import json
import os
import subprocess
import tempfile
import unittest
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[2]
MANIFEST = json.loads((ROOT / "manifest.json").read_text())
TYPES = {"string", "integer", "number", "boolean"}


def call(kind: str, name: str, data: dict[str, object], app_support: str) -> dict[str, Any]:
    spec = MANIFEST["events" if kind == "event" else "queries"][name]
    env = {**os.environ, "TRICK_ID": MANIFEST["id"], "TRICK_APP_SUPPORT": app_support}
    if kind == "event":
        env["TRICK_EVENT"] = name
        env.update({f"TRICK_PAYLOAD_{k.upper()}": json.dumps(v) for k, v in data.items()})
    else:
        env["TRICK_QUERY"] = name
        env.update({f"TRICK_PARAM_{k.upper()}": str(v) for k, v in data.items()})
    p = subprocess.run(
        ["bash", spec["handler"]],
        cwd=ROOT,
        env=env,
        capture_output=True,
        text=True,
        timeout=30,
        check=False,  # the exit code is asserted below, with stderr
    )
    assert p.returncode == 0, f"{name} exited {p.returncode}: {p.stderr}"
    reply: dict[str, Any] = json.loads(p.stdout)  # the server's "invalid JSON" check
    return reply


class HandlersTest(unittest.TestCase):
    def setUp(self) -> None:
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.data = tmp.name
        env = {**os.environ, "TRICK_APP_SUPPORT": self.data}
        for _ in range(2):  # install.sh must be idempotent
            subprocess.run(["bash", "install.sh"], cwd=ROOT, env=env, check=True, timeout=30)

    def test_round_trip(self) -> None:
        self.assertTrue(call("event", "note_added", {"text": "Milk"}, self.data)["ok"])
        items = call("query", "list_notes", {}, self.data)["items"]
        self.assertEqual([n["text"] for n in items], ["Milk"])

    def test_bad_input_still_exits_zero(self) -> None:
        self.assertFalse(call("event", "note_added", {"text": ""}, self.data)["ok"])


class ManifestTest(unittest.TestCase):
    def test_required_fields_and_folder_name(self) -> None:
        for key in ("id", "name", "version"):
            self.assertIn(key, MANIFEST)
        self.assertEqual(MANIFEST["id"], ROOT.name.removesuffix(".beta"))

    def test_scripts_exist_and_are_executable(self) -> None:
        scripts = [
            s["handler"] for k in ("events", "queries") for s in MANIFEST.get(k, {}).values()
        ]
        for path in [*scripts, "install.sh", "uninstall.sh"]:
            self.assertTrue(os.access(ROOT / path, os.X_OK), f"{path} missing or not executable")

    def test_schema_types(self) -> None:
        for name, ev in MANIFEST.get("events", {}).items():
            for field, t in ev.get("schema", {}).items():
                self.assertIn(t, TYPES, f"{name}.{field}")
        for name, q in MANIFEST.get("queries", {}).items():
            for field, t in q.get("params", {}).items():
                self.assertEqual(t, "string", f"query param {name}.{field} arrives as a string")


if __name__ == "__main__":
    unittest.main()
