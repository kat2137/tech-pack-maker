import cv2
import numpy as np
import pytest
from conftest import drawing


@pytest.fixture
def front(client, style, upload):
    asset = upload(drawing()).json()
    return client.put(f"/styles/{style['id']}/figures/front", json={"asset_id": asset["id"]}).json()


def image(client, url):
    response = client.get(url)
    assert response.status_code == 200, response.text
    return cv2.imdecode(np.frombuffer(response.content, np.uint8), cv2.IMREAD_COLOR)


def test_a_close_up_shows_only_its_part_of_the_drawing_enlarged(client, style, front, add):
    corner = add("details", view="front", x=50 / 300, y=50 / 400, radius=0.1, title="Corner")
    picture = image(client, f"/styles/{style['id']}/details/{corner['id']}/image")
    height, width = picture.shape[:2]
    assert height == width >= 600
    assert picture[int(height * 0.25), int(width * 0.25)].tolist() == [255, 255, 255]
    assert picture[height // 2, int(width * 0.75)].max() < 90


def test_a_close_up_at_the_edge_is_padded_with_white(client, style, front, add):
    edge = add("details", view="front", x=0, y=0, radius=0.1)
    picture = image(client, f"/styles/{style['id']}/details/{edge['id']}/image")
    assert picture[5, 5].tolist() == [255, 255, 255]


def test_deleting_a_close_up_removes_the_arrows_inside_it(client, style, front, add, pack):
    detail = add("details", view="front", x=0.5, y=0.5, radius=0.1)
    inside = {"view": "front", "x": 0.5, "y": 0.5, "detail_id": detail["id"]}
    outside = {"view": "front", "x": 0.1, "y": 0.1}
    add("callouts", text="Only inside", targets=[inside])
    add("callouts", text="Both", targets=[inside, outside])
    assert client.delete(f"/styles/{style['id']}/details/{detail['id']}").status_code == 204
    left = [(row["text"], len(row["targets"])) for row in pack()["callouts"]]
    assert left == [("Both", 1)]


def test_an_outline_base_keeps_the_shape_and_drops_the_inner_lines(client, style, upload):
    seam = drawing(boxes=((50, 50, 250, 350), (50, 200, 250, 350)))
    asset = upload(seam).json()
    url = f"/styles/{style['id']}/figures/inner_front"
    client.put(url, json={"asset_id": asset["id"], "outline_only": True})
    picture = image(client, f"{url}/image?filled=false")
    assert picture[200, 150].tolist() == [255, 255, 255]
    assert picture[195:205, 45:56].min() < 90


def test_lines_drawn_on_top_are_kept_with_the_drawing(client, style, front):
    stroke = {"kind": "stitch", "points": [{"x": 0.1, "y": 0.1}, {"x": 0.5, "y": 0.5}]}
    body = {"asset_id": front["asset_id"], "strokes": [stroke]}
    saved = client.put(f"/styles/{style['id']}/figures/front", json=body).json()
    assert saved["strokes"] == [{**stroke, "curved": False}]
