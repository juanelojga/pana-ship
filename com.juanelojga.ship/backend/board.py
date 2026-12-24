"""Read the shared Board through Pana's collaboration command."""

import hashlib
import json
import re
import subprocess
from typing import Any

from pana_trick import Fail

type Data = dict[str, Any]


def query(name: str, *, timeout: int = 20, **params: str) -> Data:
    args = ["/opt/mano/system/scripts/collab-trick", "query", "com.camila.board", name]
    try:
        result = subprocess.run(  # noqa: S603
            [*args, *(f"{k}={v}" for k, v in params.items())],
            capture_output=True,
            text=True,
            check=True,
            timeout=timeout,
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


def revision(pr: Data) -> tuple[str, str, str, str, bool]:
    return (pr["head"]["sha"], pr["base"]["sha"], pr["head"]["ref"], pr["title"], pr["draft"])


def approval(project: str, repository: str, prefix: str, pr: Data) -> str:
    """Identify the exact pull shown in open_pulls or review_preflight without echoing its title."""
    return fingerprint(
        {
            "project": project,
            "repository": repository,
            "number": pr["number"],
            "revision": revision(pr),
            "ticket": ticket_key(prefix, pr),
        }
    )


BOARD_VIEWS = 2


class MissingRequirements(Fail):
    """Board responded but no longer has requirements for this ticket."""


class Tickets:
    def __init__(self, project: str, *, timeout: int = 20) -> None:
        self.timeout = timeout
        self.project = project
        self.ids: dict[str, str] = {}
        self.parents: dict[str, str] = {}
        self.loaded = 0
        self.cards: dict[str, Data] = {}

    def load(self) -> None:
        options = {"archived": "1"} if self.loaded else {}
        board = query("board", timeout=self.timeout, board_id=self.project, **options)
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
            parent = query("card", timeout=self.timeout, id=self.parents[key])
            for child in parent.get("children") or []:
                self.ids[child["key"]] = str(child["id"])
        if key not in self.ids:
            raise MissingRequirements("Ticket missing from Board.")
        card = query("card", timeout=self.timeout, id=self.ids[key])
        if card.get("key") != key or not (card.get("description") or card.get("checklist")):
            raise MissingRequirements("Board returned no matching requirements.")
        self.cards[key] = {k: card.get(k) for k in ("key", "title", "description", "checklist")}
        return self.cards[key]


def fingerprint(card: Data) -> str:
    return hashlib.sha256(json.dumps(card, sort_keys=True).encode()).hexdigest()
