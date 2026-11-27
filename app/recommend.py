import re

BANDS = {
    "u60": (0, 60000),
    "60_80": (60000, 80000),
    "80_100": (80000, 100000),
    "100_130": (100000, 130000),
    "130p": (130000, 10_000_000),
}
ROUND_PRIORITY = {"R1": "Price", "R2": "Privacy", "R3": "Speed", "R4": "Gaming", "R5": "Battery"}
GPU = {"arc12": 1.0, "arc4": 0.6, "basic": 0.2}
PERSONAS = {
    "Privacy": "vault_keeper",
    "Battery": "unplugged_nomad",
    "Gaming": "frame_warrior",
    "Speed": "reel_machine",
    "Looks": "aesthetic_creator",
    "Price": "smart_spender",
}


def clamp(x):
    return max(0.0, min(1.0, x))


def persona(priorities):
    return PERSONAS.get(priorities[0], "all_rounder") if priorities else "all_rounder"


def budget_fit(price, band):
    hi = BANDS[band][1]
    if price <= hi:
        return 1.0
    return clamp(1 - ((price - hi) / hi) / 0.25)


def cpu_class(name):
    m = re.search(r"Ultra\s+(?:X)?(\d)", name)
    if m:
        return {5: 0.6, 7: 0.8, 9: 1.0}.get(int(m.group(1)), 0.6)
    m = re.search(r"Core\s+(\d)", name)
    if m:
        return {3: 0.2, 5: 0.35, 7: 0.5}.get(int(m.group(1)), 0.3)
    return 0.1


def priority_score(p, s, price_range):
    if p == "Battery":
        return clamp((s["battery_wh"] - 40) / 40)
    if p == "Speed":
        return 0.6 * cpu_class(s["cpu_name"]) + 0.4 * clamp((s["ram_gb"] - 8) / 24)
    if p == "Gaming":
        return GPU.get(s["gpu_class"], 0.2)
    if p == "Privacy":
        return clamp(s["npu_tops"] / 50)
    if p == "Looks":
        return 0.5 * clamp(len(s["colours"]) / 3) + 0.5 * clamp((2.0 - s["weight_kg"]) / 0.9)
    if p == "Price":
        lo, hi = price_range
        return 1.0 if hi == lo else 1 - (s["price_inr"] - lo) / (hi - lo)
    return 0.5


def perf_priority(performance):
    best, gain = None, 0
    for rid, r in (performance or {}).items():
        g = r.get("ai_points", 0) - r.get("looks_points", 0)
        if rid in ROUND_PRIORITY and g > gain:
            best, gain = ROUND_PRIORITY[rid], g
    return best


def ai_tier_score(s):
    if s["tier"] == "ultra" and s["npu_tops"] >= 40:
        return 1.0
    return 0.5 if s["tier"] == "core3" else 0.0


def spec_score(s):
    return ((s["ram_gb"] >= 16) + (s["ssd_gb"] >= 512) + (s["battery_wh"] >= 55)) / 3


def score(s, band, priorities, perf_p, price_range):
    weighted = list(zip(priorities[:2], (0.5, 0.3)))
    if perf_p:
        weighted.append((perf_p, 0.2))
    total = sum(w for _, w in weighted)
    pf = sum(w * priority_score(p, s, price_range) for p, w in weighted) / total if total else 0.5
    return 0.35 * budget_fit(s["price_inr"], band) + 0.30 * pf + 0.20 * ai_tier_score(s) + 0.15 * spec_score(s)


def reason(s, top):
    if top == "Battery":
        return {"key": "reason.battery", "vars": {"wh": round(s["battery_wh"])}}
    if top == "Speed":
        return {"key": "reason.speed", "vars": {"ram": s["ram_gb"]}}
    if top == "Gaming":
        return {"key": "reason.gaming_" + s["gpu_class"], "vars": {}}
    if top == "Privacy":
        return {"key": "reason.privacy_" + s["tier"], "vars": {}}
    if top == "Looks":
        return {"key": "reason.looks", "vars": {"colours": len(s["colours"]), "kg": s["weight_kg"]}}
    if top == "Price":
        return {"key": "reason.price", "vars": {"price": s["price_inr"]}}
    return {"key": "reason.all", "vars": {"ram": s["ram_gb"], "wh": round(s["battery_wh"])}}


def pick(s, role, label, top, label_vars=None):
    return {**s, "role": role, "label": label, "label_vars": label_vars or {}, "reason": reason(s, top)}


def recommend(catalog, budget_band, priorities, performance=None):
    priorities = list(priorities or [])
    top = priorities[0] if priorities else None
    cands = [s for s in catalog if s["in_stock"] and s["tier"] in ("ultra", "core3")]
    out = {"hero": None, "value": None, "stretch": None, "no_match": False, "message_key": None,
           "persona": persona(priorities)}
    if not cands:
        out.update(no_match=True, message_key="match.empty")
        return out

    prices = [s["price_inr"] for s in cands]
    pr = (min(prices), max(prices))
    pp = perf_priority(performance)
    ranked = sorted(cands, key=lambda s: score(s, budget_band, priorities, pp, pr), reverse=True)
    hi = BANDS[budget_band][1]
    fits = [s for s in ranked if s["price_inr"] <= hi]
    ultra_fit = [s for s in fits if s["tier"] == "ultra"]
    core_fit = [s for s in fits if s["tier"] == "core3"]
    ultra_above = [s for s in ranked if s["tier"] == "ultra" and s["price_inr"] > hi]

    if ultra_fit:
        hero = ultra_fit[0]
        cheaper = [s for s in fits if s is not hero and s["price_inr"] < hero["price_inr"]]
        value = cheaper[0] if cheaper else next((s for s in fits if s is not hero), None)
        stretch = ultra_above[0] if ultra_above else next(
            (s for s in ultra_fit if s is not hero and s is not value), None)
        out["hero"] = pick(hero, "hero", "label.full_ai_pc", top)
        if value:
            out["value"] = pick(value, "value", "label.value", top)
        if stretch:
            out["stretch"] = pick(stretch, "stretch", "label.stretch", top,
                                  {"more": max(0, stretch["price_inr"] - hero["price_inr"])})
        return out

    if core_fit:
        hero = core_fit[0]
        out["hero"] = pick(hero, "hero", "label.ai_ready_value", top)
        if len(core_fit) > 1:
            out["value"] = pick(core_fit[1], "value", "label.ai_ready", top)
        if ultra_above:
            near = [s for s in ultra_above if s["price_inr"] <= hi * 1.35]
            stretch = near[0] if near else min(ultra_above, key=lambda s: s["price_inr"])
            out["stretch"] = pick(stretch, "stretch", "label.stretch_full", top,
                                  {"more": stretch["price_inr"] - hero["price_inr"]})
        return out

    closest = sorted(cands, key=lambda s: abs(s["price_inr"] - hi))
    roles = ["hero", "value", "stretch"]
    for role, s in zip(roles, closest):
        out[role] = pick(s, role, "label.full_ai_pc" if s["tier"] == "ultra" else "label.ai_ready", top)
    out.update(no_match=True, message_key="match.closest")
    return out
