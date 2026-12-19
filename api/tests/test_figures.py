import cv2
import numpy as np
import pytest
from conftest import drawing, png_bytes

NAVY = "#102040"
NAVY_BGR = [0x40, 0x20, 0x10]
RED = "#C01020"
RED_BGR = [0x20, 0x10, 0xC0]
WHITE = [255, 255, 255]


@pytest.fixture
def place(client, style, upload):
    def send(view="front", image=None, **fields):
        asset = upload(image or drawing()).json()
        url = f"/styles/{style['id']}/figures/{view}"
        response = client.put(url, json={"asset_id": asset["id"], **fields})
        assert response.status_code == 200, response.text
        return response.json()

    return send


@pytest.fixture
def picture(client, style):
    def fetch(view="front", filled=True):
        url = f"/styles/{style['id']}/figures/{view}/image"
        response = client.get(url, params={"filled": filled})
        assert response.headers["content-type"] == "image/png"
        return cv2.imdecode(np.frombuffer(response.content, np.uint8), cv2.IMREAD_COLOR)

    return fetch


def at(image, x, y):
    height, width = image.shape[:2]
    return image[int(y * height), int(x * width)].tolist()


def test_an_image_with_front_and_back_is_split_into_two_areas(upload):
    two = drawing((400, 800), ((50, 50, 300, 350), (450, 50, 700, 350)))
    left, right = upload(two).json()["figures"]
    assert left["x"] + left["width"] < 0.5 < right["x"]


def test_small_marks_beside_the_garment_are_not_figures(upload):
    marked = drawing((400, 500), ((50, 50, 250, 350), (400, 100, 420, 110)))
    assert len(upload(marked).json()["figures"]) == 1


def test_an_empty_image_suggests_no_areas(upload):
    assert upload(png_bytes()).json()["figures"] == []


def test_the_garment_fills_with_the_main_fabric_and_the_paper_stays_white(add, place, picture):
    add("materials", role="main", name="Suede", color_hex=NAVY)
    place()
    image = picture()
    assert at(image, 0.5, 0.5) == NAVY_BGR
    assert at(image, 0.03, 0.03) == WHITE


def test_the_unfilled_image_stays_a_line_drawing(add, place, picture):
    add("materials", role="main", name="Suede", color_hex=NAVY)
    place()
    assert at(picture(filled=False), 0.5, 0.5) == WHITE


def test_a_swatch_image_fills_the_garment_instead_of_the_colour(add, upload, place, picture):
    swatch = upload(png_bytes((60, 60), (192, 16, 32))).json()
    add("materials", role="main", name="Suede", color_hex=NAVY, swatch_asset_id=swatch["id"])
    place()
    assert at(picture(), 0.5, 0.5) == RED_BGR


def test_inside_views_fill_with_the_lining(add, place, picture):
    add("materials", role="main", name="Suede", color_hex=NAVY)
    add("materials", role="lining", name="Satin", color_hex=RED)
    place("inner_front")
    assert at(picture("inner_front"), 0.5, 0.5) == RED_BGR


def test_one_area_can_take_a_contrast_fabric_or_none(add, place, picture):
    add("materials", role="main", name="Suede", color_hex=NAVY)
    contrast = add("materials", role="contrast", name="Leather", color_hex=RED)
    panels = drawing(boxes=((50, 50, 250, 150), (50, 150, 250, 250), (50, 250, 250, 350)))
    fills = [
        {"x": 0.5, "y": 0.25, "material_id": contrast["id"]},
        {"x": 0.5, "y": 0.75, "material_id": None},
    ]
    place(image=panels, fills=fills)
    image = picture()
    assert [at(image, 0.5, y) for y in (0.25, 0.5, 0.75)] == [RED_BGR, NAVY_BGR, WHITE]


def test_a_hairline_gap_in_the_outline_does_not_leak(add, place, picture):
    add("materials", role="main", name="Suede", color_hex=NAVY)
    figure = place(image=drawing(gap=2))
    assert figure["outline_closed"] is True
    assert at(picture(), 0.5, 0.5) == NAVY_BGR


def test_an_open_outline_is_reported(place):
    assert place(image=drawing(gap=60))["outline_closed"] is False


def test_the_crop_limits_what_is_shown(place, picture):
    place(crop={"x": 0, "y": 0, "width": 0.5, "height": 1})
    height, width = picture(filled=False).shape[:2]
    assert (width, height) == (150, 400)


def test_the_image_key_changes_with_the_fabric(client, style, add, place, pack):
    place()
    before = pack()["figures"][0]["image_key"]
    add("materials", role="main", name="Suede", color_hex=NAVY)
    assert pack()["figures"][0]["image_key"] != before


def test_a_fill_cannot_use_another_styles_fabric(client, style, upload):
    other = client.post("/styles", json={"name": "Other"}).json()
    fabric = client.post(
        f"/styles/{other['id']}/materials", json={"role": "main", "name": "Silk"}
    ).json()
    body = {
        "asset_id": upload().json()["id"],
        "fills": [{"x": 0.5, "y": 0.5, "material_id": fabric["id"]}],
    }
    response = client.put(f"/styles/{style['id']}/figures/front", json=body)
    assert response.status_code == 404


def test_a_figure_can_be_removed(client, style, place, pack):
    place()
    assert client.delete(f"/styles/{style['id']}/figures/front").status_code == 204
    assert pack()["figures"] == []


def two_tone():
    swatch = np.zeros((100, 100, 3), np.uint8)
    swatch[:50] = RED_BGR
    swatch[50:] = NAVY_BGR
    return cv2.imencode(".png", swatch)[1].tobytes()


def test_a_swatch_covers_the_garment_once_and_repeats_when_scaled_down(
    add, client, style, upload, place, picture
):
    swatch = upload(two_tone()).json()
    fabric = add("materials", role="main", name="Print", swatch_asset_id=swatch["id"])
    place()
    heights = (0.2, 0.4, 0.6, 0.8)
    assert [at(picture(), 0.5, y) for y in heights] == [RED_BGR, RED_BGR, NAVY_BGR, NAVY_BGR]
    url = f"/styles/{style['id']}/materials/{fabric['id']}"
    client.put(url, json={**fabric, "swatch_scale": 0.25})
    repeated = [at(picture(), 0.5, y) for y in (0.2, 0.3, 0.45, 0.55, 0.7)]
    assert repeated == [NAVY_BGR, NAVY_BGR, RED_BGR, RED_BGR, NAVY_BGR]


def test_a_frame_around_the_page_is_not_a_figure(upload):
    framed = drawing((400, 800), ((5, 5, 795, 395), (60, 50, 300, 350), (450, 50, 700, 350)))
    figures = upload(framed).json()["figures"]
    assert [round(figure["width"], 1) for figure in figures] == [0.3, 0.3]


def test_a_thin_line_beside_the_garment_is_not_a_figure(upload):
    lined = drawing((400, 500), ((50, 50, 250, 350), (400, 60, 402, 340)))
    assert len(upload(lined).json()["figures"]) == 1


def test_garments_that_almost_touch_are_still_split(upload):
    close = drawing((400, 800), ((50, 50, 390, 350), (402, 50, 750, 350)))
    assert len(upload(close).json()["figures"]) == 2


def test_small_garments_inside_a_page_frame_are_found(upload):
    boxes = ((5, 5, 1195, 795), (400, 200, 560, 600), (700, 200, 860, 600))
    assert len(upload(drawing((800, 1200), boxes)).json()["figures"]) == 2


def test_a_header_strip_across_the_page_is_not_a_figure(upload):
    boxes = ((0, 0, 1199, 150), (100, 250, 500, 700), (650, 250, 1050, 700))
    assert len(upload(drawing((800, 1200), boxes)).json()["figures"]) == 2
