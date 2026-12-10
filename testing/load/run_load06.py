"""LOAD-06: 10 audit dikirim berurutan (tanpa menunggu yang sebelumnya selesai), 1 worker vs 2 worker, profil P3."""
import json
import os
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from harness import FINAL, now_wib, post_zip, req  # noqa: E402

ENV = {**os.environ, "DB_DATABASE": "audit_app_testing", "REDIS_DB": "5", "REDIS_CACHE_DB": "6"}


def batch():
    t0, jobs = time.time(), {}
    for _ in range(10):
        sent = time.time()
        r = post_zip("FX-CLEAN.zip")
        assert r.status_code == 202, r.text[:200]
        d = r.json()["data"]
        jobs[d["audit"]["id"]] = {"token": d["guest_token"], "kirim": sent}
    pending, statuses = dict(jobs), []
    while pending:
        assert time.time() - t0 < 300, "tidak selesai"
        for aid, j in list(pending.items()):
            a = req("GET", f"/audits/{aid}", token=j["token"]).json()["data"]
            if a["status"] in FINAL:
                j["detik"] = time.time() - j["kirim"]
                statuses.append(a["status"])
                del pending[aid]
        time.sleep(0.1)
    v = [j["detik"] for j in jobs.values()]
    return {"rata2_dtk": round(sum(v) / len(v), 2), "maks_dtk": round(max(v), 2), "total_batch_dtk": round(time.time() - t0, 2),
            "completed": statuses.count("completed")}


def main():
    stub = subprocess.Popen([str(ROOT / ".venv/bin/python"), str(ROOT / "run/stub_server.py")], stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT)
    out = {"mulai": now_wib(), "putaran": []}
    second = None
    try:
        subprocess.run([str(ROOT / "run/start.sh"), "P3"], check=True, env=ENV, stdout=subprocess.DEVNULL)
        batch()  # pemanasan, tidak dicatat
        for rnd in range(1, 4):  # berselang-seling agar pengaruh urutan tidak menumpuk pada satu kondisi
            for workers in (1, 2):
                if workers == 2:
                    second = subprocess.Popen([str(ROOT / "run/worker2.sh"), "P3"], env=ENV, stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT)
                    time.sleep(3)
                    assert second.poll() is None, "worker kedua mati"
                r = {"putaran": rnd, "worker": workers, **batch()}
                out["putaran"].append(r)
                print(r, flush=True)
                if second:
                    second.terminate()
                    second.wait(timeout=30)
                    second = None
    finally:
        if second:
            second.kill()
        stub.terminate()
        subprocess.run([str(ROOT / "run/stop.sh")], env=ENV, stdout=subprocess.DEVNULL)
        out["selesai"] = now_wib()
        (ROOT / "evidence/load/load06.json").write_text(json.dumps(out, indent=1))


main()
