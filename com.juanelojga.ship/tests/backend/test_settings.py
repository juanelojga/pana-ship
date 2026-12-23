import json
import sqlite3
import tempfile
import unittest
from pathlib import Path
from typing import Any
from unittest.mock import patch

from app import trick


class Settings(unittest.TestCase):
    def setUp(self) -> None:
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = Path(folder.name)

    def call(self, name: str, **fields: object) -> dict[str, Any]:
        return trick.call(
            name, app_support=self.folder, env={"TRICK_CALLER_ROLE": "owner"}, payload=fields
        )

    def test_upgrade_requires_provider_but_new_install_defaults_to_pana(self) -> None:
        self.assertEqual(self.call("configuration")["settings"]["provider"], "pana")
        self.folder = self.folder / "old"
        self.folder.mkdir()
        with sqlite3.connect(self.folder / "data.db") as db:
            for script in trick.migrations[:-1]:
                db.executescript(script)
            db.execute("PRAGMA user_version=9")
        state = self.call("configuration")
        self.assertEqual(state["settings"]["provider"], "")
        settings = state["settings"]
        settings["provider"] = "pana"
        saved = self.call("settings_saved", revision=0, settings=json.dumps(settings))
        self.assertTrue(saved["ok"], saved)
        self.assertFalse(
            self.call("settings_saved", revision=0, settings=json.dumps(settings))["ok"]
        )
        self.assertEqual(self.call("configuration")["settings"]["provider"], "pana")

    def test_direct_connection_verifies_before_save_and_never_returns_key(self) -> None:

        spec = {
            "id": "",
            "name": "Team",
            "base": "https://api.example.com/v1",
            "format": "openai",
            "model": "test-chat",
        }
        key = "dummy-provider-value"
        with patch(
            "services.request",
            return_value={
                "choices": [{"finish_reason": "stop", "message": {"content": '{"ok":true}'}}]
            },
        ) as request:
            saved = self.call(
                "provider_saved", revision=0, provider=json.dumps(spec), key=key, test=False
            )
            self.assertTrue(saved["ok"], saved)
            self.assertEqual(request.call_args.args[1], "/v1/chat/completions")
            self.assertEqual(request.call_args.args[3]["Authorization"], "Bearer " + key)
            state = self.call("configuration")
            self.assertNotIn(key, json.dumps([saved, state]))
            self.assertNotIn(key.encode(), (self.folder / "data.db").read_bytes())
            spec["id"] = state["providers"][0]["id"]
            spec["base"] = "https://another.example.com/v1"
            self.assertFalse(
                self.call(
                    "provider_saved", revision=1, provider=json.dumps(spec), key="", test=False
                )["ok"]
            )
            self.assertEqual(request.call_count, 1)
        self.assertTrue(self.call("provider_removed", revision=1, provider=spec["id"])["ok"])
        self.assertEqual(self.call("configuration")["providers"], [])
