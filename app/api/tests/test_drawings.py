import cv2
import numpy as np
import pytest
from conftest import drawing

TIP = {"x": 0.25, "y": 0.75}


@pytest.fixture
def library(client, upload):
    def save(**fields):
        shape = fields.get("strokes")
        asset = None if shape else upload(drawing(size=(400, 200), boxes=((20, 20, 180, 380),)))
        body = {
            "title": "Cuff, opened",
            "shows": "opened",
            "element": "cuffs",
            "garment_type": "jacket",
            "source_ref": "Jacket 01",
            "asset_id": asset and asset.json()["id"],
            **fields,
        }
        response = client.post("/drawings", json=body)
        assert response.status_code == 201, response.text
        return response.json()

    return save


@pytest.fixture
def use(client, style):
    def send(saved, **fields):
        return client.post(f"/styles/{style['id']}/drawings/{saved['id']}/use", json=fields)

    return send


def picture(client, url):
    response = client.get(url)
    assert response.status_code == 200, response.text
    return cv2.imdecode(np.frombuffer(response.content, np.uint8), cv2.IMREAD_COLOR)


def test_a_library_drawing_can_be_corrected(client, library):
    cuff = library()
    fields = {key: value for key, value in cuff.items() if key != "id"}
    response = client.put(f"/drawings/{cuff['id']}", json={**fields, "source_ref": "Jacket 02"})
    assert response.status_code == 200, response.text
    assert client.get("/drawings").json() == [{**cuff, "source_ref": "Jacket 02"}]


def test_using_a_drawing_brings_its_descriptions_and_bom(library, use, pack):
    cuff = library(
        callouts=[{"text": "Cuffs fused", "element": "cuffs", "points": [TIP]}],
        materials=[{"role": "trim", "name": "Corozo buttons 15mm", "placement": "Sleeve plackets"}],
    )
    assert use(cuff).status_code == 201
    style = pack()
    [detail], [callout], [button] = style["details"], style["callouts"], style["materials"]
    assert (detail["title"], detail["round"]) == ("Cuff, opened", False)
    assert callout["targets"] == [{"view": "front", "detail_id": detail["id"], **TIP}]
    assert button["placement"] == "Sleeve plackets"
    assert {row["collection"] for row in style["to_confirm"]} == {
        "details",
        "callouts",
        "materials",
    }


def test_a_material_already_listed_is_not_added_twice(library, use, add, pack):
    add("materials", role="trim", name="Corozo Buttons 15mm")
    use(library(materials=[{"role": "trim", "name": "Corozo buttons 15mm"}]))
    assert len(pack()["materials"]) == 1


def test_a_drawing_keeps_its_proportions_in_a_square(client, style, library, use, pack):
    use(library())
    detail = pack()["details"][0]
    image = picture(client, f"/styles/{style['id']}/details/{detail['id']}/image")
    height, width = image.shape[:2]
    ys, xs = np.where(image.min(axis=2) < 90)
    assert height == width
    assert np.ptp(ys) / np.ptp(xs) == pytest.approx(360 / 160, rel=0.05)
    assert np.ptp(ys) > height * 0.85


def test_a_hidden_shape_is_drawn_on_the_flat_where_you_click(client, style, upload, library, use):
    flat = upload(drawing(size=(400, 200), boxes=((20, 20, 180, 380),))).json()
    client.put(f"/styles/{style['id']}/figures/front", json={"asset_id": flat["id"]})
    corners = [{"x": 0, "y": 0}, {"x": 1, "y": 0}, {"x": 1, "y": 1}]
    bag = library(
        shows="hidden",
        strokes=[{"kind": "hidden", "points": corners}],
        callouts=[{"text": "Pocket overlocked", "element": "pocket", "points": [corners[2]]}],
    )
    assert use(bag, view="front", x=0.5, y=0.5, size=0.2).status_code == 201
    saved = client.get(f"/styles/{style['id']}").json()
    points = saved["figures"][0]["strokes"][0]["points"]
    assert [(round(p["x"], 3), round(p["y"], 3)) for p in points] == [
        (0.4, 0.45),
        (0.6, 0.45),
        (0.6, 0.55),
    ]
    target = saved["callouts"][0]["targets"][0]
    assert (target["view"], target["detail_id"], round(target["x"], 3)) == ("front", None, 0.6)
    assert saved["details"] == []


def test_a_hidden_shape_can_be_mirrored(client, style, upload, library, use, pack):
    flat = upload(drawing()).json()
    client.put(f"/styles/{style['id']}/figures/front", json={"asset_id": flat["id"]})
    line = [{"x": 0, "y": 0}, {"x": 1, "y": 1}]
    bag = library(shows="hidden", strokes=[{"kind": "hidden", "points": line}])
    use(bag, view="front", x=0.5, y=0.5, size=0.2, mirrored=True)
    first, last = pack()["figures"][0]["strokes"][0]["points"]
    assert first["x"] > last["x"]


def test_a_hidden_shape_needs_a_flat_to_sit_on(library, use):
    bag = library(shows="hidden", strokes=[{"points": [{"x": 0, "y": 0}, {"x": 1, "y": 1}]}])
    assert use(bag, view="front", x=0.5, y=0.5).status_code == 409


def test_a_library_entry_needs_a_drawing_or_a_shape(client):
    body = {"title": "Empty", "shows": "opened"}
    assert client.post("/drawings", json=body).status_code == 422


def test_drawings_for_this_garment_and_its_parts_come_first(client, style, library, add):
    library(title="Dress cuff", garment_type="dress")
    library(title="Coat belt", garment_type="coat", element="belt")
    library(title="Coat cuff", garment_type="coat")
    add("callouts", text="Cuff", element="cuffs", targets=[])
    found = client.get(f"/styles/{style['id']}/drawings").json()
    assert [row["title"] for row in found] == ["Coat cuff", "Coat belt", "Dress cuff"]


def test_a_close_up_can_be_saved_for_other_styles(client, style, upload, add, pack):
    flat = upload(drawing()).json()
    client.put(f"/styles/{style['id']}/figures/front", json={"asset_id": flat["id"]})
    detail = add("details", view="front", x=0.2, y=0.2, radius=0.1, title="Corner")
    target = {"view": "front", "detail_id": detail["id"], **TIP}
    add("callouts", text="Corner bagged out", element="cuffs", targets=[target])
    saved = client.post(
        f"/styles/{style['id']}/details/{detail['id']}/save",
        json={"title": "Corner", "shows": "closeup", "element": "cuffs"},
    )
    assert saved.status_code == 201, saved.text
    entry = saved.json()
    assert (entry["round"], entry["garment_type"]) == (True, "coat")
    assert entry["callouts"] == [{"text": "Corner bagged out", "element": "cuffs", "points": [TIP]}]
    other = client.post("/styles", json={"name": "Other"}).json()
    assert (
        client.post(f"/styles/{other['id']}/drawings/{entry['id']}/use", json={}).status_code == 201
    )
    [copied] = client.get(f"/styles/{other['id']}").json()["details"]
    image = picture(client, f"/styles/{other['id']}/details/{copied['id']}/image")
    assert image.min() < 90


def test_deleting_a_library_drawing_keeps_it_in_tech_packs(client, style, library, use, pack):
    cuff = library()
    use(cuff)
    assert client.delete(f"/drawings/{cuff['id']}").status_code == 204
    detail = pack()["details"][0]
    picture(client, f"/styles/{style['id']}/details/{detail['id']}/image")


def test_other_workspaces_cannot_see_or_use_a_drawing(client, style, library, as_workspace):
    cuff = library()
    as_workspace("someone-else")
    assert client.get("/drawings").json() == []
    assert client.delete(f"/drawings/{cuff['id']}").status_code == 404
    mine = client.post("/styles", json={"name": "Mine"}).json()
    assert (
        client.post(f"/styles/{mine['id']}/drawings/{cuff['id']}/use", json={}).status_code == 404
    )
