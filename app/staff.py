import csv
import io
import json
import re
import secrets

from fastapi import APIRouter, Depends, Header, HTTPException, Query, Request
from fastapi.responses import PlainTextResponse
from pydantic import BaseModel

from . import content, db

router = APIRouter(prefix="/api/staff")
TOKENS: dict[str, str] = {}
SETTINGS_KEYS = {
    "store_name", "reward_text", "default_language", "default_mode", "emi_months", "emi_note",
    "compare_enabled", "live_proof_enabled", "passport_enabled", "demo_checklist", "staff_score",
    "header_logo", "lead_retention_days", "staff_pin",
}


def require_staff(x_staff_token: str | None = Header(None), token: str | None = Query(None)):
    t = x_staff_token or token
    if t not in TOKENS:
        raise HTTPException(401, "staff login required")
    return TOKENS[t]


class Login(BaseModel):
    pin: str
    staff_id: str | None = None


class Claim(BaseModel):
    staff_id: str | None = None


class Redeem(BaseModel):
    claim_code: str
    sku: str | None = None
    sold: bool
    staff_id: str | None = None


class Stamp(BaseModel):
    session_id: str
    stamp: str
    staff_id: str | None = None


class Certify(BaseModel):
    name: str
    score: int


@router.post("/login")
def login(body: Login):
    if body.pin != str(content.load_config()["staff_pin"]):
        raise HTTPException(403, "wrong PIN")
    token = secrets.token_hex(16)
    TOKENS[token] = body.staff_id or ""
    return {"token": token, "staff_id": body.staff_id}


@router.get("/dashboard")
def dashboard(day: str | None = None, _=Depends(require_staff)):
    return {**db.dashboard(day), "team": db.team()}


@router.get("/live")
def live(_=Depends(require_staff)):
    cat = {s["sku"]: s for s in content.catalog()}
    out = []
    for a in db.open_alerts():
        skus = json.loads(a["sku_list"] or "[]")
        out.append({**a, "laptops": [cat[s] for s in skus if s in cat]})
    return out


@router.post("/alerts/{alert_id}/claim")
def claim(alert_id: int, body: Claim, who=Depends(require_staff)):
    if not db.claim_alert(alert_id, body.staff_id or who or "staff"):
        raise HTTPException(409, "already claimed")
    return {"ok": True}


@router.get("/session/{code}")
def session(code: str, _=Depends(require_staff)):
    s = db.session_by_code(code)
    if not s:
        raise HTTPException(404, "code not found")
    return s


@router.post("/redeem")
def redeem(body: Redeem, who=Depends(require_staff)):
    if not db.session_by_code(body.claim_code):
        raise HTTPException(404, "code not found")
    db.redeem(body.claim_code, body.staff_id or who, body.sku, body.sold)
    return {"ok": True}


@router.post("/stamp")
def stamp(body: Stamp, who=Depends(require_staff)):
    db.stamp(body.session_id, body.stamp, body.staff_id or who)
    return {"ok": True}


@router.get("/catalog")
def get_catalog(_=Depends(require_staff)):
    return content.catalog()


@router.post("/catalog")
async def import_catalog(request: Request, _=Depends(require_staff)):
    text = (await request.body()).decode("utf-8-sig")
    try:
        rows = content.parse_catalog(text)
    except (ValueError, KeyError) as e:
        raise HTTPException(400, f"bad CSV: {e}")
    content.save_catalog(rows)
    return {"ok": True, "count": len(rows)}


@router.get("/catalog.csv", response_class=PlainTextResponse)
def catalog_csv(_=Depends(require_staff)):
    return PlainTextResponse(content.catalog_to_csv(content.catalog()), media_type="text/csv",
                             headers={"Content-Disposition": "attachment; filename=catalog.csv"})


@router.get("/settings")
def get_settings(_=Depends(require_staff)):
    return content.load_config()


@router.post("/settings")
def save_settings(body: dict, _=Depends(require_staff)):
    cfg = content.load_config()
    cfg.update({k: v for k, v in body.items() if k in SETTINGS_KEYS})
    if not re.fullmatch(r"\d{4}", str(cfg["staff_pin"])):
        raise HTTPException(400, "PIN must be 4 digits")
    content.save_config(cfg)
    return cfg


@router.get("/team")
def team(_=Depends(require_staff)):
    return db.team()


@router.post("/certify")
def certify(body: Certify, _=Depends(require_staff)):
    staff_id = re.sub(r"[^a-z0-9]+", "-", body.name.lower()).strip("-") or "staff"
    passed = body.score >= 4
    db.certify(staff_id, body.name.strip(), body.score, passed)
    return {"staff_id": staff_id, "passed": passed}


@router.post("/leaderboard/reset")
def reset_leaderboard(_=Depends(require_staff)):
    db.reset_leaderboard()
    return {"ok": True}


@router.get("/export")
def export(kind: str, _=Depends(require_staff)):
    try:
        data = db.export(kind)
    except ValueError:
        raise HTTPException(400, "kind must be events, leads, redemptions or sessions")
    out = io.StringIO()
    if data:
        w = csv.DictWriter(out, fieldnames=list(data[0].keys()), lineterminator="\n")
        w.writeheader()
        w.writerows(data)
    return PlainTextResponse(out.getvalue(), media_type="text/csv",
                             headers={"Content-Disposition": f"attachment; filename={kind}-{db.today()}.csv"})
