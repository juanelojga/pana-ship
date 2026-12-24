"""Direct model requests. Keys are bound to one verified origin and path."""

import ipaddress
import json
import os
import re
import socket
import ssl
import time
import uuid
from http.client import HTTPException, HTTPSConnection
from pathlib import Path
from urllib.parse import urlencode, urlsplit

import services
from board import Data
from configuration import MAX_MODEL, check, text
from pana_trick import Fail


class PublicConnection(HTTPSConnection):
    """Pin the checked address for this connection while keeping TLS hostname checks."""

    def connect(self) -> None:
        addresses = socket.getaddrinfo(self.host, self.port, type=socket.SOCK_STREAM)
        for info in addresses:
            ip = ipaddress.ip_address(info[4][0])
            if not ip.is_global or ip.is_multicast or ip.is_reserved:
                raise Fail("Use a publicly reachable HTTPS endpoint.")
        sock = socket.create_connection((str(addresses[0][4][0]), self.port), timeout=self.timeout)
        self.sock = ssl.create_default_context().wrap_socket(sock, server_hostname=self.host)


def endpoint(base: str, timeout: int) -> tuple[HTTPSConnection, str]:
    try:
        url = urlsplit(base)
        check(
            url.scheme == "https"
            and url.hostname
            and url.username is None
            and not url.query
            and not url.fragment
            and re.fullmatch(r"https://[A-Za-z0-9.\-]+(?::[0-9]+)?(?:/[A-Za-z0-9._~/-]*)?", base)
            and ".." not in url.path,
            "Use a public HTTPS base URL without credentials or query parameters.",
        )
        return PublicConnection(url.hostname or "", url.port, timeout=timeout), url.path.rstrip("/")
    except ValueError:
        raise Fail("Invalid provider URL.") from None


def headers(p: Data, key: str) -> dict[str, str]:
    if p["format"] == "anthropic":
        return {"x-api-key": key, "anthropic-version": "2023-06-01"}
    return {"Authorization": "Bearer " + key}


def models(p: Data, key: str) -> list[str]:
    conn, path = endpoint(p["base"], 12)
    ids: set[str] = set()
    cursors: set[str] = set()
    query = ""
    deadline = time.monotonic() + 15
    try:
        while True:
            reply = services.request(
                conn, path + "/models" + query, None, headers(p, key), "Provider"
            )
            check(isinstance(reply, dict) and isinstance(reply["data"], list))
            ids.update(
                m["id"] for m in reply["data"] if text(m["id"], MAX_MODEL) and key not in m["id"]
            )
            if not reply.get("has_more"):
                return sorted(ids)
            cursor = reply["last_id"]
            check(text(cursor, MAX_MODEL) and key not in cursor and cursor not in cursors)
            check(time.monotonic() < deadline)
            cursors.add(cursor)
            param = "after_id" if p["format"] == "anthropic" else "after"
            query = "?" + urlencode({param: cursor})
    except (ValueError, KeyError, TypeError, HTTPException, OSError, Fail):
        raise Fail(
            "Model discovery failed. Check the connection or enter a model ID manually."
        ) from None


def generate(
    p: Data, key: str, model: str, system: str, prompt: str, *, probe: bool = False
) -> Data:
    conn, path = endpoint(p["base"], 18 if probe else 180)
    messages = [{"role": "user", "content": prompt}]
    body: Data = {"model": model, "messages": messages}
    anthropic = p["format"] == "anthropic"
    if anthropic:
        path += "/messages"
        body.update(system=system, max_tokens=128 if probe else 12000)
    else:
        path += "/chat/completions"
        messages.insert(0, {"role": "system", "content": system})
    try:
        reply = services.request(conn, path, body, headers(p, key), "Provider")
        if anthropic:
            complete = reply["stop_reason"] == "end_turn"
            raw = "".join(block["text"] for block in reply["content"] if block["type"] == "text")
        else:
            choice = reply["choices"][0]
            complete = choice["finish_reason"] == "stop"
            raw = choice["message"]["content"]
        if complete and isinstance(raw, str) and key not in raw:
            result = json.loads(raw.strip().removeprefix("```json").removesuffix("```"))
            if isinstance(result, dict) and key not in json.dumps(result, ensure_ascii=False):
                return result
    except (OSError, ValueError, TypeError, IndexError, KeyError, HTTPException, RecursionError):
        pass
    raise Fail("The provider did not return a complete JSON response. Check the model and retry.")


def secret_path(folder: Path, p: Data) -> Path:
    return folder / "keys" / str(p["credential"])


def read_key(folder: Path, p: Data) -> str:
    try:
        return secret_path(folder, p).read_text()
    except OSError:
        raise Fail("Replace the missing provider key in Settings.") from None


def store_key(folder: Path, p: Data, key: str) -> None:
    path = secret_path(folder, p)
    folder.chmod(0o700)
    path.parent.mkdir(mode=0o700, exist_ok=True)
    path.parent.chmod(0o700)
    with os.fdopen(os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), "w") as f:
        f.write(key)


def prepare(folder: Path, state: Data, data: Data, key: str) -> tuple[Data, str, Data | None]:
    choices = data.pop("models", [])
    check(
        isinstance(choices, list) and all(text(model, MAX_MODEL) for model in choices),
        "Enter valid model IDs.",
    )
    check(
        data.keys() == {"id", "name", "model", "base", "format"}
        and all(isinstance(v, str) for v in data.values()),
        "Invalid connection.",
    )
    check(data["format"] in ("openai", "anthropic") and text(data["base"], 512))
    data["base"] = data["base"].rstrip("/")
    items = state["providers"]
    old = next((p for p in items if p["id"] == data["id"]), None)
    check(old or not data["id"], "Reload the connection.")
    check(
        text(data["name"])
        and data["name"].strip().casefold()
        not in {"pana ai", *(p["name"].strip().casefold() for p in items if p != old)},
        "Enter a unique connection name.",
    )
    check(not data["model"] or text(data["model"], MAX_MODEL), "Enter a model ID.")
    if not key and old and old["base"] == data["base"] and old["format"] == data["format"]:
        key = read_key(folder, old)
    check(re.fullmatch(r"[!-~]{1,4096}", key), "Enter a key for this endpoint.")
    if data["model"]:
        data["models"] = list(dict.fromkeys([data["model"], *choices]))
        check(
            all(key not in model for model in data["models"]),
            "Keep the key out of connection details.",
        )
    check(key not in json.dumps(data), "Keep the key out of connection details.")
    return {**data, "id": data["id"] or uuid.uuid4().hex, "credential": uuid.uuid4().hex}, key, old
