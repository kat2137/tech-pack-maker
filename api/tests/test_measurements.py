def line(x1, y1, x2, y2):
    return {"view": "front", "points": [{"x": x1, "y": y1}, {"x": x2, "y": y2}]}


def test_cm_stay_empty_until_someone_measures(client, style, add, pack):
    add("measurements", name="Length", value_cm=100, lines=[line(0.5, 0, 0.5, 1)])
    add("measurements", name="Width", lines=[line(0, 0.5, 1, 0.5)])
    assert [row["value_cm"] for row in pack()["measurements"]] == [100, None]
    assert pack()["to_confirm"] == []


def test_moving_a_line_does_not_confirm_a_value(client, style, add):
    row = add("measurements", name="Width", value_cm=70, source="inferred")
    url = f"/styles/{style['id']}/measurements/{row['id']}"
    saved = client.put(url, json={**row, "lines": [line(0, 0, 1, 0)]}).json()
    assert (saved["source"], saved["confirmed"]) == ("inferred", False)
