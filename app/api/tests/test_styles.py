def test_new_style_starts_with_the_standard_pages(style):
    assert [(page["kind"], page["views"]) for page in style["pages"]] == [
        ("flats", ["front", "back"]),
        ("construction", ["front", "back"]),
        ("internal_bom", ["inner_front", "inner_back"]),
        ("measurements", ["front", "back"]),
        ("labels", ["front", "back"]),
    ]


def test_header_main_fabric_follows_the_main_material(client, style, add, pack):
    fabric = add("materials", role="main", name="Navy pig suede")
    assert pack()["main_fabric"] == "Navy pig suede"
    client.put(
        f"/styles/{style['id']}/materials/{fabric['id']}", json={**fabric, "name": "Black suede"}
    )
    assert pack()["main_fabric"] == "Black suede"


def test_placing_a_second_front_flat_replaces_the_first(client, style, upload, pack):
    first, second = upload().json(), upload().json()
    for asset in (first, second):
        client.put(f"/styles/{style['id']}/figures/front", json={"asset_id": asset["id"]})
    assert [figure["asset_id"] for figure in pack()["figures"]] == [second["id"]]


def test_one_callout_can_point_at_several_details(add):
    targets = [{"view": "inner_front", "x": 0.5, "y": y} for y in (0.1, 0.3, 0.5)]
    saved = add("callouts", text="3 snap buttons", targets=targets)["targets"]
    assert [(t["view"], t["x"], t["y"]) for t in saved] == [tuple(t.values()) for t in targets]


def test_target_outside_the_drawing_is_rejected(client, style):
    callout = {"text": "Hem", "targets": [{"view": "front", "x": 1.2, "y": 0.5}]}
    assert client.post(f"/styles/{style['id']}/callouts", json=callout).status_code == 422


def test_measurement_numbers_close_up_after_a_delete(client, style, add, pack):
    rows = [add("measurements", name=name) for name in ("Back depth", "Side seam", "Belt length")]
    client.delete(f"/styles/{style['id']}/measurements/{rows[1]['id']}")
    assert [(row["number"], row["name"]) for row in pack()["measurements"]] == [
        (1, "Back depth"),
        (2, "Belt length"),
    ]


def test_deleting_a_style_deletes_everything_in_it(client, style, add):
    callout = add("callouts", text="Chest seams topstitched")
    assert client.delete(f"/styles/{style['id']}").status_code == 204
    assert client.get("/styles").json() == []
    url = f"/styles/{style['id']}/callouts/{callout['id']}"
    assert client.put(url, json=callout).status_code == 404
