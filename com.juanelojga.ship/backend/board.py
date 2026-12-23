"""Access the shared Board through Pana's collaboration command."""

import json
import re
import subprocess
from typing import Any

from pana_trick import Fail

type Data = dict[str, Any]


def query(name: str, **params: str) -> Data:
    return command("query", name, *(f"{k}={v}" for k, v in params.items()))


def event(name: str, **payload: object) -> Data:
    return command("event", name, json.dumps({**payload, "via": "Ship"}, ensure_ascii=False))


def command(kind: str, name: str, *params: str) -> Data:
    args = ["/opt/mano/system/scripts/collab-trick", kind, "com.camila.board", name]
    try:
        result = subprocess.run(  # noqa: S603
            [*args, *params],
            capture_output=True,
            text=True,
            check=True,
            timeout=20,
        )
        data = json.loads(result.stdout)
        if isinstance(data, dict) and not data.get("error") and data.get("ok") is not False:
            return data
    except (OSError, ValueError, subprocess.SubprocessError):
        pass
    raise Fail("Board is unavailable. Check your Board share and try again.")


def valid_repo(value: str) -> bool:
    return bool(re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9-]*/[a-zA-Z0-9_.-]+", value)) and value.split(
        "/"
    )[1] not in {".", ".."}


def projects() -> list[tuple[str, str, str]]:
    entries = query("boards").get("boards")
    if not isinstance(entries, list):
        raise Fail("Board did not return a project list.")
    result = []
    for item in entries:
        prefix = item["prefix"].upper()
        repo = (item.get("github_sync") or {}).get("repo") or ""
        result.append((str(item["id"]), prefix, repo if valid_repo(repo) else ""))
    return result


def ticket_key(prefix: str, pr: Data) -> str:
    matches = re.findall(
        r"(?<![A-Z0-9])" + re.escape(prefix) + r"-[0-9]+(?![A-Z0-9])",
        (pr["head"]["ref"] + " " + pr["title"]).upper(),
    )
    return matches[0] if len(set(matches)) == 1 else ""


BOARD_VIEWS = 2


class MissingRequirements(Fail):
    """Board responded but no longer has requirements for this ticket."""


class Tickets:
    def __init__(self, project: str) -> None:
        self.project = project
        self.ids: dict[str, str] = {}
        self.parents: dict[str, str] = {}
        self.loaded = 0
        self.cards: dict[str, Data] = {}

    def load(self) -> None:
        options = {"archived": "1"} if self.loaded else {}
        board = query("board", board_id=self.project, **options)
        for lane in board["lanes"]:
            for card in lane["cards"]:
                self.ids[card["key"]] = str(card["id"])
                for sub in card.get("subs") or []:
                    self.parents[sub["key"]] = str(card["id"])
        self.loaded += 1

    def get(self, key: str) -> Data:
        if key in self.cards:
            return self.cards[key]
        while key not in self.ids and key not in self.parents and self.loaded < BOARD_VIEWS:
            self.load()
        if key in self.parents and key not in self.ids:
            parent = query("card", id=self.parents[key])
            for child in parent.get("children") or []:
                self.ids[child["key"]] = str(child["id"])
        if key not in self.ids:
            raise MissingRequirements("Ticket missing from Board.")
        card = query("card", id=self.ids[key])
        if card.get("key") != key or not (card.get("description") or card.get("checklist")):
            raise MissingRequirements("Board returned no matching requirements.")
        self.cards[key] = {k: card.get(k) for k in ("key", "title", "description", "checklist")}
        return self.cards[key]
