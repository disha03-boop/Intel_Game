import json
import shutil
import subprocess

import pytest

from app.content import ROOT
from app.recommend import BANDS, recommend


def sku(price, tier="ultra", npu=47, ram=16, wh=60, gpu="arc4", in_stock=True, name=None):
    return {
        "sku": name or f"{tier}-{price}", "brand": "B", "model": "M", "price_inr": price,
        "cpu_name": "Intel Core Ultra 5 Series 3" if tier == "ultra" else "Intel Core 5 Series 3",
        "tier": tier, "npu_tops": npu, "ram_gb": ram, "ssd_gb": 512, "battery_wh": wh, "gpu_class": gpu,
        "weight_kg": 1.4, "colours": ["Silver"], "shelf_location": "A1", "in_stock": in_stock, "staff_verified": True,
    }


def test_ultra_in_budget_is_hero(catalog):
    r = recommend(catalog, "80_100", ["Battery", "Price"])
    assert r["hero"]["tier"] == "ultra"
    assert r["hero"]["price_inr"] <= BANDS["80_100"][1]
    assert r["hero"]["label"] == "label.full_ai_pc"
    assert not r["no_match"]


def test_core3_fallback_with_ultra_stretch(catalog):
    r = recommend(catalog, "60_80", ["Price", "Looks"])
    assert r["hero"]["tier"] == "core3"
    assert r["hero"]["label"] == "label.ai_ready_value"
    assert r["stretch"]["tier"] == "ultra"
    assert r["stretch"]["label"] == "label.stretch_full"
    assert r["stretch"]["label_vars"]["more"] == r["stretch"]["price_inr"] - r["hero"]["price_inr"]


def test_out_of_stock_and_older_filtered():
    cat = [sku(90000, in_stock=False, name="gone"), sku(85000, tier="older", npu=0, name="old"), sku(95000, name="ok")]
    r = recommend(cat, "80_100", ["Speed"])
    picks = [p["sku"] for p in (r["hero"], r["value"], r["stretch"]) if p]
    assert picks == ["ok"]


def test_empty_match_message():
    r = recommend([sku(90000, tier="older", npu=0)], "80_100", ["Speed"])
    assert r["hero"] is None and r["no_match"] and r["message_key"] == "match.empty"


def test_nothing_in_budget_returns_closest(catalog):
    r = recommend(catalog, "u60", ["Price"])
    assert r["no_match"] and r["message_key"] == "match.closest"
    assert r["hero"]["in_stock"]
    in_stock = [s for s in catalog if s["in_stock"] and s["tier"] in ("ultra", "core3")]
    assert r["hero"]["price_inr"] == min(s["price_inr"] for s in in_stock)


def test_reason_line_follows_top_priority(catalog):
    r = recommend(catalog, "130p", ["Battery", "Gaming"])
    assert r["hero"]["reason"]["key"] == "reason.battery"
    assert r["hero"]["reason"]["vars"]["wh"] == round(r["hero"]["battery_wh"])
    g = recommend(catalog, "130p", ["Gaming"])
    assert g["hero"]["reason"]["key"].startswith("reason.gaming_")


def test_priorities_change_shortlist(catalog):
    battery = recommend(catalog, "130p", ["Battery", "Privacy"])["hero"]["sku"]
    price = recommend(catalog, "130p", ["Price", "Looks"])["hero"]["sku"]
    assert battery != price


def test_budget_changes_shortlist(catalog):
    assert recommend(catalog, "80_100", ["Speed"])["hero"]["sku"] != recommend(catalog, "130p", ["Speed"])["hero"]["sku"]


def test_persona():
    assert recommend([sku(90000)], "80_100", ["Privacy"])["persona"] == "vault_keeper"
    assert recommend([sku(90000)], "80_100", [])["persona"] == "all_rounder"


@pytest.mark.skipif(not shutil.which("node"), reason="node not installed")
def test_js_mirror_matches_python(catalog):
    cases = [(b, p) for b in BANDS for p in (["Battery", "Price"], ["Gaming", "Speed"], ["Looks", "Privacy"], [])]
    script = (
        "import { recommend } from './web/js/recommend.js';"
        f"const cat = {json.dumps(catalog)}; const cases = {json.dumps(cases)};"
        "console.log(JSON.stringify(cases.map(([b, p]) => { const r = recommend(cat, b, p);"
        " return [r.hero?.sku, r.value?.sku, r.stretch?.sku, r.message_key]; })));"
    )
    out = subprocess.run(["node", "--input-type=module", "-e", script], cwd=ROOT, capture_output=True, text=True, check=True)
    js = json.loads(out.stdout)
    for (band, pr), got in zip(cases, js):
        r = recommend(catalog, band, pr)
        want = [r["hero"] and r["hero"]["sku"], r["value"] and r["value"]["sku"], r["stretch"] and r["stretch"]["sku"], r["message_key"]]
        assert got == want, (band, pr)
