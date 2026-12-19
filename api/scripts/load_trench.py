import json
import sys
from io import BytesIO
from pathlib import Path

import httpx
import pypdfium2

HERE = Path(__file__).parent


def single_pages(pdf: Path) -> dict[int, bytes]:
    source = pypdfium2.PdfDocument(pdf)

    def extract(index: int) -> bytes:
        page, buffer = pypdfium2.PdfDocument.new(), BytesIO()
        page.import_pages(source, [index])
        page.save(buffer)
        return buffer.getvalue()

    return {index + 1: extract(index) for index in range(len(source))}


def main(pdf: Path, api_url: str = "http://localhost:8000") -> None:
    pack = json.loads((HERE / "trench.json").read_text())
    pages = single_pages(pdf)
    with httpx.Client(base_url=api_url, timeout=60) as api:

        def send(method: str, url: str, **content) -> dict:
            response = api.request(method, url, **content)
            response.raise_for_status()
            return response.json()

        style_id = send("POST", "/styles", json=pack["style"])["id"]
        used_pages = {figure["page"] for figure in pack["figures"].values()}
        images = {
            number: send("POST", "/assets", files={"file": (pdf.name, pages[number])})["id"]
            for number in used_pages
        }
        for view, figure in pack["figures"].items():
            body = {"asset_id": images[figure["page"]], "crop": figure["crop"]}
            send("PUT", f"/styles/{style_id}/figures/{view}", json=body)
        for collection in ("materials", "callouts", "measurements"):
            for row in pack[collection]:
                send("POST", f"/styles/{style_id}/{collection}", json=row)
        if not send("GET", "/knowledge"):
            for entry in json.loads((HERE / "starter_knowledge.json").read_text()):
                send("POST", "/knowledge", json=entry)
        learnt = send("POST", f"/styles/{style_id}/knowledge")
    print(f"Loaded style {style_id} and learnt {len(learnt)} descriptions from it.")


if __name__ == "__main__":
    main(Path(sys.argv[1]), *sys.argv[2:3])
