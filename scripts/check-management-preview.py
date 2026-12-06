"""Offline, fail-closed check of the standalone preview deployment manifest."""
from pathlib import Path
import tomllib

ROOT = Path(__file__).resolve().parents[1]
EXPECTED = {
    "name": "whop-management-preview",
    "main": "management-preview.mjs",
    "compatibility_date": "2026-11-25",
    "workers_dev": True,
}

def validate(config):
    if config != EXPECTED:
        raise ValueError("Preview manifest differs from the approved status-only manifest")

if __name__ == "__main__":
    with (ROOT / "wrangler.management-preview.toml").open("rb") as file:
        validate(tomllib.load(file))
    if not (ROOT / EXPECTED["main"]).is_file():
        raise SystemExit("Preview entry point missing")
    print("PASS isolated preview manifest (no bindings, credentials, routes or scheduled triggers)")
