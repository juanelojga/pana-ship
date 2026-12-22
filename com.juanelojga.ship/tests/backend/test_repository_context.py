import base64
import json
import unittest
from unittest.mock import patch
from urllib.parse import unquote

import repository_context
from board import Data

ROOT = "/repos/acme/app"
HEAD = "a" * 40
BASE = "c" * 40
PR = {"base": {"sha": BASE}, "head": {"sha": HEAD}}


class RepositoryContext(unittest.TestCase):
    def setUp(self) -> None:
        self.tree: dict[str, dict[str, str]] = {HEAD: {}, BASE: {}}
        self.reads: list[str] = []

    def github(self, path: str) -> Data:
        assert path.startswith(ROOT)
        if "/git/trees/" in path:
            sha = path.removeprefix(ROOT + "/git/trees/").removesuffix("?recursive=1")
            return {
                "tree": [
                    {"path": name, "mode": "100644", "type": "blob", "size": len(content)}
                    for name, content in self.tree[sha].items()
                ]
            }
        name, sha = path.removeprefix(ROOT + "/contents/").split("?ref=")
        name = unquote(name)
        self.reads.append(name)
        raw = self.tree[sha][name].encode()
        return {"encoding": "base64", "content": base64.b64encode(raw).decode()}

    def collect(self, name: str, previous: str | None = None) -> Data:
        with patch("services.github", side_effect=self.github):
            return repository_context.collect(
                ROOT, PR, {name: {"from": previous, "patch": "@@ -2 +2 @@\n-old\n+new"}}
            )

    def test_revision_sources_across_rename(self) -> None:
        self.tree[BASE] = {"old.py": "# before\nold"}
        self.tree[HEAD] = {"new name.py": "# after\nnew", "docs/usage.md": "intro"}
        result = self.collect("new name.py", "old.py")
        self.assertNotIn("docs/usage.md", result["paths"])
        self.assertEqual(
            result["files"]["new name.py"], {"base": "# before\nold", "head": "# after\nnew"}
        )

    def test_reads_imports_callers_and_tests_but_omits_unrelated_bodies(self) -> None:
        self.tree[HEAD] = {
            "src/lib.py": "from .rules import default\ndef value(): return default",
            "src/rules.py": "default = 42",
            "src/main.py": "from src.lib import value\nprint(value())",
            "tests/test_lib.py": "from src import lib\nassert lib.value()",
            "src/unrelated.py": "x = 0",
        }
        result = self.collect("src/lib.py")
        self.assertEqual(result["dependencies"]["src/lib.py"], ["src/rules.py"])
        for name in ("src/main.py", "tests/test_lib.py"):
            self.assertEqual(result["dependencies"][name], ["src/lib.py"])
        self.assertEqual(result["files"]["src/rules.py"]["head"], "default = 42")
        self.assertNotIn("src/unrelated.py", result["files"])

    def test_imports_and_manifests_cannot_add_excluded_files_to_context(self) -> None:
        self.tree[HEAD] = {
            "app.ts": 'import logo from "./logo.svg"; import data from "./data.json"',
            "logo.svg": "image",
            "data.json": "{}",
            "package.json": "{}",
            "requirements.txt": "pkg",
            "test.config.js": "config",
        }
        result = self.collect("app.ts")
        self.assertEqual(result["paths"], ["app.ts"])
        self.assertEqual(result["dependencies"]["app.ts"], [])
        self.assertEqual(self.reads, ["app.ts"])

    def test_typescript_reexports_and_index_imports(self) -> None:
        self.tree[HEAD] = {
            "app/ui.tsx": 'import { value } from "./lib"',
            "app/lib/index.ts": 'export { value } from "../data.js"',
            "app/data.ts": "export const value = 1",
        }
        result = self.collect("app/lib/index.ts")
        self.assertEqual(result["dependencies"]["app/ui.tsx"], ["app/lib/index.ts"])
        self.assertEqual(result["dependencies"]["app/lib/index.ts"], ["app/data.ts"])

    def test_does_not_read_secrets_and_skips_sensitive_bodies(self) -> None:
        self.tree[HEAD] = {
            ".env": "private",
            "secrets.py": "private",
            "src/credentials.ts": "private",
            "auth.py": 'password = "private"',
        }
        result = self.collect("auth.py")
        self.assertEqual(self.reads, ["auth.py"])
        self.assertNotIn("private", json.dumps(result))
        self.assertTrue(result["limitations"])

    def test_file_and_prompt_budgets_and_hunk_context(self) -> None:
        self.tree[HEAD] = {f"src/lib_{i}.py": "import main" for i in range(1000)}
        self.tree[HEAD]["src/main.py"] = "header\nnew\n" + "other lines\n" * 3000
        result = self.collect("src/main.py")
        self.assertLessEqual(len(self.reads), 24)
        self.assertLessEqual(len(json.dumps(result)), 120000)
        self.assertIn("header\nnew", result["files"]["src/main.py"]["head"])
        self.assertTrue(result["limitations"])

    def test_excluded_rename_cannot_return_as_a_related_source(self) -> None:
        self.tree[HEAD] = {"main.py": "import tests", "tests/test_new.py": "hidden"}
        with patch("services.github", side_effect=self.github):
            result = repository_context.collect(
                ROOT, PR, {"main.py": {"patch": "@@ -1 +1 @@"}}, excluded={"tests/test_new.py"}
            )
        self.assertNotIn("tests/test_new.py", self.reads)
        self.assertNotIn("tests/test_new.py", result["paths"])

    def test_unavailable_tree(self) -> None:
        with patch("services.github", side_effect=OSError):
            result = repository_context.collect(ROOT, PR, {"lib.py": {"patch": "x"}})
        self.assertEqual(result["files"], {})
        self.assertTrue(result["limitations"])

    def test_imports_cannot_pull_unrelated_private_data_into_prompt(self) -> None:
        self.tree[HEAD] = {
            "feature.ts": 'import data from "./clients.csv"',
            "clients.csv": "private customer data",
        }
        result = self.collect("feature.ts")
        self.assertNotIn("clients.csv", self.reads)
        self.assertNotIn("private customer data", json.dumps(result))

    def test_late_change_is_visible_in_an_excerpt(self) -> None:
        self.tree[HEAD] = {"lib.py": "early\n" * 3000 + "changed here\n"}
        with patch("services.github", side_effect=self.github):
            result = repository_context.collect(
                ROOT, PR, {"lib.py": {"patch": "@@ -3001 +3001 @@\n-old\n+changed here"}}
            )
        self.assertIn("changed here", result["files"]["lib.py"]["head"])
        self.assertTrue(result["limitations"])
