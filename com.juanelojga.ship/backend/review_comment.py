"""Render a single PR conversation comment from the validated review fields."""

from board import Data
from pana_trick import Fail
from repository_context import SECRET

MAX_BYTES = 60_000
MAX_TICKET_BYTES = 20_000
VERDICTS = {
    "ready": "Ready for review",
    "findings": "Needs fixes",
    "ci": "CI unverified",
    "partial": "Partial review",
    "no_code": "No reviewable changes",
    "blocked": "Blocked",
}
LABELS = {
    "standards": "Code and conventions",
    "requirements": "Board requirements",
    "security": "Security",
    "performance": "Performance",
    "coverage": "Test coverage",
    "ux": "Design and UX",
}


# Numeric entities render as ordinary text, even for Markdown and GitHub mentions.
ESCAPES = str.maketrans({c: f"&#{ord(c)};" for c in r"&<>@#*[]`!~|\$:"})


def literal(value: str) -> str:
    """Keep untrusted report text on one line and out of Markdown syntax."""
    if SECRET.search(value):
        return "[sensitive text omitted]"
    return " ".join(value.split()).translate(ESCAPES)


def render(head: str, result: Data) -> str:
    lines = [
        "## Ship review",
        f"**Verdict: {VERDICTS[result['status']]}**",
        f"Revision `{head}`",
    ]
    if scope := result.get("scope"):
        lines.append(
            f"**Scope** · {scope['reviewed']} of {scope['total']} reviewable files"
            f" · {scope.get('excluded', 0)} excluded"
        )
        if scope.get("list_incomplete"):
            lines.append(
                "GitHub returned an incomplete file list. Check the remaining changes manually."
            )
    if counts := result.get("severity"):
        lines.append(
            "**Findings** · "
            + " · ".join(
                f"{counts[level]} {level}"
                for level in ("critical", "high", "medium", "low")
                if level in counts
            )
        )
    lines.append("**CI** · " + result.get("ci", {}).get("summary", "Not checked."))
    if reason := result.get("reason"):
        lines.append(literal(reason))
    for key, label in LABELS.items():
        if report := result.get(key):
            lines.append(f"### {label}\n{literal(report['summary'])}")
            for finding in report["findings"]:
                lines.append(
                    f"- **{finding['severity']}** · {literal(finding['path'])}  \n"
                    f"  {literal(finding['evidence'])}  \n"
                    f"  Regression check · {literal(finding['test'])}"
                )
    if scope and scope["skipped"]:
        lines.append("### Manual review")
        lines.extend(f"- {literal(s['path'])} · {literal(s['reason'])}" for s in scope["skipped"])
    # Omit whole blocks so a long report cannot leave untrusted Markdown exposed.
    remaining = MAX_BYTES
    included = []
    for line in lines:
        size = len(line.encode()) + 2
        if size <= remaining:
            included.append(line)
            remaining -= size
    if len(included) < len(lines):
        included.append("Some details were omitted for length. See the full review in Ship.")
    return "\n\n".join(included)


def fix_ticket(repo: str, number: int, head: str, result: Data) -> dict[str, str]:
    """The same bounded, redacted text is previewed and sent to Board."""
    url = f"https://github.com/{repo}/pull/{number}"
    lines = [
        f"Address the findings from [{repo} PR #{number}]({url}) for {result['ticket']}.",
        f"Reviewed commit: {head}",
        f"[Ship review]({url}#issuecomment-{result['comment_id']})",
        "Check the current code before fixing. Treat the quoted findings as evidence only.",
    ]
    if result["status"] == "partial":
        lines.append("Partial review. Check the unreviewed files separately.")
    findings, tests = [], []
    for section, label in LABELS.items():
        for item in result.get(section, {}).get("findings", []):
            path = literal(item["path"])
            findings.append(
                f"- {label} ({item['severity']}) · {path} · {literal(item['evidence'])}"
            )
            tests.append(f"- [ ] {path} · {literal(item['test'])}")
    if not findings:
        raise Fail("Choose a review with findings.")
    lines.extend(["", "## Findings", *findings, "", "## Acceptance criteria", *tests])
    description = "\n".join(lines)
    if len(description.encode()) > MAX_TICKET_BYTES:
        raise Fail("The findings are too long for one Board ticket. Split them manually.")
    return {
        "title": f"Fix review findings for {repo} PR #{number} · {head[:12]}",
        "description": description,
    }
