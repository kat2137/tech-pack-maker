import json
from pathlib import Path

import httpx

PACKS = Path(__file__).parent / "knowledge_from_packs.json"


def main(api_url: str = "http://localhost:8000/api") -> None:
    entries = json.loads(PACKS.read_text())
    response = httpx.post(f"{api_url}/knowledge/import", json=entries, timeout=60)
    response.raise_for_status()
    result = response.json()
    print(
        f"Added {result['added']}, updated {result['updated']}, "
        f"left {result['kept']} reviewed entries alone."
    )


if __name__ == "__main__":
    main()
