"""Unit tests: each handler in-process with trick.call(), against a temp data folder.
Run with backend/ on the path: bash tests/run.sh."""

import json
import tempfile
import unittest
from unittest import mock

from app import trick


class AppTest(unittest.TestCase):
    def setUp(self) -> None:
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.data = tmp.name

    def test_add_then_list(self) -> None:
        reply = trick.call("note_added", app_support=self.data, payload={"text": "Milk"})
        self.assertEqual(reply, {"ok": True})
        items = trick.call("list_notes", app_support=self.data)["items"]
        self.assertEqual([n["text"] for n in items], ["Milk"])

    def test_payload_is_decoded(self) -> None:
        trick.call("note_added", app_support=self.data, payload={"text": 'say "hi"'})
        items = trick.call("list_notes", app_support=self.data)["items"]
        self.assertEqual(items[0]["text"], 'say "hi"')

    def test_blank_note_is_a_business_error(self) -> None:
        reply = trick.call("note_added", app_support=self.data, payload={"text": "   "})
        self.assertEqual(reply, {"ok": False, "error": "A note needs some text."})

    def test_crash_becomes_ok_false(self) -> None:
        with (
            mock.patch.object(trick, "db", side_effect=RuntimeError("disk full")),
            mock.patch("sys.stderr"),
        ):
            reply = trick.call("list_notes", app_support=self.data)
        self.assertFalse(reply["ok"])

    def test_unknown_handler(self) -> None:
        self.assertFalse(trick.call("nope", app_support=self.data)["ok"])

    def test_reply_is_one_json_document(self) -> None:
        json.loads(trick.respond("nope"))  # what Pana reads from stdout


if __name__ == "__main__":
    unittest.main()
