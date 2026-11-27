import json
import shutil
import subprocess

import pytest

from app.content import ROOT, load_json

pytestmark = pytest.mark.skipif(not shutil.which("node"), reason="node not installed")


def run_js(body):
    tuning = json.dumps(load_json("tuning"))
    script = (
        "import * as S from './web/js/scoring.js'; import * as M from './web/js/sim.js'; import { makeRng } from './web/js/seed.js';"
        f"const T = {tuning};"
        "const play = (lap, pick, scenes) => { const a = M.createAct(lap, scenes); const seen = new Map();"
        " while (!a.done) { M.step(a, 50); for (const x of a.tasks) { if (x.state !== 'waiting') continue;"
        "  if (!seen.has(x.uid)) seen.set(x.uid, a.t); if (a.t - seen.get(x.uid) < 700) continue;"
        "  for (const e of pick(a, x)) if (M.accepts(a.laptop, e, x) === 'ok') { M.route(a, x.uid, e); break; } }"
        "  M.drainEvents(a); } return M.summary(a); };"
        "const smart = (a, x) => [...x.best, 'npu', 'gpu', 'cpu', 'cloud'];"
        "const mixed = (a, x) => x.kind === 'ai' ? (a.wifi === 2 ? ['cloud', 'cpu'] : ['cpu', 'gpu']) : [...x.best, 'cpu'];"
        "const cpuOnly = (a, x) => ['cpu', 'gpu', 'cloud'];"
        f"const out = (() => {{ {body} }})(); console.log(JSON.stringify(out));"
    )
    r = subprocess.run(["node", "--input-type=module", "-e", script], cwd=ROOT, capture_output=True, text=True, check=True)
    return json.loads(r.stdout)


def test_ai_pc_beats_typical_for_every_strategy():
    typ = run_js("return [play('typical', smart), play('typical', mixed), play('typical', cpuOnly)];")
    ai = run_js("return play('aipc', smart);")
    assert ai["onTime"] == ai["total"]
    for t in typ:
        assert t["onTime"] < ai["onTime"]
        assert t["battery"] < ai["battery"]


def test_ai_on_processor_overheats_and_drains():
    t = run_js("return play('typical', cpuOnly);")
    assert t["overheats"] >= 1
    assert t["deadAt"] is not None or t["battery"] < 20


def test_new_ai_apps_need_an_ai_engine():
    t = run_js("return play('typical', smart);")
    a = run_js("return play('aipc', smart);")
    assert t["localDone"] == 0 and t["impossible"] >= 3
    assert a["localDone"] == a["localTotal"] == 3 and a["impossible"] == 0


def test_cloud_needs_wifi_and_leaks_private_files():
    r = run_js(
        "const a = M.createAct('typical'); while (!a.tasks.some(x => x.id === 'captions')) M.step(a, 50);"
        " const c = a.tasks.find(x => x.id === 'captions'); M.route(a, c.uid, 'cloud');"
        " for (let i = 0; i < 40; i++) M.step(a, 50);"
        " const b = M.createAct('typical'); while (!b.tasks.some(x => x.id === 'resume')) M.step(b, 50);"
        " const r = b.tasks.find(x => x.id === 'resume'); M.route(b, r.uid, 'cloud');"
        " return { wifi: a.wifi, progress: c.progress, stalls: a.stats.wifiFails, leaks: b.stats.leaks };")
    assert r["wifi"] == 0 and r["progress"] == 0 and r["stalls"] == 1
    assert r["leaks"] == 1


def test_engine_rules():
    r = run_js(
        "const T1 = M.LAPTOPS.typical, T2 = M.LAPTOPS.aipc;"
        " return [M.accepts(T1, 'npu', M.TASKS.blur), M.accepts(T2, 'npu', M.TASKS.blur), M.accepts(T2, 'npu', M.TASKS.render),"
        " M.accepts(T1, 'cloud', M.TASKS.assistant), M.accepts(T1, 'gpu', M.TASKS.frame_boost), M.accepts(T2, 'gpu', M.TASKS.frame_boost)];")
    assert r == ["missing", "ok", "kind", "local", "arc", "ok"]


def test_days_are_identical_for_both_laptops():
    a, b = run_js("return [M.createAct('typical').plan, M.createAct('aipc').plan];")
    assert a == b and len(a) == 23


def test_quick_mode_is_shorter():
    full, quick = run_js("return [M.createAct('aipc').duration, M.createAct('aipc', M.QUICK_SCENES).duration];")
    assert quick < full


def test_powers():
    p = run_js("return S.powers({wifiFails: 0, onTime: 20, leaks: 0, overheats: 0, battery: 70, framesOk: 2, framesTotal: 2,"
               " localDone: 3, localTotal: 3}, 1, T);")
    assert p == {"offline": "on", "private": "on", "cool": "on", "allday": "on", "smooth": "on", "future": "on", "spotter": "missed"}


def test_persona_choice():
    got = run_js("return [S.persona(['Privacy'], T), S.persona(['Gaming', 'Looks'], T), S.persona([], T)];")
    assert got == ["vault_keeper", "frame_warrior", "all_rounder"]


def test_leaderboard_points():
    bonus = load_json("tuning")["sniper"]["bonus_per_correct"]
    assert run_js("return S.leaderboardScore([{points: 2000}, {points: 5000}], 2, T);") == 7000 + 2 * bonus


def test_seeded_rng_identical():
    a, b, c = run_js("const seq = s => { const r = makeRng(s); return Array.from({length: 20}, () => r()); };"
                     " return [seq(42), seq(42), seq(43)];")
    assert a == b and a != c


def test_claim_code_shape():
    codes = run_js("const r = makeRng(7); return Array.from({length: 50}, () => S.claimCode(r));")
    assert all(len(c) == 4 and c.isalnum() and c.isupper() for c in codes)
    assert not any(ch in "".join(codes) for ch in "01IOL")


def test_emi():
    assert run_js("return S.emiPerMonth(92990, 12);") == 7750
