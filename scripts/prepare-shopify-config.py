"""Prepare a runner-local Shopify TOML without deploying or transferring credentials."""
import argparse
import json
import os
import pathlib
import re
import tomllib
from urllib.parse import urlsplit

def prepare(source, client, origin):
    origin = origin.rstrip("/")
    u = urlsplit(origin)
    if not re.fullmatch(r"[0-9a-f]{32}", client) or client == "d5953d88bbd19de108cdc22d1ca37810":
        raise ValueError("Independent Shopify client ID required")
    if u.scheme != "https" or not u.hostname or u.username or u.password or u.port or u.path or u.query or u.fragment or u.hostname.endswith(".n327915941.workers.dev") or u.hostname == "unconfigured.invalid":
        raise ValueError("Independent HTTPS Worker origin required")
    before = tomllib.loads(source)
    expected = {"client_id": client, "application_url": origin}
    if before.get("client_id") not in ("UNCONFIGURED", client):
        raise ValueError("Unexpected Shopify application identity")
    for existing in (before.get("application_url"), before.get("app_proxy", {}).get("url")):
        if existing not in ("https://unconfigured.invalid", origin):
            raise ValueError("Unexpected existing application origin")
    lines = []
    section = ""
    for line in source.splitlines():
        if line.strip().startswith("["):
            section = line.strip()
        match = re.match(r"^\s*(client_id|application_url|url)\s*=", line)
        if match:
            key = match.group(1)
            if not section and key in expected:
                line = key + " = " + json.dumps(expected[key])
            elif section == "[app_proxy]" and key == "url":
                line = "url = " + json.dumps(origin)
        lines.append(line)
    result = "\n".join(lines) + "\n"
    after = tomllib.loads(result)
    before.update(expected)
    before["app_proxy"]["url"] = origin
    if after != before:
        raise ValueError("Unexpected configuration changes")
    return result

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", default="shopify.app.toml")
    parser.add_argument("--output", required=True)
    args = parser.parse_args()
    source = pathlib.Path(args.source)
    output = pathlib.Path(args.output)
    if source.resolve() == output.resolve():
        raise SystemExit("Use a separate runner-local output path")
    result = prepare(source.read_text(), os.environ.get("SHOPIFY_APP_CLIENT_ID", ""), os.environ.get("WORKER_BASE_URL", ""))
    output.write_text(result)
