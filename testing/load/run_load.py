"""Menjalankan LOAD-01..05 (profil P3) dan LOAD-07 (P1), lalu menyimpan evidence/load/summary.json."""
import csv
import json
import os
import subprocess
import sys
import threading
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from harness import clear_audit_limits, mysql, now_wib, post_zip, redis_keys, req, wait_final  # noqa: E402

OUT = ROOT / "evidence" / "load"
ENV = {**os.environ, "DB_DATABASE": "audit_app_testing", "REDIS_DB": "5", "REDIS_CACHE_DB": "6"}
SECONDS = int(os.environ.get("LOAD_SECONDS", "120"))


def sh(*args):
    subprocess.run([str(a) for a in args], check=True, env=ENV, stdout=subprocess.DEVNULL)


def queue_len():
    return sum(int(subprocess.run(["redis-cli", "-n", "5", "llen", k], capture_output=True, text=True).stdout or 0)
               for k in redis_keys("*queues:default", 5))


def max_id():
    return int(mysql("select ifnull(max(id),0) from audit_scans"))


def pending(since):
    return int(mysql(f"select count(*) from audit_scans where id>{since} and status not in ('completed','partial','failed')"))


def scans(since):
    rows = [x.split("\t") for x in mysql(
        "select status, timestampdiff(second,queued_at,finished_at), timestampdiff(second,started_at,finished_at) "
        f"from audit_scans where id>{since}").splitlines()]
    done = [r for r in rows if r[1] != "NULL" and r[2] != "NULL"]

    def stat(i):
        v = sorted(int(r[i]) for r in done)
        return {"rata2": round(sum(v) / len(v), 1), "median": v[len(v) // 2], "p95": v[int(.95 * (len(v) - 1))], "maks": v[-1]} if v else None

    by = {}
    for r in rows:
        by[r[0]] = by.get(r[0], 0) + 1
    return {"jumlah": len(rows), "status": by, "antre_sampai_selesai_dtk": stat(1), "pemrosesan_dtk": stat(2)}


def stage(name, mode, users, seed):
    since, samples, stop = max_id(), [], threading.Event()

    def sample():
        t0 = time.time()
        while not stop.is_set():
            samples.append((round(time.time() - t0, 1), queue_len()))
            stop.wait(2)

    th = threading.Thread(target=sample)
    started = now_wib()
    th.start()
    prefix = OUT / name
    with open(f"{prefix}.log", "w") as log:
        subprocess.run([str(ROOT / ".venv/bin/locust"), "-f", str(ROOT / "load/locustfile.py"), "--headless", "--host", "http://127.0.0.1:8000",
                        "-u", str(users), "-r", str(users), "-t", f"{SECONDS}s", "--stop-timeout", "30", "--csv", str(prefix), "--html", f"{prefix}.html",
                        "--only-summary", "--exit-code-on-error", "0"],
                       env={**ENV, "LOAD_MODE": mode, "SEED_AUDIT": seed[0], "SEED_TOKEN": seed[1]}, stdout=log, stderr=subprocess.STDOUT, check=True)
    stop.set()
    th.join()
    left, t0 = queue_len(), time.time()
    while pending(since) and time.time() - t0 < 900:
        time.sleep(2)
    drain = round(time.time() - t0, 1)
    rows = list(csv.DictReader(open(f"{prefix}_stats.csv")))
    fails = list(csv.DictReader(open(f"{prefix}_failures.csv")))
    res = {"nama": name, "mode": mode, "vu": users, "detik": SECONDS, "mulai": started, "stats": rows, "kegagalan": fails,
           "antrean_sampel": samples, "antrean_maks": max((q for _, q in samples), default=0), "antrean_akhir": left,
           "waktu_habiskan_antrean_dtk": drain, "belum_selesai": pending(since), "scan": scans(since)}
    total = rows[-1]
    n, bad = int(total["Request Count"]), int(total["Failure Count"])
    res["fail_pct"] = round(100 * bad / n, 3) if n else 100.0
    print(name, "req", n, "gagal", bad, "p95", total["95%"], "antrean_maks", res["antrean_maks"], "kuras", drain, flush=True)
    return res


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    only = sys.argv[1:]
    stub = subprocess.Popen([str(ROOT / ".venv/bin/python"), str(ROOT / "run/stub_server.py")], stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT)
    result = {"mulai": now_wib(), "tahap": []}
    try:
        sh(ROOT / "run/start.sh", "P3")
        r = post_zip("FX-CLEAN.zip")
        seed = (r.json()["data"]["audit"]["id"], r.json()["data"]["guest_token"])
        wait_final(seed[0], token=seed[1])
        # Baseline kriteria "scan fixture kecil, satu worker, tanpa antrean"
        since = max_id()
        for _ in range(5):
            r = post_zip("FX-CLEAN.zip")
            wait_final(r.json()["data"]["audit"]["id"], token=r.json()["data"]["guest_token"])
        result["baseline_scan_tanpa_antrean"] = scans(since)
        print("baseline", result["baseline_scan_tanpa_antrean"], flush=True)
        for name, mode, users in [("LOAD-01", "read", 5), ("LOAD-02", "read", 10), ("LOAD-03", "read", 25),
                                  ("LOAD-04-5vu", "mix", 5), ("LOAD-04-10vu", "mix", 10), ("LOAD-04-25vu", "mix", 25),
                                  ("LOAD-05-25vu", "read", 25), ("LOAD-05-50vu", "read", 50), ("LOAD-05-75vu", "read", 75)]:
            if only and name not in only:
                continue
            s = stage(name, mode, users, seed)
            result["tahap"].append(s)
            five = sum(int(f["Occurrences"]) for f in s["kegagalan"] if "HTTP 5" in f["Error"])
            if name.startswith("LOAD-05") and 100 * five / max(1, int(s["stats"][-1]["Request Count"])) > 5:
                print("LOAD-05 berhenti: 5xx > 5%", flush=True)
                break
        sh(ROOT / "run/start.sh", "P1")
        result["key_batas_dibersihkan"] = clear_audit_limits()
        if not only or "LOAD-07" in only:
            result["tahap"].append(stage("LOAD-07", "limit", 5, seed))
        result["health_akhir"] = req("GET", "/health").status_code
    finally:
        stub.terminate()
        subprocess.run([str(ROOT / "run/stop.sh")], env=ENV, stdout=subprocess.DEVNULL)
        result["selesai"] = now_wib()
        (OUT / "summary.json").write_text(json.dumps(result, indent=1, ensure_ascii=False))


if __name__ == "__main__":
    main()
