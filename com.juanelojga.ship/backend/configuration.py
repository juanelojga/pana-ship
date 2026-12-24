"""Owner settings. Provider metadata is managed separately from workflow edits."""

import json
import re
from sqlite3 import Connection

from board import Data
from pana_trick import Fail

MIGRATION = """
CREATE TABLE IF NOT EXISTS configuration (revision INTEGER NOT NULL,
 settings TEXT, providers TEXT NOT NULL, upgraded INTEGER);
INSERT INTO configuration SELECT 0, NULL, '[]', 1 WHERE NOT EXISTS(SELECT 1 FROM configuration);
CREATE TABLE IF NOT EXISTS run_settings (run TEXT PRIMARY KEY, snapshot TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS review_jobs (id TEXT PRIMARY KEY, run TEXT NOT NULL,
 expires INTEGER, reply TEXT);
"""
LIMIT = 90000
MAX_NAME = 80
MAX_MODEL = 180
MAX_STEPS = 20
MAX_TEXT = 12000
DEFAULTS: Data = {
    "severity": "medium",
    "ci": "failures",
    "posting": "always",
    "language": "Auto",
    "exclusions": [],
}
SKILLS = [
    {
        "id": "technical",
        "name": "Technical review",
        "instructions": """standards: correctness, regressions, error handling and
observed code conventions. Trace callers,
imports, tests and API contracts. Treat inferred dependencies as hints.
security: check adherence to documented defensive practices, approved libraries, access
control conventions, data handling and logging requirements. Never reproduce private data.
performance: identify avoidable work per input, database round trips, rendering and memory
growth. State the workload. Do not invent measurements.
coverage: map behavior changes and failure paths to tests. Distinguish missing evidence
from genuinely uncovered behavior. Never invent a coverage percentage.
ux: inspect user-facing changes for accessibility, focus, loading, empty/error states,
responsive behavior and consistency. Say when runtime or screenshot evidence is needed.""",
        "ticket": False,
    },
    {
        "id": "requirements",
        "name": "Board requirements",
        "instructions": "Compare behavior to the Board ticket. Cite missing or incorrect "
        "acceptance criteria and unintended scope.",
        "ticket": True,
    },
    {
        "id": "validate",
        "name": "Validate findings",
        "instructions": "Check each earlier finding against the evidence. Dismiss duplicates or "
        "false positives and explain each decision.",
        "ticket": False,
    },
]


def defaults() -> Data:
    steps = [
        {
            "skill": s["id"],
            "enabled": True,
            "required": True,
            "phase": "chunk",
            "previous": False,
            "validation": False,
            "provider": "",
            "model": "",
        }
        for s in SKILLS[:2]
    ]
    return {
        "provider": "pana",
        "defaults": DEFAULTS,
        "skills": SKILLS,
        "workflows": [{"id": "standard", "name": "Standard", "overrides": {}, "steps": steps}],
        "workflow": "standard",
        "projects": {},
    }


def load(conn: Connection, revision: int | None = None) -> Data:
    row = conn.execute("SELECT * FROM configuration").fetchone()
    if revision is not None and row["revision"] != revision:
        raise Fail("Settings changed. Reload settings and try again.")
    settings = json.loads(row["settings"]) if row["settings"] else defaults()
    if row["upgraded"] and not row["settings"]:
        settings["provider"] = ""
    return {
        "revision": row["revision"],
        "settings": settings,
        "providers": json.loads(row["providers"]),
    }


def write(conn: Connection, state: Data) -> None:
    conn.execute(
        "UPDATE configuration SET revision=revision+1,settings=?,providers=?",
        (json.dumps(state["settings"]), json.dumps(state["providers"])),
    )


def check(value: object, message: str = "Check the settings and try again.") -> None:
    if not value:
        raise Fail(message)


def text(value: object, limit: int = MAX_NAME) -> bool:
    return (
        isinstance(value, str) and bool(value.strip()) and len(value) <= limit and "\0" not in value
    )


def decode(raw: str) -> Data:
    check(
        len(raw.encode()) <= LIMIT,
        "Settings are too large. Shorten instructions or remove unused items.",
    )
    try:
        value = json.loads(raw)
    except (ValueError, RecursionError):
        raise Fail("Invalid settings.") from None
    if not isinstance(value, dict):
        raise Fail("Invalid settings.")
    return value


def named(entries: list[Data], fields: set[str]) -> dict[str, Data]:
    check(isinstance(entries, list) and entries, "Keep at least one skill and workflow.")
    indexed: dict[str, Data] = {}
    names = set()
    for entry in entries:
        check(isinstance(entry, dict) and set(entry) == fields | {"id", "name"})
        name = entry["name"]
        key = entry["id"]
        check(text(name) and name.strip().casefold() not in names, "Use unique, nonempty names.")
        check(text(key) and re.fullmatch("[a-zA-Z0-9_-]+", key) and key not in indexed)
        indexed[key] = entry
        names.add(name.strip().casefold())
    return indexed


def policy(data: Data) -> None:
    check(data.keys() == DEFAULTS.keys())
    check(data["severity"] in ("critical", "high", "medium", "low"))
    check(data["ci"] in ("strict", "failures") and data["posting"] in ("always", "ask", "never"))
    check(text(data["language"]))
    check(
        isinstance(data["exclusions"], list)
        and all(text(pattern, 256) for pattern in data["exclusions"]),
        "Use a file pattern per line.",
    )


def validate_steps(steps: list[Data], skills: Data, providers: set[str]) -> None:
    check(isinstance(steps, list) and 0 < len(steps) <= MAX_STEPS, "Use 1-20 steps per workflow.")
    once = False
    active = False
    for step in steps:
        flags = {"required", "enabled", "previous", "validation"}
        check(
            isinstance(step, dict) and set(step) == flags | {"skill", "provider", "model", "phase"}
        )
        check(all(isinstance(step[f], bool) for f in flags))
        check(step["skill"] in skills, "Select a skill for every step.")
        check(
            step["provider"] in providers or step["provider"] == "", "Choose an available provider."
        )
        check(
            step["model"] == ""
            or (step["provider"] not in ("", "pana") and text(step["model"], MAX_MODEL)),
            "Select a direct connection for model overrides.",
        )
        check(
            step["phase"] in ("chunk", "once") and not (once and step["phase"] == "chunk"),
            "Run per-chunk steps first.",
        )
        once = step["phase"] == "once"
        if step["enabled"]:
            check(
                not step["validation"] or (step["previous"] and active),
                "Validation needs earlier findings and an enabled review step.",
            )
            active = True
    check(active, "Enable at least one review step.")


def validate(data: Data, connections: list[Data]) -> None:
    check(data.keys() == defaults().keys())
    providers = {"pana", *(p["id"] for p in connections)}
    check(data["provider"] in providers, "Choose a default provider in Settings.")
    policy(data["defaults"])
    skills = named(data["skills"], {"instructions", "ticket"})
    check(all(s["id"] in skills for s in SKILLS), "Restore missing built-in skills.")
    for skill in skills.values():
        check(
            text(skill["instructions"], MAX_TEXT) and isinstance(skill["ticket"], bool),
            "Enter skill instructions (up to 12,000 characters).",
        )
    workflows = named(data["workflows"], {"overrides", "steps"})
    check(
        data["workflow"] in workflows and "standard" in workflows,
        "Choose a default workflow and keep Standard.",
    )
    check(
        isinstance(data["projects"], dict)
        and all(w in workflows for w in data["projects"].values()),
        "Reassign projects before removing a workflow.",
    )
    for workflow in workflows.values():
        policy({**data["defaults"], **workflow["overrides"]})
        validate_steps(workflow["steps"], skills, providers)


def snapshot(state: Data, project: str, selection: str = "") -> Data:
    """The resolved workflow for one review: steps, models and policy. Reads only."""
    settings = state["settings"]
    if not settings["provider"]:
        raise Fail("Choose a default provider in Settings before reviewing.")
    choice = selection or settings["projects"].get(project, settings["workflow"])
    workflow = next((w for w in settings["workflows"] if w["id"] == choice), None)
    if not workflow:
        raise Fail("Select a saved workflow.")
    providers = {p["id"]: p for p in state["providers"]}
    # Saved choices are editor suggestions. Only the resolved model belongs in the review.
    for provider in providers.values():
        provider.pop("models", None)
    providers["pana"] = {"id": "pana", "name": "Pana AI", "model": "Pana AI", "format": "pana"}
    skills = {skill["id"]: skill for skill in settings["skills"]}
    steps = []
    for step in workflow["steps"]:
        if step["enabled"]:
            provider = providers[step["provider"] or settings["provider"]]
            steps.append(
                {
                    **step,
                    "skill": skills[step["skill"]],
                    "provider": provider,
                    "model": step["model"] or provider["model"],
                }
            )
    return {
        "id": choice,
        "name": workflow["name"],
        "steps": steps,
        "policy": {**settings["defaults"], **workflow["overrides"]},
    }


def capture(
    conn: Connection,
    run: str,
    project: str,
    selection: str = "",
    revision: int | None = None,
    *,
    approval: str | None = None,
) -> None:
    resolved = snapshot(load(conn, revision), project, selection)
    resolved["approval"] = approval
    conn.execute("INSERT INTO run_settings VALUES(?,?)", (run, json.dumps(resolved)))
