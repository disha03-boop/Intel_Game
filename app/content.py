import csv
import io
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content"
WEB = ROOT / "web"

CATALOG_FIELDS = [
    "sku", "brand", "model", "price_inr", "cpu_name", "tier", "npu_tops", "ram_gb", "ssd_gb",
    "battery_wh", "gpu_class", "weight_kg", "colours", "shelf_location", "in_stock", "staff_verified",
]
PUBLIC_FILES = ["tuning", "gut_cards", "claims", "app_compat", "proof_cards", "scripts", "objections", "sniper_tags"]


def load_json(name):
    return json.loads((CONTENT / f"{name}.json").read_text(encoding="utf-8"))


def load_config():
    return load_json("config")


def save_config(cfg):
    (CONTENT / "config.json").write_text(json.dumps(cfg, indent=2, ensure_ascii=False), encoding="utf-8")


def public_config(cfg=None):
    cfg = cfg or load_config()
    return {k: v for k, v in cfg.items() if k != "staff_pin"}


def _truthy(v):
    return str(v).strip().lower() in ("1", "true", "yes", "y")


def parse_catalog(text):
    rows = []
    for r in csv.DictReader(io.StringIO(text.strip())):
        r = {k.strip(): (v or "").strip() for k, v in r.items() if k}
        missing = [f for f in CATALOG_FIELDS if f not in r]
        if missing:
            raise ValueError(f"missing columns: {', '.join(missing)}")
        rows.append({
            "sku": r["sku"],
            "brand": r["brand"],
            "model": r["model"],
            "price_inr": int(float(r["price_inr"])),
            "cpu_name": r["cpu_name"],
            "tier": r["tier"],
            "npu_tops": float(r["npu_tops"] or 0),
            "ram_gb": int(float(r["ram_gb"])),
            "ssd_gb": int(float(r["ssd_gb"])),
            "battery_wh": float(r["battery_wh"] or 0),
            "gpu_class": r["gpu_class"],
            "weight_kg": float(r["weight_kg"]),
            "colours": [c.strip() for c in r["colours"].split("|") if c.strip()],
            "shelf_location": r["shelf_location"],
            "in_stock": _truthy(r["in_stock"]),
            "staff_verified": _truthy(r["staff_verified"]),
        })
    return rows


def catalog_to_csv(rows):
    out = io.StringIO()
    w = csv.DictWriter(out, fieldnames=CATALOG_FIELDS, lineterminator="\n")
    w.writeheader()
    for r in rows:
        w.writerow({
            **r,
            "colours": "|".join(r["colours"]),
            "in_stock": "1" if r["in_stock"] else "0",
            "staff_verified": "1" if r["staff_verified"] else "0",
        })
    return out.getvalue()


_catalog = None


def catalog():
    global _catalog
    if _catalog is None:
        _catalog = parse_catalog((CONTENT / "catalog.csv").read_text(encoding="utf-8"))
    return _catalog


def save_catalog(rows):
    global _catalog
    (CONTENT / "catalog.csv").write_text(catalog_to_csv(rows), encoding="utf-8")
    _catalog = rows


def bundle():
    data = {name: load_json(name) for name in PUBLIC_FILES}
    data["config"] = public_config()
    data["catalog"] = catalog()
    return data
