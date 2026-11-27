import time

from app import content

NOW = int(time.time() * 1000)


def ev(sid, name, ts, **payload):
    return {"session_id": sid, "ts": NOW + ts, "name": name, "payload": payload}


def test_bundle_hides_pin(client):
    b = client.get("/api/bundle").json()
    assert "staff_pin" not in b["config"]
    assert b["catalog"] and b["claims"] and b["tuning"]
    assert "staff_pin" not in client.get("/api/config").json()


def test_static_app_served(client):
    assert "Looks vs Legs" in client.get("/").text
    assert client.get("/staff/live").status_code == 200
    assert client.get("/staff/quickstart").status_code == 200
    assert client.get("/sw.js").status_code == 200


def test_event_batching_builds_session(client, staff_headers):
    sid = "s1"
    batch = [
        ev(sid, "start", 1000, language="en", mode="standard"),
        ev(sid, "intent_before", 1100, value=3),
        ev(sid, "priorities", 1200, value=["Battery", "Price"]),
        ev(sid, "budget", 1300, value="80_100"),
        ev(sid, "act_end", 1400, act=1, laptop="typical"),
        ev(sid, "sniper_answer", 1500, q=1, correct=True),
        ev(sid, "sniper_answer", 1600, q=2, correct=False),
        ev(sid, "sniper_answer", 1700, q=3, correct=True),
        ev(sid, "finish", 1800, claim_code="AB2C", ai_points=900, typical_points=400),
    ]
    assert client.post("/api/events", json=batch).json() == {"stored": len(batch)}
    s = client.get("/api/staff/session/ab2c", headers=staff_headers).json()
    assert s["completed"] == 1 and s["sniper_correct"] == 2 and s["budget_band"] == "80_100"
    assert s["rounds_played"] == '["typical"]'


def test_lead_needs_consent_and_age(client):
    base = {"session_id": "s1", "name": "Asha", "phone": "9876543210"}
    assert client.post("/api/leads", json=base).status_code == 400
    assert client.post("/api/leads", json={**base, "age_ok": True}).status_code == 400
    assert client.post("/api/leads", json={**base, "consent": True}).status_code == 400
    assert client.post("/api/leads", json={**base, "age_ok": True, "consent": True}).status_code == 200


def test_lead_stored_only_with_consent(client, staff_headers):
    client.post("/api/leads", json={"session_id": "x", "name": "A", "phone": "9876543210"})
    client.post("/api/leads", json={"session_id": "y", "name": "B", "phone": "9876543211", "age_ok": True, "consent": True})
    csv = client.get("/api/staff/export?kind=leads", headers=staff_headers).text
    assert "9876543211" in csv and "9876543210" not in csv


def test_pin_gate(client):
    assert client.get("/api/staff/dashboard").status_code == 401
    pin = str(content.load_config()["staff_pin"])
    wrong = "1111" if pin != "1111" else "2222"
    assert client.post("/api/staff/login", json={"pin": wrong}).status_code == 403
    token = client.post("/api/staff/login", json={"pin": pin}).json()["token"]
    assert client.get("/api/staff/dashboard", headers={"X-Staff-Token": token}).status_code == 200
    assert client.get(f"/api/staff/export?kind=events&token={token}").status_code == 200


def test_alert_rule(client, staff_headers):
    match = {"persona": "vault_keeper", "skus": ["HP-OB5-U5"], "shelf": "Aisle 2 Shelf A"}
    client.post("/api/events", json=[ev("cold", "intent_before", 1, value=2), ev("cold", "match_view", 2, **match)])
    assert client.get("/api/staff/live", headers=staff_headers).json() == []
    client.post("/api/events", json=[ev("hot", "intent_before", 1, value=4), ev("hot", "match_view", 2, **match)])
    client.post("/api/events", json=[ev("cold", "shelf_tap", 3, **match)])
    live = client.get("/api/staff/live", headers=staff_headers).json()
    assert {a["session_id"] for a in live} == {"hot", "cold"}
    assert live[0]["laptops"][0]["sku"] == "HP-OB5-U5"
    a = live[0]["id"]
    assert client.post(f"/api/staff/alerts/{a}/claim", json={"staff_id": "ravi"}, headers=staff_headers).status_code == 200
    assert client.post(f"/api/staff/alerts/{a}/claim", json={"staff_id": "meena"}, headers=staff_headers).status_code == 409


def test_alert_not_duplicated(client, staff_headers):
    match = {"persona": "vault_keeper", "skus": ["HP-OB5-U5"], "shelf": "A"}
    client.post("/api/events", json=[ev("h", "intent_before", 1, value=5), ev("h", "match_view", 2, **match),
                                     ev("h", "shelf_tap", 3, **match)])
    assert len(client.get("/api/staff/live", headers=staff_headers).json()) == 1


def test_claim_code_redemption(client, staff_headers):
    client.post("/api/events", json=[ev("s", "match_view", 1, persona="frame_warrior", skus=["AS-ZB14-U7"], shelf="A"),
                                     ev("s", "finish", 2, claim_code="K7QX", ai_points=1, typical_points=1)])
    assert client.post("/api/staff/redeem", json={"claim_code": "ZZZZ", "sold": False}, headers=staff_headers).status_code == 404
    r = client.post("/api/staff/redeem", json={"claim_code": "k7qx", "sku": "AS-ZB14-U7", "sold": True, "staff_id": "ravi"},
                    headers=staff_headers)
    assert r.status_code == 200
    d = client.get("/api/staff/dashboard", headers=staff_headers).json()
    assert d["redemptions"] == 1 and d["sales"] == 1 and d["sold_skus"] == ["AS-ZB14-U7"]


def test_recommend_endpoint(client):
    r = client.post("/api/recommend", json={"budget_band": "80_100", "priorities": ["Battery"]}).json()
    assert r["hero"]["tier"] == "ultra"
    assert client.post("/api/recommend", json={"budget_band": "nope"}).status_code == 400


def test_leaderboard(client):
    client.post("/api/leaderboard", json={"initials": "abc", "ai_points": 500})
    client.post("/api/leaderboard", json={"initials": "XYZ", "ai_points": 900})
    assert client.post("/api/leaderboard", json={"initials": "A1", "ai_points": 5}).status_code == 400
    top = client.get("/api/leaderboard").json()
    assert [x["initials"] for x in top] == ["XYZ", "ABC"]


def test_qr_svg(client):
    r = client.get("/api/qr", params={"text": "https://wa.me/?text=hello"})
    assert r.status_code == 200 and r.headers["content-type"].startswith("image/svg+xml")
    assert 'xmlns="http://www.w3.org/2000/svg"' in r.text


def test_stamp_and_certify(client, staff_headers):
    assert client.post("/api/staff/stamp", json={"session_id": "s", "stamp": "offline"}, headers=staff_headers).status_code == 200
    r = client.post("/api/staff/certify", json={"name": "Ravi Kumar", "score": 5}, headers=staff_headers).json()
    assert r == {"staff_id": "ravi-kumar", "passed": True}
    team = client.get("/api/staff/team", headers=staff_headers).json()
    assert team[0]["certified_at"]


def test_catalog_import_roundtrip(client, staff_headers):
    original = (content.CONTENT / "catalog.csv").read_text(encoding="utf-8")
    try:
        assert client.post("/api/staff/catalog", content="sku,brand\nx,y", headers=staff_headers).status_code == 400
        r = client.post("/api/staff/catalog", content=original, headers={**staff_headers, "Content-Type": "text/csv"})
        assert r.json()["count"] == len(original.strip().splitlines()) - 1
    finally:
        (content.CONTENT / "catalog.csv").write_text(original, encoding="utf-8")
        content._catalog = None
