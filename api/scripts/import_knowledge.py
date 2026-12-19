import json
import sys
from pathlib import Path

import httpx

SCRIPTS = Path(__file__).parent
PACKS = SCRIPTS / "knowledge_from_packs.json"
DRAWINGS = SCRIPTS / "drawings"


def main(api_url: str = "http://localhost:8000/api") -> None:
    with httpx.Client(base_url=api_url, timeout=60) as api:
        print(_descriptions(api))
        print(_drawings(api))


def _descriptions(api: httpx.Client) -> str:
    response = api.post("/knowledge/import", json=json.loads(PACKS.read_text()))
    result = response.raise_for_status().json()
    return (
        f"Descriptions: added {result['added']}, updated {result['updated']}, "
        f"left {result['kept']} reviewed entries alone."
    )


def _drawings(api: httpx.Client) -> str:
    saved = {(row["title"], row["source_ref"]) for row in api.get("/drawings").json()}
    entries = json.loads((DRAWINGS / "library.json").read_text())
    fresh = [entry for entry in entries if (entry["title"], entry["source_ref"]) not in saved]
    for entry in fresh:
        fields = {key: value for key, value in entry.items() if key != "file"}
        if entry["file"]:
            fields["asset_id"] = _upload(api, DRAWINGS / entry["file"])
        api.post("/drawings", json=fields).raise_for_status()
    return f"Detail drawings: added {len(fresh)}, {len(entries) - len(fresh)} already there."


def _upload(api: httpx.Client, path: Path) -> str:
    response = api.post("/assets", files={"file": (path.name, path.read_bytes())})
    return response.raise_for_status().json()["id"]


if __name__ == "__main__":
    try:
        main()
    except httpx.ConnectError:
        sys.exit("The app is not running. Start it in another terminal tab, then try again.")
