def test_a_style_is_listed_in_its_collection(client):
    collection = client.post("/collections", json={"name": "AW27", "season": "AW27"}).json()
    client.post("/styles", json={"name": "Trench", "collection_id": collection["id"]})
    (card,) = client.get("/styles").json()
    assert card["collection_id"] == collection["id"]
    assert [c["name"] for c in client.get("/collections").json()] == ["AW27"]


def test_a_style_cannot_join_another_workspaces_collection(client, as_workspace):
    as_workspace("someone-else")
    foreign = client.post("/collections", json={"name": "Theirs"}).json()
    as_workspace("local")
    body = {"name": "Trench", "collection_id": foreign["id"]}
    assert client.post("/styles", json=body).status_code == 404


def test_cards_count_what_is_left_to_confirm(client, add):
    add("materials", role="trim", name="Shoulder pads", source="inferred")
    (card,) = client.get("/styles").json()
    assert card["to_confirm_count"] == 1


def test_choices_include_the_words_used_in_the_knowledge(client):
    entry = {"kind": "callout", "text": "x", "garment_type": "kaftan", "fabric": "organza"}
    client.post("/knowledge", json=entry)
    choices = client.get("/options").json()
    assert "kaftan" in choices["garment_types"] and "coat" in choices["garment_types"]
    assert "organza" in choices["fabrics"]
    assert len(choices["parts"]) == 36


def test_choices_list_subtypes_per_garment_and_the_genders(client):
    entry = {"kind": "callout", "text": "x", "garment_type": "coat", "subtype": "opera coat"}
    client.post("/knowledge", json=entry)
    choices = client.get("/options").json()
    assert {"trench coat", "parka", "opera coat"} <= set(choices["subtypes"]["coat"])
    assert "blazer" in choices["subtypes"]["jacket"]
    assert choices["genders"] == ["womenswear", "menswear", "unisex"]


def test_the_fabric_is_assumed_from_its_name_and_marked_to_confirm(client, style, pack):
    body = {"role": "main", "name": "Navy pig suede", "construction": ""}
    entry = {"kind": "callout", "text": "x", "fabric": "suede"}
    client.post("/knowledge", json=entry)
    client.post(f"/styles/{style['id']}/materials", json=body)
    (fabric,) = pack()["materials"]
    assert (fabric["construction"], fabric["source"]) == ("suede", "inferred")
    assert [item["id"] for item in pack()["to_confirm"]] == [fabric["id"]]
