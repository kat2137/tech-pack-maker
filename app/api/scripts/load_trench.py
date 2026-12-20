import json
import sys
from io import BytesIO
from pathlib import Path

import httpx
import pypdfium2
import pypdfium2.raw as raw
from PIL import Image

HERE = Path(__file__).parent


def swatches(pdf: Path, page_number: int) -> list[bytes]:
    page = pypdfium2.PdfDocument(pdf)[page_number - 1]
    images = page.get_objects(filter=[raw.FPDF_PAGEOBJ_IMAGE], max_depth=1)
    top_down = sorted(images, key=lambda item: item.get_bounds()[1], reverse=True)
    return [as_png(item.get_bitmap().to_pil()) for item in top_down]


def as_png(image: Image.Image) -> bytes:
    buffer = BytesIO()
    image.convert("RGB").save(buffer, "PNG")
    return buffer.getvalue()


def main(pdf: Path, api_url: str = "http://localhost:8000/api") -> None:
    pack = json.loads((HERE / "trench.json").read_text())
    with httpx.Client(base_url=api_url, timeout=60) as api:

        def send(method: str, url: str, **content) -> dict:
            response = api.request(method, url, **content)
            response.raise_for_status()
            return response.json()

        style_id = send("POST", "/styles", json=pack["style"])["id"]
        used_pages = {figure["page"] for figure in pack["figures"].values()}
        source = pdf.read_bytes()
        images = {
            number: send(
                "POST",
                "/assets",
                params={"page": number, "clean": True},
                files={"file": (pdf.name, source)},
            )["id"]
            for number in used_pages
        }
        for view, figure in pack["figures"].items():
            body = {"asset_id": images[figure["page"]], "crop": figure["crop"]}
            send("PUT", f"/styles/{style_id}/figures/{view}", json=body)
        for material, swatch in zip(pack["materials"], swatches(pdf, 3), strict=False):
            asset = send("POST", "/assets", files={"file": (f"{material['name']}.png", swatch)})
            material["swatch_asset_id"] = asset["id"]
        for collection in ("materials", "callouts", "measurements"):
            for row in pack[collection]:
                send("POST", f"/styles/{style_id}/{collection}", json=row)
        if not send("GET", "/knowledge"):
            for entry in json.loads((HERE / "starter_knowledge.json").read_text()):
                send("POST", "/knowledge", json=entry)
        learnt = send("POST", f"/styles/{style_id}/knowledge")
    print(f"Loaded style {style_id} and learnt {len(learnt)} descriptions from it.")


if __name__ == "__main__":
    try:
        main(Path(sys.argv[1]), *sys.argv[2:3])
    except httpx.ConnectError:
        sys.exit("The app is not running. Start it in another terminal tab, then try again.")
