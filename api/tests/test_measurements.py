import pytest
from conftest import drawing


@pytest.fixture
def front(client, style, upload):
    asset = upload(drawing((400, 300))).json()
    client.put(f"/styles/{style['id']}/figures/front", json={"asset_id": asset["id"]})


def line(x1, y1, x2, y2):
    return {"view": "front", "points": [{"x": x1, "y": y1}, {"x": x2, "y": y2}]}


def values(pack):
    return {row["name"]: (row["value_cm"], row["source"]) for row in pack()["measurements"]}


def estimate(client, style):
    return client.post(f"/styles/{style['id']}/measurements/estimate")


def test_missing_cm_are_estimated_from_one_known_measurement(client, style, front, add, pack):
    add("measurements", name="Length", value_cm=100, lines=[line(0.5, 0, 0.5, 1)])
    add("measurements", name="Width", lines=[line(0, 0.5, 1, 0.5)])
    assert estimate(client, style).status_code == 200
    assert values(pack) == {"Length": (100, "manual"), "Width": (75, "inferred")}
    assert [item["label"] for item in pack()["to_confirm"]] == ["Width"]


def test_estimates_are_never_used_to_estimate_others(client, style, front, add):
    add("measurements", name="A", value_cm=50, source="inferred", lines=[line(0, 0, 0, 1)])
    add("measurements", name="B", lines=[line(0, 0, 1, 0)])
    assert estimate(client, style).status_code == 409


def test_rows_without_a_line_stay_empty(client, style, front, add, pack):
    add("measurements", name="Length", value_cm=100, lines=[line(0.5, 0, 0.5, 1)])
    add("measurements", name="Belt")
    estimate(client, style)
    assert values(pack)["Belt"] == (None, "manual")


def test_moving_a_line_does_not_confirm_an_estimate(client, style, front, add):
    row = add("measurements", name="Width", value_cm=70, source="inferred")
    url = f"/styles/{style['id']}/measurements/{row['id']}"
    saved = client.put(url, json={**row, "lines": [line(0, 0, 1, 0)]}).json()
    assert (saved["source"], saved["confirmed"]) == ("inferred", False)
