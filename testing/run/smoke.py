"""Smoke test Fase 2: server hidup, 1 request sederhana, worker memproses 1 job, sesi user uji bekerja."""
import json, subprocess, sys, time
from pathlib import Path
import requests

BASE = "http://127.0.0.1:8000/api/v1"
ROOT = Path(__file__).resolve().parents[1]
out = {}

def step(name, ok, detail=""):
    out[name] = {"ok": bool(ok), "detail": detail}
    print(("PASS " if ok else "FAIL ") + name, detail)

r = requests.get(f"{BASE}/health", timeout=10)
step("health 200 dan ok", r.status_code == 200 and r.json()["data"]["status"] == "ok", r.text)

t0 = time.time()
with open(ROOT / "fixtures/zips/FX-CODE.zip", "rb") as f:
    r = requests.post(f"{BASE}/audits", data={"source_type": "zip"}, files={"file": ("FX-CODE.zip", f, "application/zip")}, timeout=30)
step("POST /audits 202", r.status_code == 202, f"{r.status_code} dalam {time.time()-t0:.2f}s")
audit = r.json()["data"]["audit"]; token = r.json()["data"]["guest_token"]
step("status awal queued", audit["status"] == "queued", audit["status"])
h = {"X-Guest-Token": token}
seen = [audit["status"]]
for _ in range(120):
    a = requests.get(f"{BASE}/audits/{audit['id']}", headers=h, timeout=10).json()["data"]
    if a["status"] != seen[-1]: seen.append(a["status"])
    if a["status"] in ("completed", "partial", "failed"): break
    time.sleep(1)
step("worker memproses job sampai final", a["status"] in ("completed", "partial"), " -> ".join(seen) + f" ; sast={a['sast']['status']} sca={a['sca']['status']}")
f = requests.get(f"{BASE}/audits/{audit['id']}/findings", headers=h, timeout=10).json()
step("hasil SAST terbaca", f["meta"]["total"] > 0, f"{f['meta']['total']} temuan, tools={[t['tool']+':'+t['status'] for t in f['meta']['scan']['tools']]}")

s = subprocess.run(["php", str(ROOT / "run/make_session.php"), "smoke@example.test"], capture_output=True, text=True, env=None)
step("make_session.php", s.returncode == 0, s.stderr.strip() or "ok")
if s.returncode == 0:
    ses = json.loads(s.stdout)
    c = requests.get(f"{BASE}/auth/me", cookies={ses["session_cookie_name"]: ses["session_cookie"]}, headers={"Origin": "http://localhost:3000", "Referer": "http://localhost:3000/"}, timeout=10)
    step("sesi user uji -> /auth/me 200", c.status_code == 200 and "google_id" not in c.text, f"{c.status_code} {c.text[:120]}")
json.dump(out, open(ROOT / "evidence/smoke/smoke-result.json", "w"), indent=2, ensure_ascii=False)
sys.exit(0 if all(v["ok"] for v in out.values()) else 1)
