from io import BytesIO

import cv2
import numpy as np
import pytest
from conftest import drawing
from PIL import Image, ImageDraw

from app.domain.label_sizes import sizes_in

BODY = (60, 40, 240, 360)


@pytest.fixture
def garment(client, style, upload):
    asset = upload(drawing(size=(400, 300), boxes=(BODY,))).json()
    for view in ("front", "back"):
        body = {"asset_id": asset["id"]}
        client.put(f"/styles/{style['id']}/figures/{view}", json=body)


@pytest.fixture
def place(client, style):
    def send(label, **focus):
        return client.post(f"/styles/{style['id']}/labels/{label['id']}/place", json=focus)

    return send


def spot(pack):
    target = pack()["callouts"][0]["targets"][0]
    return round(target["x"], 2), round(target["y"], 2)


@pytest.mark.parametrize(
    ("text", "size"),
    [
        ("Woven label 50 x 20 mm", (5, 2)),
        ("5 × 2 cm", (5, 2)),
        ("5cm x 2cm", (5, 2)),
        ("2,5 x 6 cm", (2.5, 6)),
        ("Width: 45 mm\nHeight: 15 mm", (4.5, 1.5)),
        ("H 60mm W 30mm", (3, 6)),
    ],
)
def test_a_printed_label_size_is_read(text, size):
    assert sizes_in(text)[0] == size


def test_two_separate_dimensions_could_be_either_way_round():
    assert sizes_in("Brand label\n50 mm\n20 mm") == [(5, 2), (2, 5)]


@pytest.mark.parametrize("text", ["", "100% cotton", "Wash at 30", "AW26/27", "120 x 2"])
def test_other_numbers_are_not_read_as_a_size(text):
    assert sizes_in(text) == []


def test_a_small_pdf_page_is_the_label_at_full_size(client):
    points = (round(50 / 25.4 * 72), round(20 / 25.4 * 72))
    buffer = BytesIO()
    Image.new("RGB", points, "white").save(buffer, "PDF", resolution=72)
    sent = client.post("/assets", files={"file": ("label.pdf", buffer.getvalue())}).json()
    [size] = sent["sizes_cm"]
    assert (size["width"], size["height"]) == (pytest.approx(5, abs=0.1), pytest.approx(2, abs=0.1))


def test_svg_labels_keep_their_printed_size(client):
    svg = (
        b'<svg xmlns="http://www.w3.org/2000/svg" width="45mm" height="15mm" viewBox="0 0 45 15"/>'
    )
    sent = client.post("/assets", files={"file": ("label.svg", svg)}).json()
    assert sent["sizes_cm"] == [{"width": 4.5, "height": 1.5}]


def test_a_photo_has_no_printed_size(upload):
    assert upload().json()["sizes_cm"] == []


def test_one_label_can_be_cut_out_of_a_sheet(client, upload):
    sheet = Image.new("RGB", (400, 200), "white")
    ImageDraw.Draw(sheet).rectangle((200, 100, 399, 199), fill="red")
    buffer = BytesIO()
    sheet.save(buffer, "PNG")
    whole = upload(buffer.getvalue()).json()
    crop = {"x": 0.5, "y": 0.5, "width": 0.5, "height": 0.5}
    part = client.post(f"/assets/{whole['id']}/crop", json=crop).json()
    assert (part["width"], part["height"]) == (200, 100)
    image = client.get(f"/assets/{part['id']}/image").content
    assert Image.open(BytesIO(image)).convert("RGB").getpixel((5, 5)) == (255, 0, 0)


def test_a_brand_label_goes_to_the_back_neck(garment, add, place, pack):
    label = add("materials", role="label", name="Main label")
    assert place(label, view="back").status_code == 201
    x, y = spot(pack)
    assert x == 0.5
    assert 0.1 < y < 0.25


@pytest.mark.parametrize(
    ("placement", "focus", "side"),
    [
        ("Left side seam", {"view": "back", "inside": True}, "right"),
        ("Left side seam", {"view": "back"}, "left"),
        ("Right side seam", {"view": "back"}, "right"),
        ("Left side seam", {"view": "front"}, "right"),
    ],
)
def test_a_care_label_goes_to_the_side_seam(garment, add, place, pack, placement, focus, side):
    label = add("materials", role="label", name="Care label", placement=placement)
    place(label, **focus)
    x, y = spot(pack)
    assert (0.2 < x < 0.35) if side == "left" else (0.65 < x < 0.8)
    assert 0.6 < y < 0.85


def test_a_label_already_placed_is_not_moved(client, style, garment, add, place, pack):
    label = add("materials", role="label", name="Main label")
    target = {"view": "back", "x": 0.9, "y": 0.9}
    add("callouts", material_id=label["id"], targets=[target])
    place(label, view="back")
    assert spot(pack) == (0.9, 0.9)
    place(label, view="front")
    [callout] = pack()["callouts"]
    assert [item["view"] for item in callout["targets"]] == ["back", "front"]


def test_a_label_can_be_placed_on_an_inside_drawing(client, style, upload, add, place, pack):
    asset = upload(drawing(size=(400, 300), boxes=(BODY,))).json()
    detail = add("details", asset_id=asset["id"], round=False, title="Back, inside")
    label = add("materials", role="label", name="Main label")
    assert place(label, detail_id=detail["id"]).status_code == 201
    assert pack()["callouts"][0]["targets"][0]["detail_id"] == detail["id"]


def test_only_labels_can_be_placed(garment, add, place):
    thread = add("materials", role="thread", name="Thread 120")
    assert place(thread, view="back").status_code == 404


def test_a_garment_can_be_shown_as_an_empty_outline(client, style, upload):
    seam = drawing(size=(400, 300), boxes=(BODY, (60, 200, 240, 360)))
    asset = upload(seam).json()
    url = f"/styles/{style['id']}/figures/back"
    client.put(url, json={"asset_id": asset["id"]})
    data = client.get(f"{url}/image?filled=false&outline=true").content
    picture = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_COLOR)
    assert picture[200, 150].tolist() == [255, 255, 255]


def test_assumed_labels_say_how_they_are_attached(client, style, pack):
    entries = (
        ("Care label, heat transfer", "Inside CB"),
        ("Brand label", "CB collar stand, edgestitched"),
        ("Size label", "Left side seam"),
    )
    for text, placement in entries:
        entry = {"kind": "bom", "role": "label", "text": text, "placement": placement}
        client.post("/knowledge", json=entry)
    client.post(f"/styles/{style['id']}/materials/assume", params={"role": "label"})
    rows = {row["name"]: (row["placement"], row["attachment"]) for row in pack()["materials"]}
    assert rows == {
        "Care label": ("Inside CB", "Heat transferred"),
        "Brand label": ("CB collar stand", "Edgestitched on all sides"),
        "Size label": ("Left side seam", "Inserted into the seam"),
    }


def test_a_label_page_remembers_which_drawing_it_shows(client, style, pack):
    page = next(page for page in pack()["pages"] if page["kind"] == "labels")
    body = {**page, "focus": "inner_back"}
    saved = client.put(f"/styles/{style['id']}/pages/{page['id']}", json=body).json()
    assert saved["focus"] == "inner_back"


def test_labels_in_the_same_place_do_not_cover_each_other(garment, add, place, pack):
    for name in ("Main label", "Size label", "Care label", "Second care label"):
        place(add("materials", role="label", name=name), view="back")
    spots = [callout["targets"][0] for callout in pack()["callouts"]]
    neck = sorted(target["y"] for target in spots if target["x"] == 0.5)
    seam = sorted(target["y"] for target in spots if target["x"] != 0.5)
    assert neck[1] - neck[0] > 0.06
    assert seam[1] - seam[0] > 0.1


def test_general_labels_only_fill_the_gaps(client, style, pack):
    entries = (("Main label", None), ("Care label", None), ("Brand label and size label", "coat"))
    for text, garment in entries:
        entry = {"kind": "bom", "role": "label", "text": text, "garment_type": garment}
        client.post("/knowledge", json=entry)
    client.post(f"/styles/{style['id']}/materials/assume", params={"role": "label"})
    names = {row["name"] for row in pack()["materials"]}
    assert names == {"Brand label and size label", "Care label"}
