"""Generate a single additive migration for a new indexed Django BooleanField."""

import ast
import base64
import re
from pathlib import PurePosixPath
from urllib.parse import quote

import services
from board import Data
from fixes import encode_files
from pana_trick import Fail

CONTENTS_LIMIT = 1000
LAST_NUMBER = 9999
FLAG = "models.BooleanField(default=False, db_index=True)"


def flags(text: str) -> dict[str, dict[str, str]]:
    # Inspect syntax only. Never import or run the repository's models.
    return {
        node.name: {
            target.id: ast.unparse(stmt.value)
            for stmt in node.body
            if isinstance(stmt, ast.Assign)
            for target in stmt.targets
            if isinstance(target, ast.Name)
        }
        for node in ast.parse(text).body
        if isinstance(node, ast.ClassDef)
        and any(ast.unparse(b) == "models.Model" for b in node.bases)
    }


def migration(
    root: str, sha: str, diff: Data, path: str, *, before: str, after: str
) -> dict[str, str]:
    folder = PurePosixPath(path).parent
    app = folder.name
    old = flags(before)
    new = flags(after)
    added = [(model, key) for model in old for key in new.get(model, {}) if key not in old[model]]
    if len(added) != 1 or not re.fullmatch("[a-z][a-z0-9_]*", app):
        raise Fail("Expected a single new Django flag.")
    model, field = added[0]
    if (
        new[model][field] != FLAG
        or not re.fullmatch("[A-Za-z][A-Za-z0-9_]*", model)
        or not re.fullmatch("[a-z][a-z0-9_]*", field)
    ):
        raise Fail("Unsupported Django field.")
    directory = str(folder / "migrations")
    entries = services.github(f"{root}/contents/{quote(directory)}?ref={sha}")
    if not isinstance(entries, list) or len(entries) >= CONTENTS_LIMIT:
        raise Fail("Cannot verify the migration history.")
    names = sorted(
        e["name"] for e in entries if e["name"].endswith(".py") and e["name"] != "__init__.py"
    )
    if not names or not all(re.fullmatch(r"[0-9]{4}_[A-Za-z0-9_]+\.py", n) for n in names):
        raise Fail("Expected numbered Django migrations.")
    latest = names[-1]
    number = int(latest[:4])
    if (
        f"{directory}/{latest}" not in diff
        or number >= LAST_NUMBER
        or sum(n[:4] == latest[:4] for n in names) != 1
    ):
        raise Fail("Review the latest unambiguous Django migration before adding a flag.")
    name = f"{directory}/{number + 1:04d}_{model.lower()}_{field}.py"
    script = f'''from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("{app}", "{latest[:-3]}")]

    operations = [
        migrations.AddField(
            model_name="{model.lower()}",
            name="{field}",
            field={FLAG},
        ),
    ]
'''
    return encode_files({name: script})[0]


def include(
    root: str, sha: str, diff: Data, originals: dict[str, str], files: list[dict[str, str]]
) -> None:
    for file in files[1:]:
        path = file["path"]
        if not path.endswith("/models.py"):
            continue
        before = originals[path]
        after = base64.b64decode(file["contents"]).decode()
        if after.count(FLAG) <= before.count(FLAG):
            continue
        if any("/migrations/" in f["path"] for f in files):
            raise Fail("Keep existing Django migrations unchanged.")
        files.append(migration(root, sha, diff, path, before=before, after=after))
