"""Fixed destinations only. Never forward GitHub authorization on a redirect."""

import asyncio
import json
import os
import sys
from http.client import HTTPConnection, HTTPException, HTTPSConnection
from importlib import import_module
from pathlib import Path
from typing import Any

from board import Data
from pana_trick import Fail

LIMIT = 12_000_000
OPTIONAL_MISSING = 404


def credentials() -> dict[str, str]:
    """Pana provides ConnectorLayer in its own Python environment."""
    try:
        if "/opt/mano" not in sys.path:
            sys.path.insert(0, "/opt/mano")
        config = import_module("system.config").load_config()
        layer = import_module("system.connectors").ConnectorLayer(
            Path(os.environ.get("MANO_USER_DIR", "/home/mano")) / "state", config
        )
        auth = asyncio.run(layer.resolve("github")).auth_header()
        return {"Authorization": auth} if isinstance(auth, str) else dict(auth)
    except Exception:
        raise Fail("Connect GitHub in Pana and try again.") from None


def request(
    conn: HTTPConnection,
    path: str,
    body: Data | None,
    headers: dict[str, str],
    service: str,
    *,
    method: str | None = None,
) -> Any:  # noqa: ANN401
    try:
        payload = None if body is None else json.dumps(body).encode()
        conn.request(
            method or ("GET" if body is None else "POST"),
            path,
            payload,
            {**headers, "Content-Type": "application/json", "User-Agent": "Pana-Ship"},
        )
        response = conn.getresponse()
        if response.status == OPTIONAL_MISSING and "/contents/" in path and body is None:
            return None
        if not 200 <= response.status < 300:  # noqa: PLR2004
            raise Fail(f"{service} returned HTTP {response.status}. Check access and retry.")
        raw = response.read(LIMIT + 1)
        if len(raw) > LIMIT:
            raise Fail(f"{service} returned too much data for one review.")
        return json.loads(raw)
    except (OSError, ValueError):
        raise Fail(f"{service} is unavailable. Try again.") from None
    finally:
        conn.close()


def github(
    path: str, body: Data | None = None, *, method: str | None = None, timeout: int = 25
) -> Any:  # noqa: ANN401
    return request(
        HTTPSConnection("api.github.com", timeout=timeout),
        path,
        body,
        {**credentials(), "X-GitHub-Api-Version": "2026-03-10"},
        "GitHub",
        method=method,
    )


def conflict_statuses(pulls: list[Data]) -> dict[str, Data]:
    """Fetch mergeability in one batch per page. Keep the list usable on failure."""
    ids = [pr["node_id"] for pr in pulls if pr.get("node_id")]
    if not ids:
        return {}
    query = """query($ids: [ID!]!) {
        nodes(ids: $ids) { id ... on PullRequest { headRefOid baseRefOid mergeable } }
    }"""
    try:
        result = github("/graphql", {"query": query, "variables": {"ids": ids}}, timeout=6)
    except (Fail, HTTPException):
        return {}
    data = result.get("data") if isinstance(result, dict) else None
    nodes = data.get("nodes") if isinstance(data, dict) else None
    if not isinstance(nodes, list):
        return {}
    return {node["id"]: node for node in nodes if isinstance(node, dict) and node.get("id")}


def has_conflicts(pr: Data, statuses: dict[str, Data]) -> bool | None:
    if isinstance(pr.get("mergeable"), bool):
        return pr["mergeable"] is False
    node = statuses.get(pr.get("node_id", ""), {})
    if node.get("headRefOid") != pr["head"]["sha"] or node.get("baseRefOid") != pr["base"]["sha"]:
        return None
    return {"CONFLICTING": True, "MERGEABLE": False}.get(node.get("mergeable", ""))
