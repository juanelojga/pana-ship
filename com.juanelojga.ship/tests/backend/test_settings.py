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
            db.execute("INSERT INTO projects(id,prefix,repository) VALUES('a','APP','acme/app')")
            db.execute("INSERT INTO reviews(project,number) VALUES('a',7)")
        state = self.call("configuration")
        self.assertEqual(state["settings"]["provider"], "")
        with patch("subprocess.Popen") as start:
            result = self.call(
                "pr_review_started",
                approval="a" * 64,
                project="a",
                repository="acme/app",
                number=7,
                refresh=False,
            )
            self.assertIn("Choose a default provider", result["error"])
            start.assert_not_called()
        self.assertEqual(self.call("overview")["count"], 1)
        self.assertEqual(self.call("dashboard")["projects"][0]["repository"], "acme/app")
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

    def test_discover_models_without_storing_keys_or_trusting_invalid_results(self) -> None:
        key = "fake-discovery-key"
        spec = {
            "id": "",
            "name": "Team",
            "format": "anthropic",
            "base": "https://gateway.example/v1/",
            "model": "",
        }
        with patch(
            "services.request", return_value={"data": [{"id": "a"}, {"id": key}, {"id": "a"}]}
        ) as request:
            reply = self.call(
                "provider_saved", revision=0, provider=json.dumps(spec), key=key, test=True
            )
            self.assertEqual(reply["models"], ["a"])
            self.assertEqual(request.call_args.args[1], "/v1/models")
            self.assertEqual(request.call_args.args[3]["x-api-key"], key)
            spec["model"] = "a"
            request.return_value = {
                "content": [{"type": "text", "text": '{"ok":true}'}],
                "stop_reason": "max_tokens",
            }
            reply = self.call(
                "provider_saved", revision=0, provider=json.dumps(spec), key=key, test=False
            )
            self.assertFalse(reply["ok"])
            self.assertNotIn(key, json.dumps(reply))
        self.assertFalse((self.folder / "keys").exists())
        self.assertEqual(self.call("configuration")["providers"], [])

    def test_discovery_includes_every_page_and_rejects_repeated_cursors(self) -> None:
        spec = {
            "id": "",
            "name": "Team",
            "format": "anthropic",
            "base": "https://gateway.example/v1",
            "model": "",
        }
        first = {"data": [{"id": "org/a+b"}], "has_more": True, "last_id": "org/a+b"}
        last = {"data": [{"id": "z"}, {"id": "org/a+b"}], "has_more": False}
        with patch("services.request", side_effect=[first, last, first, first]) as request:
            reply = self.call(
                "provider_saved", revision=0, provider=json.dumps(spec), key="demo-key", test=True
            )
            self.assertEqual(reply["models"], ["org/a+b", "z"])
            self.assertEqual(request.call_args.args[1], "/v1/models?after_id=org%2Fa%2Bb")
            reply = self.call(
                "provider_saved", revision=0, provider=json.dumps(spec), key="demo-key", test=True
            )
            self.assertFalse(reply["ok"])

    def test_connection_saves_multiple_choices_and_probes_only_the_default(self) -> None:
        spec = {
            "id": "",
            "name": "Team",
            "format": "openai",
            "base": "https://gateway.example/v1",
            "model": "custom",
            "models": ["fast", "custom", "fast"],
        }
        with patch(
            "services.request",
            return_value={
                "choices": [{"finish_reason": "stop", "message": {"content": '{"ok":true}'}}]
            },
        ) as request:
            saved = self.call(
                "provider_saved", revision=0, provider=json.dumps(spec), key="demo-key", test=False
            )
            self.assertTrue(saved["ok"], saved)
            connection = self.call("configuration")["providers"][0]
            self.assertEqual(connection["model"], "custom")
            self.assertEqual(connection["models"], ["custom", "fast"])
            self.assertEqual(request.call_args.args[2]["model"], "custom")
            spec["id"] = saved["id"]
            for invalid in ("fast", [123], [" "], ["demo-key"]):
                reply = self.call(
                    "provider_saved",
                    revision=1,
                    provider=json.dumps(dict(spec, models=invalid)),
                    key="",
                    test=False,
                )
                self.assertFalse(reply["ok"])
            self.assertEqual(request.call_count, 1)

    def test_disallow_insecure_endpoints(self) -> None:
        spec = {"id": "", "name": "Service", "model": "demo", "format": "openai"}
        with patch("socket.create_connection") as connect:
            for base in (
                "http://api.example/v1",
                "https://127.0.0.1/v1",
                "https://api.example/v1?key=test",
                "https://user@api.example",
            ):
                reply = self.call(
                    "provider_saved",
                    revision=0,
                    provider=json.dumps(dict(spec, base=base)),
                    key="example-key",
                    test=True,
                )
                self.assertFalse(reply["ok"])
            connect.assert_not_called()
