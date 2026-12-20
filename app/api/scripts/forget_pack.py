import sys

import httpx


def only_from(entry: dict, pack: str) -> bool:
    return all(pack.casefold() in source.casefold() for source in entry["source_ref"].split(", "))


def main(pack: str, api_url: str = "http://localhost:8000/api") -> None:
    with httpx.Client(base_url=api_url, timeout=60) as api:
        entries = api.get("/knowledge").raise_for_status().json()
        forgotten = [entry for entry in entries if only_from(entry, pack)]
        for entry in forgotten:
            api.delete(f"/knowledge/{entry['id']}").raise_for_status()
    print(f"Removed {len(forgotten)} entries that came only from {pack}.")


if __name__ == "__main__":
    try:
        main(sys.argv[1])
    except httpx.ConnectError:
        sys.exit("The app is not running. Start it in another terminal tab, then try again.")
