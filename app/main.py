import io
import re
from contextlib import asynccontextmanager

import segno
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from . import content, db, staff
from .recommend import BANDS
from .recommend import recommend as run_recommend


@asynccontextmanager
async def lifespan(_app):
    cfg = content.load_config()
    db.init(lead_days=int(cfg.get("lead_retention_days", 90)))
    yield


app = FastAPI(title="Looks vs Legs", lifespan=lifespan)
app.include_router(staff.router)


class Event(BaseModel):
    session_id: str
    ts: int
    name: str
    payload: dict = {}


class RecommendIn(BaseModel):
    budget_band: str
    priorities: list[str] = []
    performance: dict = {}


class ScoreIn(BaseModel):
    initials: str
    ai_points: int


class LeadIn(BaseModel):
    session_id: str
    name: str
    phone: str
    age_ok: bool = False
    consent: bool = False
    consent_text_version: str = "v1"


@app.get("/api/config")
def config():
    return content.public_config()


@app.get("/api/bundle")
def bundle():
    return content.bundle()


@app.post("/api/events")
def events(items: list[Event]):
    return {"stored": db.add_events([e.model_dump() for e in items])}


@app.post("/api/recommend")
def recommend(body: RecommendIn):
    if body.budget_band not in BANDS:
        raise HTTPException(400, "unknown budget band")
    return run_recommend(content.catalog(), body.budget_band, body.priorities, body.performance)


@app.get("/api/leaderboard")
def get_leaderboard():
    return db.leaderboard()


@app.post("/api/leaderboard")
def post_leaderboard(body: ScoreIn):
    initials = body.initials.strip().upper()
    if not re.fullmatch(r"[A-Z]{1,3}", initials) or not 0 <= body.ai_points <= 100_000:
        raise HTTPException(400, "initials must be 1 to 3 letters")
    db.add_score(initials, body.ai_points)
    return db.leaderboard()


@app.post("/api/leads")
def leads(body: LeadIn):
    if not (body.age_ok and body.consent):
        raise HTTPException(400, "age confirmation and consent are required")
    phone = re.sub(r"\D", "", body.phone)
    if not 10 <= len(phone) <= 12:
        raise HTTPException(400, "invalid phone")
    db.add_lead(body.session_id, body.name.strip()[:60], phone, body.consent_text_version)
    return {"ok": True}


@app.get("/api/qr")
def qr(text: str):
    buf = io.BytesIO()
    segno.make(text, error="m").save(buf, kind="svg", scale=6, border=2, dark="#000", light="#fff", xmldecl=False)
    return Response(buf.getvalue(), media_type="image/svg+xml", headers={"Cache-Control": "no-store"})


@app.get("/staff/live")
@app.get("/staff/quickstart")
def staff_pages():
    return FileResponse(content.WEB / "staff.html")


@app.get("/sw.js")
def service_worker():
    return FileResponse(content.WEB / "sw.js", media_type="text/javascript",
                        headers={"Cache-Control": "no-cache", "Service-Worker-Allowed": "/"})


app.mount("/", StaticFiles(directory=content.WEB, html=True), name="web")
