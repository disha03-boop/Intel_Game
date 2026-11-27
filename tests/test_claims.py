import json
import re

from app.content import ROOT, load_json

CUSTOMER_LANGS = ["en", "hinglish", "hi", "kn"]
NON_FACT_SECTIONS = {"staff", "budget"}


def strings(node, path=""):
    if isinstance(node, dict):
        for k, v in node.items():
            yield from strings(v, f"{path}.{k}" if path else k)
    elif isinstance(node, list):
        for v in node:
            yield from strings(v, path)
    else:
        yield path, str(node)


def test_every_claim_has_source_and_date():
    claims = load_json("claims")
    ids = [c["id"] for c in claims]
    assert len(ids) == len(set(ids))
    for c in claims:
        for field in ("id", "text", "tier_scope", "source_url", "source_type", "verified_on", "status", "shown_in"):
            assert c.get(field), f"{c['id']} missing {field}"
        assert c["source_url"].startswith("https://")
        assert re.fullmatch(r"\d{4}-\d{2}-\d{2}", c["verified_on"])


def test_no_fact_number_outside_register():
    register = " ".join(c["text"] for c in load_json("claims"))
    register_numbers = set(re.findall(r"\d+", register))
    for lang in CUSTOMER_LANGS:
        data = json.loads((ROOT / "web" / "i18n" / f"{lang}.json").read_text(encoding="utf-8"))
        for path, s in strings(data):
            if path.split(".")[0] in NON_FACT_SECTIONS:
                continue
            for n in re.findall(r"\d+", s):
                assert int(n) <= 20 or n in register_numbers, f"{lang}:{path} uses {n} which is not in claims.json"


def test_never_superlatives():
    data = json.loads((ROOT / "web" / "i18n" / "en.json").read_text(encoding="utf-8"))
    for path, s in strings(data):
        if path.startswith("staff"):
            continue
        assert not re.search(r"\b(fastest|most secure)\b", s, re.I), path
