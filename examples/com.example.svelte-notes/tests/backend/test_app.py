"""Unit tests: each handler in-process with trick.call(), against a temp data folder.
Run with backend/ on the path: bash tests/run.sh."""

import tempfile
import unittest
from unittest import mock

from app import trick


class NotesTest(unittest.TestCase):
    def setUp(self) -> None:
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.data = tmp.name

    def test_add_then_list(self) -> None:
        added = trick.call("note_added", app_support=self.data, payload={"text": " Milk "})
        self.assertEqual(added, {"ok": True, "id": 1})
        listed = trick.call("list_notes", app_support=self.data)
        self.assertEqual(listed["items"], [{"id": 1, "text": "Milk"}])

    def test_text_is_stored_as_sent(self) -> None:
        text = 'say "hi"\nñandú'
        trick.call("note_added", app_support=self.data, payload={"text": text})
        listed = trick.call("list_notes", app_support=self.data)
        self.assertEqual(listed["items"][0]["text"], text)

    def test_blank_note_is_a_business_error(self) -> None:
        reply = trick.call("note_added", app_support=self.data, payload={"text": "   "})
        self.assertEqual(reply, {"ok": False, "error": "A note needs some text."})

    def test_id_must_be_a_whole_number(self) -> None:
        reply = trick.call("note_removed", app_support=self.data, payload={"id": "1"})
        self.assertFalse(reply["ok"])

    def test_removing_a_missing_note(self) -> None:
        reply = trick.call("note_removed", app_support=self.data, payload={"id": 42})
        self.assertEqual(reply, {"ok": False, "error": "That note no longer exists."})

    def test_crash_becomes_ok_false(self) -> None:
        with (
            mock.patch.object(trick, "db", side_effect=RuntimeError("disk full")),
            mock.patch("sys.stderr"),
        ):
            reply = trick.call("list_notes", app_support=self.data)
        self.assertFalse(reply["ok"])


if __name__ == "__main__":
    unittest.main()
