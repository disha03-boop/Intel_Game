import json
import re

from app.content import ROOT, load_json

BANNED = re.compile(r"\b(NPU|TOPS|XeSS|Xe|x86|Copilot)\b", re.I)
LANGS = ["en", "hinglish", "hi", "kn"]


def i18n(lang):
    return json.loads((ROOT / "web" / "i18n" / f"{lang}.json").read_text(encoding="utf-8"))


def walk(node, path=""):
    if isinstance(node, dict):
        for k, v in node.items():
            yield from walk(v, f"{path}.{k}" if path else k)
    elif isinstance(node, list):
        yield path, node
        for i, v in enumerate(node):
            yield from walk(v, f"{path}[{i}]")
    else:
        yield path, node


def customer_strings(node):
    for path, v in walk(node):
        if isinstance(v, str) and not path.startswith("staff"):
            yield path, v


def test_no_jargon_in_customer_copy():
    for lang in LANGS:
        for path, s in customer_strings(i18n(lang)):
            assert not BANNED.search(s), f"{lang}:{path}: {s}"


def test_no_jargon_in_customer_content():
    for name in ("gut_cards", "sniper_tags", "app_compat"):
        text = json.dumps(load_json(name))
        assert not BANNED.search(text), name
    for c in load_json("app_compat")["apps"]:
        assert c["verified"] in (True, False)


def test_translations_match_english_shape():
    en = dict(walk(i18n("en")))
    for lang in LANGS[1:]:
        for path, v in walk(i18n(lang)):
            assert path in en, f"{lang} has unknown key {path}"
            if isinstance(v, list):
                assert len(v) == len(en[path]), f"{lang}:{path} length differs"
            if isinstance(v, str):
                assert set(re.findall(r"\{\w+\}", v)) == set(re.findall(r"\{\w+\}", en[path])), f"{lang}:{path} placeholders"


def test_every_web_file_is_precached():
    sw = (ROOT / "web" / "sw.js").read_text(encoding="utf-8")
    for f in (ROOT / "web").rglob("*"):
        if f.is_file() and f.name != "sw.js":
            rel = "/" + f.relative_to(ROOT / "web").as_posix()
            assert f"'{rel}'" in sw, f"{rel} missing from sw.js CORE list"


def test_no_emoji_anywhere():
    emoji = re.compile("[\U0001F300-\U0001FAFF☀-➿]")
    for f in list((ROOT / "web").rglob("*")) + list((ROOT / "content").rglob("*")) + [ROOT / "README.md"]:
        if f.is_file() and f.suffix in (".js", ".json", ".html", ".css", ".md", ".csv"):
            assert not emoji.search(f.read_text(encoding="utf-8")), f
