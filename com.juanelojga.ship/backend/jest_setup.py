"""Supply missing Jest setup in Ship-authored React tests, without changing assertions."""

import base64
import json
import re
from collections.abc import Callable
from pathlib import PurePosixPath

from repository_context import SECRET, UNAVAILABLE, sensitive

Read = Callable[[str], str | None]
SHIP_TEST = re.compile(r"(?:(?:[\w-]+/)*__tests__/ship_\w+\.test|tests/test_ship_\w+)\.[jt]sx?\Z")
MATCHER = re.compile(
    r"\.(?:toBeInTheDocument|toBeDisabled|toBeEnabled|toHaveAttribute|toBeVisible|toHaveTextContent)\("
)


def uses_dialog(path: str, test: str, read: Read) -> bool:
    if "alertdialog" in test.lower():
        return True
    # A component can load Dialog before the test renders or queries any dialog.
    if PurePosixPath(path).parent.name != "__tests__":
        return False
    imports = re.findall(r"""from\s+['"]\.\./([A-Z][\w-]*)(?:\.[jt]sx?)?['"]""", test)
    for name in imports[:3]:
        for extension in (".jsx", ".tsx", ".js", ".ts"):
            component = str(PurePosixPath(path).parent.parent / (name + extension))
            if sensitive(component):
                continue
            content = read(component)
            if content is not None:
                if re.search(r"^import .*Dialog", content, re.M):
                    return True
                break
    return False


def setup_lines(path: str, test: str, read: Read) -> list[str]:
    if not SHIP_TEST.fullmatch(path) or "vitest" in test or "@testing-library/react" not in test:
        return []
    for parent in PurePosixPath(path).parents:
        data = read(str(parent / "package.json"))
        if not data:
            continue
        package = json.loads(data)
        deps = {**package.get("dependencies", {}), **package.get("devDependencies", {})}
        if "jest" not in deps or ("vitest" in deps and "jest." not in test):
            return []
        lines = []
        if (
            "@testing-library/jest-dom" in deps
            and "@testing-library/jest-dom" not in test
            and MATCHER.search(test)
        ):
            lines.append('import "@testing-library/jest-dom";')
        # AlertDialog imports createDialogScope from Dialog, even when Dialog is mocked.
        if (
            "@radix-ui/react-alert-dialog" in deps
            and "@radix-ui/react-dialog" in deps
            and "@radix-ui/react-dialog" not in test
            and "ui/alert-dialog" not in test
        ):
            mock = read(str(parent / "__mocks__/@radix-ui/react-dialog.js"))
            if (
                mock
                and "createDialogScope" not in mock
                and "requireActual" not in mock
                and uses_dialog(path, test, read)
            ):
                lines.append('jest.unmock("@radix-ui/react-dialog");')
        return lines
    return []


def repair(path: str, test: str, read: Read) -> dict[str, str] | None:
    if sensitive(path) or SECRET.search(test) or "\0" in test:
        return None
    try:
        lines = setup_lines(path, test, read)
    except UNAVAILABLE:
        return None
    if not lines:
        return None
    # Keep Jest environment directives and leading comments ahead of the imports.
    header = re.match(r"(?:\s|//[^\n]*\n|/\*.*?\*/)*", test, re.S)
    offset = header.end() if header else 0
    contents = test[:offset] + "\n".join([*lines, test[offset:]])
    return {"path": path, "contents": base64.b64encode(contents.encode()).decode()}
