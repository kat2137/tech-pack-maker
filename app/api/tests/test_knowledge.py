import pytest


@pytest.fixture
def learn(client):
    def send(text, **fields):
        entry = {"kind": "callout", "element": "collar", "reviewed": True, "text": text, **fields}
        return client.post("/knowledge", json=entry).json()

    return send


@pytest.fixture
def suggest(client, style):
    def ask(**params):
        response = client.get(f"/styles/{style['id']}/suggestions", params=params)
        return [entry["text"] for entry in response.json()]

    return ask


def test_the_most_specific_match_comes_first(add, learn, suggest):
    add("materials", role="main", name="Navy pig suede", construction="Suede")
    learn("Any garment")
    learn("Suede coat", garment_type="coat", fabric="suede")
    learn("Coat", garment_type="coat")
    assert suggest(kind="callout", element="collar") == ["Suede coat", "Coat", "Any garment"]


def test_entries_for_other_garments_fabrics_or_elements_are_left_out(add, learn, suggest):
    add("materials", role="main", name="Navy pig suede", construction="suede")
    learn("Dress collar", garment_type="dress")
    learn("Jersey collar", fabric="jersey")
    learn("Belt", element="belt")
    learn("Shoulder pads", kind="bom", element=None)
    assert suggest(kind="callout", element="collar") == []


def test_reviewed_entries_beat_unreviewed_ones(learn, suggest):
    learn("Unreviewed", reviewed=False)
    learn("Reviewed")
    assert suggest(kind="callout", element="collar") == ["Reviewed", "Unreviewed"]


def test_hidden_bom_items_are_suggested_by_garment_type(learn, suggest):
    learn("Shoulder pads", kind="bom", element=None, garment_type="coat")
    learn("Bra wire", kind="bom", element=None, garment_type="swim & lingerie")
    assert suggest(kind="bom") == ["Shoulder pads"]


def test_bom_items_tied_to_a_part_appear_only_when_that_part_is_on_the_style(add, learn, suggest):
    learn("Epaulette button", kind="bom", element="epaulette")
    assert suggest(kind="bom") == []
    add("callouts", text="Epaulettes edgestitched", element="epaulette")
    assert suggest(kind="bom") == ["Epaulette button"]


def test_callouts_of_a_finished_pack_become_unreviewed_knowledge(client, style, add, suggest):
    add("callouts", text="Funnel neck bagged out in self", element="collar")
    add("callouts", text="Sleeves fully lined")
    url = f"/styles/{style['id']}/knowledge"
    learnt = client.post(url).json()
    assert [(e["element"], e["garment_type"], e["reviewed"]) for e in learnt] == [
        ("collar", "coat", False)
    ]
    assert client.post(url).json() == []
    assert suggest(kind="callout", element="collar") == ["Funnel neck bagged out in self"]


@pytest.fixture
def import_entries(client):
    def send(*entries):
        shared = {"kind": "callout", "element": "collar", "garment_type": "coat"}
        response = client.post("/knowledge/import", json=[{**shared, **entry} for entry in entries])
        assert response.status_code == 200, response.text
        return response.json()

    return send


def known(client):
    return [(entry["text"], entry["fabric"]) for entry in client.get("/knowledge").json()]


def test_importing_the_same_file_twice_adds_nothing(client, import_entries):
    entry = {"text": "Collar fused", "fabric": "boucle"}
    assert import_entries(entry) == {"added": 1, "updated": 0, "kept": 0}
    assert import_entries(entry)["added"] == 0
    assert known(client) == [("Collar fused", "boucle")]


def test_import_updates_an_unreviewed_entry(client, learn, import_entries):
    learn("Collar fused", garment_type="coat", fabric="suede", reviewed=False)
    result = import_entries({"text": "collar fused", "fabric": None, "seen_in": 3})
    assert result == {"added": 0, "updated": 1, "kept": 0}
    assert known(client) == [("collar fused", None)]


def test_import_never_changes_an_entry_you_reviewed(client, learn, import_entries):
    learn("Collar fused", garment_type="coat", fabric="suede", reviewed=True)
    assert import_entries({"text": "Collar fused", "fabric": None})["kept"] == 1
    assert known(client) == [("Collar fused", "suede")]


def test_import_refreshes_where_a_reviewed_entry_came_from(client, learn, import_entries):
    learn("Collar fused", garment_type="coat", reviewed=True, source_ref="Client coat")
    import_entries({"text": "Collar fused", "source_ref": "Coat 01", "seen_in": 2})
    [entry] = client.get("/knowledge").json()
    assert (entry["source_ref"], entry["seen_in"], entry["reviewed"]) == ("Coat 01", 2, True)


def test_learnt_descriptions_leave_the_brand_out(client, style, add):
    client.put(f"/styles/{style['id']}", json={**style, "brand": "Client", "season": "AW27"})
    add("callouts", text="Collar fused", element="collar")
    [learnt] = client.post(f"/styles/{style['id']}/knowledge").json()
    assert learnt["source_ref"] == f"AW27 {style['name']}"


def test_descriptions_used_in_more_packs_come_first(learn, suggest):
    learn("Rare", seen_in=1)
    learn("Common", seen_in=5)
    assert suggest(kind="callout", element="collar") == ["Common", "Rare"]


def test_descriptions_for_another_fabric_come_last(add, learn, suggest):
    add("materials", role="main", name="Navy pig suede", construction="suede")
    learn("Boucle coat", garment_type="coat", fabric="boucle", seen_in=9)
    learn("Suede coat", garment_type="coat", fabric="suede")
    learn("Coat", garment_type="coat")
    assert suggest(kind="callout", element="collar") == ["Suede coat", "Coat", "Boucle coat"]


@pytest.fixture
def described(client, style):
    def put(**fields):
        response = client.put(f"/styles/{style['id']}", json={**style, **fields})
        assert response.status_code == 200, response.text

    return put


def test_descriptions_for_the_same_subtype_come_first(described, learn, suggest):
    described(subtype="trench coat")
    learn("Any coat", garment_type="coat")
    learn("Trench", garment_type="coat", subtype="trench coat")
    assert suggest(kind="callout", element="collar") == ["Trench", "Any coat"]


def test_descriptions_for_another_subtype_come_after_general_ones(described, learn, suggest):
    described(subtype="trench coat")
    learn("Parka", garment_type="coat", subtype="parka", seen_in=9)
    learn("Any coat", garment_type="coat")
    assert suggest(kind="callout", element="collar") == ["Any coat", "Parka"]


def test_descriptions_for_the_other_gender_come_last(described, learn, suggest):
    described(gender="womenswear")
    learn("Menswear", garment_type="coat", gender="menswear", seen_in=9)
    learn("Unisex", garment_type="coat", gender="unisex")
    learn("Womenswear", garment_type="coat", gender="womenswear")
    assert suggest(kind="callout", element="collar") == ["Womenswear", "Unisex", "Menswear"]


def test_learnt_descriptions_keep_the_subtype_and_gender(client, style, described, add):
    described(subtype="trench coat", gender="womenswear")
    add("callouts", text="Storm flap", element="collar")
    [learnt] = client.post(f"/styles/{style['id']}/knowledge").json()
    assert (learnt["subtype"], learnt["gender"]) == ("trench coat", "womenswear")


def test_import_fills_a_missing_subtype_on_a_reviewed_entry(client, learn, import_entries):
    learn("Collar fused", garment_type="coat", reviewed=True)
    learn("Collar bagged out", garment_type="coat", subtype="pea coat", reviewed=True)
    fields = {"subtype": "trench coat", "gender": "womenswear"}
    import_entries({"text": "Collar fused", **fields}, {"text": "Collar bagged out", **fields})
    entries = {e["text"]: (e["subtype"], e["gender"]) for e in client.get("/knowledge").json()}
    assert entries == {
        "Collar fused": ("trench coat", "womenswear"),
        "Collar bagged out": ("pea coat", "womenswear"),
    }
