"""Integration tests: install.sh, then the handlers the way Pana runs them
(bash scripts/run.sh, TRICK_* variables, 30 s, one JSON document on stdout),
plus the manifest checks the validator and the installer make."""

import json
import os
import subprocess
import tempfile
import unittest
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[2]
RUN = ROOT / "scripts" / "run.sh"
MANIFEST = json.loads((ROOT / "manifest.json").read_text())
TYPES = {"string", "integer", "number", "boolean"}


class Handlers(unittest.TestCase):
    def setUp(self) -> None:
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.data = Path(tmp.name) / "data"  # install.sh creates it
        self.env = {**os.environ, "TRICK_APP_SUPPORT": str(self.data)}
        for _ in range(2):  # install.sh must be safe to run again
            subprocess.run(["bash", ROOT / "install.sh"], env=self.env, check=True, timeout=30)

    def run_handler(self, kind: str, name: str, /, **values: object) -> dict[str, Any]:
        env = {**self.env, f"TRICK_{kind}": name}
        for key, value in values.items():
            if kind == "EVENT":
                env[f"TRICK_PAYLOAD_{key.upper()}"] = json.dumps(value)
            else:
                env[f"TRICK_PARAM_{key.upper()}"] = str(value)
        out = subprocess.run(
            ["bash", RUN],
            env=env,
            capture_output=True,
            text=True,
            check=True,
            timeout=30,
        )
        reply: dict[str, Any] = json.loads(out.stdout)  # the server's "invalid JSON" check
        return reply

    def test_add_list_remove(self) -> None:
        self.assertEqual(self.run_handler("QUERY", "list_notes"), {"ok": True, "items": []})
        added = self.run_handler("EVENT", "note_added", text="  Call the plumber ")
        self.assertTrue(added["ok"])
        items = self.run_handler("QUERY", "list_notes")["items"]
        self.assertEqual(items, [{"id": added["id"], "text": "Call the plumber"}])
        self.assertEqual(self.run_handler("EVENT", "note_removed", id=added["id"]), {"ok": True})
        self.assertEqual(self.run_handler("QUERY", "list_notes")["items"], [])

    def test_errors_are_ok_false(self) -> None:
        self.assertFalse(self.run_handler("EVENT", "note_added", text="   ")["ok"])
        self.assertFalse(self.run_handler("EVENT", "note_removed", id=999)["ok"])
        self.assertFalse(self.run_handler("QUERY", "nope")["ok"])

    def test_overview_counts(self) -> None:
        self.assertEqual(self.run_handler("QUERY", "overview"), {"ok": True, "count": 0})
        self.run_handler("EVENT", "note_added", text="Renew passport")
        self.assertEqual(self.run_handler("QUERY", "overview")["count"], 1)

    def test_uninstall_removes_the_data(self) -> None:
        self.run_handler("EVENT", "note_added", text="Renew passport")
        self.assertTrue(self.data.is_dir())
        subprocess.run(["bash", ROOT / "uninstall.sh"], env=self.env, check=True, timeout=30)
        self.assertFalse(self.data.exists())

    # pana:tests (npm run trick:add inserts handler tests above this line)


@unittest.skipIf(ROOT.name == "svelte-trick", "the unscaffolded template")
class Manifest(unittest.TestCase):
    """What validate_trick and the installer check (docs/testing.md §2)."""

    def test_required_fields_and_folder_name(self) -> None:
        for key in ("id", "name", "version", "entrypoint"):
            self.assertIn(key, MANIFEST)
        self.assertEqual(MANIFEST["id"], ROOT.name.removesuffix(".beta"))
        self.assertTrue((ROOT / MANIFEST["entrypoint"]).is_file(), "run npm run trick:build")

    def test_scripts_exist_and_are_executable(self) -> None:
        handlers = [
            s["handler"] for k in ("events", "queries") for s in MANIFEST.get(k, {}).values()
        ]
        for path in [*handlers, "install.sh", "uninstall.sh"]:
            self.assertTrue(os.access(ROOT / path, os.X_OK), f"{path} missing or not executable")

    def test_schema_types(self) -> None:
        for name, ev in MANIFEST.get("events", {}).items():
            for field, kind in ev.get("schema", {}).items():
                self.assertIn(kind, TYPES, f"{name}.{field}")
        for name, q in MANIFEST.get("queries", {}).items():
            for field, kind in q.get("params", {}).items():
                self.assertEqual(kind, "string", f"query param {name}.{field} arrives as a string")


if __name__ == "__main__":
    unittest.main()
