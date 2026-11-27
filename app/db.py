import json
import os
import sqlite3
import time
from datetime import date, datetime
from pathlib import Path

from .content import ROOT

DB_PATH = Path(os.environ.get("LVL_DB", ROOT / "data" / "lvl.db"))

SCHEMA = """
CREATE TABLE IF NOT EXISTS sessions(
  id TEXT PRIMARY KEY, started_at INTEGER, ended_at INTEGER, language TEXT, mode TEXT, staff_id TEXT,
  completed INTEGER DEFAULT 0, intent_before INTEGER, intent_after INTEGER, fun_rating INTEGER,
  budget_band TEXT, priorities TEXT, rounds_played TEXT DEFAULT '[]', gut_pick_card TEXT,
  sniper_correct INTEGER DEFAULT 0, persona TEXT, claim_code TEXT, ai_points INTEGER, typical_points INTEGER,
  hero_sku TEXT);
CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY, session_id TEXT, ts INTEGER, name TEXT, payload_json TEXT);
CREATE TABLE IF NOT EXISTS leads(id INTEGER PRIMARY KEY, session_id TEXT, name TEXT, phone TEXT,
  consent_text_version TEXT, consent_at INTEGER);
CREATE TABLE IF NOT EXISTS alerts(id INTEGER PRIMARY KEY, session_id TEXT, persona TEXT, sku_list TEXT,
  shelf_location TEXT, reason TEXT, created_at INTEGER, claimed_by TEXT, claimed_at INTEGER);
CREATE TABLE IF NOT EXISTS redemptions(id INTEGER PRIMARY KEY, claim_code TEXT, staff_id TEXT, sku TEXT,
  sold INTEGER, redeemed_at INTEGER);
CREATE TABLE IF NOT EXISTS passport_stamps(id INTEGER PRIMARY KEY, session_id TEXT, stamp TEXT, staff_id TEXT,
  stamped_at INTEGER);
CREATE TABLE IF NOT EXISTS leaderboard(id INTEGER PRIMARY KEY, day TEXT, initials TEXT, ai_points INTEGER);
CREATE TABLE IF NOT EXISTS staff(id TEXT PRIMARY KEY, name TEXT, certified_at INTEGER, quiz_score INTEGER);
CREATE INDEX IF NOT EXISTS ix_events_session ON events(session_id);
CREATE INDEX IF NOT EXISTS ix_sessions_code ON sessions(claim_code);
"""

DAY_MS = 86_400_000


def now_ms():
    return int(time.time() * 1000)


def day_of(ms):
    return datetime.fromtimestamp(ms / 1000).date().isoformat()


def day_bounds(day):
    start = datetime.fromisoformat(day).timestamp() * 1000
    return int(start), int(start + DAY_MS)


def today():
    return date.today().isoformat()


def connect():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(DB_PATH)
    con.row_factory = sqlite3.Row
    return con


def init(event_days=30, lead_days=90):
    with connect() as con:
        con.executescript(SCHEMA)
        cutoff = now_ms()
        con.execute("DELETE FROM events WHERE ts < ?", (cutoff - event_days * DAY_MS,))
        con.execute("DELETE FROM leads WHERE consent_at < ?", (cutoff - lead_days * DAY_MS,))


def rows(sql, args=()):
    with connect() as con:
        return [dict(r) for r in con.execute(sql, args).fetchall()]


def one(sql, args=()):
    r = rows(sql, args)
    return r[0] if r else None


# ---------- events ----------

def _ensure_session(con, sid, ts):
    con.execute("INSERT OR IGNORE INTO sessions(id, started_at) VALUES(?, ?)", (sid, ts))


def _create_alert(con, sid, p, reason, ts):
    existing = con.execute("SELECT id FROM alerts WHERE session_id=? AND claimed_by IS NULL", (sid,)).fetchone()
    if existing:
        con.execute("UPDATE alerts SET reason=?, created_at=? WHERE id=?", (reason, ts, existing["id"]))
        return
    con.execute(
        "INSERT INTO alerts(session_id, persona, sku_list, shelf_location, reason, created_at) VALUES(?,?,?,?,?,?)",
        (sid, p.get("persona"), json.dumps(p.get("skus", [])), p.get("shelf"), reason, ts),
    )


def apply_event(con, sid, ts, name, p):
    _ensure_session(con, sid, ts)
    set_ = lambda **kw: con.execute(
        f"UPDATE sessions SET {', '.join(f'{k}=?' for k in kw)} WHERE id=?", (*kw.values(), sid))
    if name == "start":
        set_(started_at=ts, language=p.get("language"), mode=p.get("mode"), staff_id=p.get("staff_id"))
    elif name == "intent_before":
        set_(intent_before=p.get("value"))
    elif name == "priorities":
        set_(priorities=json.dumps(p.get("value", [])))
    elif name == "budget":
        set_(budget_band=p.get("value"))
    elif name == "gut_pick":
        set_(gut_pick_card=p.get("card"))
    elif name == "act_end":
        cur = con.execute("SELECT rounds_played FROM sessions WHERE id=?", (sid,)).fetchone()["rounds_played"]
        played = json.loads(cur or "[]") + [p.get("laptop")]
        set_(rounds_played=json.dumps(played))
    elif name == "sniper_answer" and p.get("correct"):
        con.execute("UPDATE sessions SET sniper_correct = sniper_correct + 1 WHERE id=?", (sid,))
    elif name == "match_view":
        set_(persona=p.get("persona"), hero_sku=(p.get("skus") or [None])[0])
        intent = con.execute("SELECT intent_before FROM sessions WHERE id=?", (sid,)).fetchone()["intent_before"]
        if (intent or 0) >= 4:
            _create_alert(con, sid, p, "intent", ts)
    elif name == "shelf_tap":
        _create_alert(con, sid, p, "shelf", ts)
    elif name == "fun_rating":
        set_(fun_rating=p.get("value"))
    elif name == "intent_after":
        set_(intent_after=p.get("value"))
    elif name == "finish":
        set_(completed=1, ended_at=ts, claim_code=p.get("claim_code"), ai_points=p.get("ai_points"),
             typical_points=p.get("typical_points"))
    elif name == "idle_reset":
        set_(ended_at=ts)


def add_events(items):
    with connect() as con:
        for e in items:
            p = e.get("payload") or {}
            con.execute("INSERT INTO events(session_id, ts, name, payload_json) VALUES(?,?,?,?)",
                        (e["session_id"], e["ts"], e["name"], json.dumps(p)))
            apply_event(con, e["session_id"], e["ts"], e["name"], p)
    return len(items)


# ---------- leaderboard and leads ----------

def leaderboard(day=None):
    return rows("SELECT initials, ai_points FROM leaderboard WHERE day=? ORDER BY ai_points DESC, id LIMIT 10",
                (day or today(),))


def add_score(initials, points):
    with connect() as con:
        con.execute("INSERT INTO leaderboard(day, initials, ai_points) VALUES(?,?,?)", (today(), initials, points))


def reset_leaderboard():
    with connect() as con:
        con.execute("DELETE FROM leaderboard WHERE day=?", (today(),))


def add_lead(session_id, name, phone, version):
    with connect() as con:
        con.execute("INSERT INTO leads(session_id, name, phone, consent_text_version, consent_at) VALUES(?,?,?,?,?)",
                    (session_id, name, phone, version, now_ms()))


# ---------- staff ----------

def open_alerts():
    since = now_ms() - 2 * 3600_000
    return rows("SELECT * FROM alerts WHERE created_at > ? ORDER BY claimed_by IS NOT NULL, created_at DESC LIMIT 30",
                (since,))


def claim_alert(alert_id, staff_id):
    with connect() as con:
        cur = con.execute("UPDATE alerts SET claimed_by=?, claimed_at=? WHERE id=? AND claimed_by IS NULL",
                          (staff_id, now_ms(), alert_id))
        return cur.rowcount == 1


def session_by_code(code):
    return one("SELECT * FROM sessions WHERE claim_code=? ORDER BY started_at DESC", (code.upper(),))


def redeem(code, staff_id, sku, sold):
    with connect() as con:
        con.execute("INSERT INTO redemptions(claim_code, staff_id, sku, sold, redeemed_at) VALUES(?,?,?,?,?)",
                    (code.upper(), staff_id, sku, 1 if sold else 0, now_ms()))


def stamp(session_id, name, staff_id):
    with connect() as con:
        _ensure_session(con, session_id, now_ms())
        con.execute("INSERT INTO passport_stamps(session_id, stamp, staff_id, stamped_at) VALUES(?,?,?,?)",
                    (session_id, name, staff_id, now_ms()))
        con.execute("INSERT INTO events(session_id, ts, name, payload_json) VALUES(?,?,?,?)",
                    (session_id, now_ms(), "passport_stamp", json.dumps({"stamp": name, "staff_id": staff_id})))


def certify(staff_id, name, score, passed):
    with connect() as con:
        con.execute("INSERT INTO staff(id, name, certified_at, quiz_score) VALUES(?,?,?,?) "
                    "ON CONFLICT(id) DO UPDATE SET name=excluded.name, quiz_score=excluded.quiz_score, "
                    "certified_at=COALESCE(excluded.certified_at, staff.certified_at)",
                    (staff_id, name, now_ms() if passed else None, score))


def team():
    return rows("""
      SELECT s.id, s.name, s.certified_at, s.quiz_score,
        (SELECT COUNT(*) FROM sessions WHERE staff_id = s.id) AS assisted,
        (SELECT COUNT(*) FROM alerts WHERE claimed_by = s.id) AS alerts_handled,
        (SELECT COUNT(*) FROM redemptions WHERE staff_id = s.id) AS redeemed,
        (SELECT COUNT(*) FROM redemptions WHERE staff_id = s.id AND sold = 1) AS sold
      FROM staff s ORDER BY sold DESC, redeemed DESC, alerts_handled DESC""")


def _pct(n, d):
    return round(100 * n / d) if d else None


def dashboard(day=None):
    day = day or today()
    a, b = day_bounds(day)
    ss = rows("SELECT * FROM sessions WHERE started_at >= ? AND started_at < ?", (a, b))
    ev = rows("SELECT name, payload_json, session_id FROM events WHERE ts >= ? AND ts < ?", (a, b))
    done = [s for s in ss if s["completed"]]
    count = lambda n: sum(1 for e in ev if e["name"] == n)
    funs = [s["fun_rating"] for s in ss if s["fun_rating"] is not None]
    lifts = [s["intent_after"] - s["intent_before"] for s in ss
             if s["intent_after"] is not None and s["intent_before"] is not None]
    lengths = sorted((s["ended_at"] - s["started_at"]) / 1000 for s in done if s["ended_at"])
    pr = [json.loads(s["priorities"]) for s in ss if s["priorities"]]
    not_looks = sum(1 for p in pr if not set(p) <= {"Looks", "Price"})
    hot = {s["id"] for s in ss if (s["intent_before"] or 0) >= 4}
    stamped = {r["session_id"] for r in rows(
        "SELECT DISTINCT session_id FROM passport_stamps WHERE stamped_at >= ? AND stamped_at < ?", (a, b))}
    skus = {}
    for e in ev:
        if e["name"] == "match_view":
            hero = (json.loads(e["payload_json"]).get("skus") or [None])[0]
            if hero:
                skus[hero] = skus.get(hero, 0) + 1
    al = rows("SELECT * FROM alerts WHERE created_at >= ? AND created_at < ?", (a, b))
    handled = [x for x in al if x["claimed_at"]]
    resp = [(x["claimed_at"] - x["created_at"]) / 1000 for x in handled]
    red = rows("SELECT * FROM redemptions WHERE redeemed_at >= ? AND redeemed_at < ?", (a, b))
    return {
        "day": day,
        "started": len(ss),
        "completed": len(done),
        "completion_rate": _pct(len(done), len(ss)),
        "median_seconds": lengths[len(lengths) // 2] if lengths else None,
        "fun_up_pct": _pct(sum(1 for f in funs if f > 0), len(funs)),
        "intent_lift": round(sum(lifts) / len(lifts), 2) if lifts else None,
        "comprehension_pct": _pct(sum(1 for s in done if s["sniper_correct"] >= 2), len(done)),
        "not_looks_pct": _pct(not_looks, len(pr)),
        "top_skus": sorted(skus.items(), key=lambda kv: -kv[1])[:5],
        "shelf_taps": count("shelf_tap"),
        "whatsapp_shares": count("whatsapp_tap") + count("parent_card_tap"),
        "share_pct": _pct(len({e["session_id"] for e in ev if e["name"] in ("shelf_tap", "whatsapp_tap",
                                                                             "parent_card_tap")}), len(done)),
        "compare_opens": count("compare_open"),
        "leads": one("SELECT COUNT(*) AS n FROM leads WHERE consent_at >= ? AND consent_at < ?", (a, b))["n"],
        "alerts": len(al),
        "alerts_handled": len(handled),
        "alerts_2min_pct": _pct(sum(1 for r in resp if r <= 120), len(al)),
        "avg_response_s": round(sum(resp) / len(resp)) if resp else None,
        "passport_hot_pct": _pct(len(hot & stamped), len(hot)),
        "redemptions": len(red),
        "sales": sum(1 for r in red if r["sold"]),
        "sold_skus": sorted({r["sku"] for r in red if r["sold"] and r["sku"]}),
    }


def export(kind):
    if kind == "events":
        return rows("SELECT * FROM events ORDER BY ts")
    if kind == "leads":
        return rows("SELECT * FROM leads ORDER BY consent_at")
    if kind == "redemptions":
        return rows("SELECT * FROM redemptions ORDER BY redeemed_at")
    if kind == "sessions":
        return rows("SELECT * FROM sessions ORDER BY started_at")
    raise ValueError(kind)
