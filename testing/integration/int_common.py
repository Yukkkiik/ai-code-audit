import json
import subprocess
from pathlib import Path

from harness import ROOT, req

DATA = ROOT / "evidence" / "data" / "int"


def save(name: str, obj) -> None:
    DATA.mkdir(parents=True, exist_ok=True)
    (DATA / f"{name}.json").write_text(json.dumps(obj, indent=2, ensure_ascii=False, default=str))


def redis(db: int, *args: str) -> str:
    return subprocess.run(["redis-cli", "-n", str(db), *args], capture_output=True, text=True, check=True).stdout.strip()


def llm_call(test: str, n: int, audit: dict, user):
    """Satu panggilan LLM nyata, tanpa ulang otomatis. Bila bukti sudah ada, dilewati agar anggaran tidak terpakai lagi."""
    import time

    import pytest

    out = ROOT / "evidence" / "data" / f"ai-report-real-{n}.json"
    if out.exists():
        pytest.skip(f"{out.name} sudah ada; panggilan LLM nyata tidak diulang")
    t0 = time.time()
    r = req("POST", f"/audits/{audit['id']}/ai-report", user=user, timeout=320)
    dt = round(time.time() - t0, 1)
    out.write_text(json.dumps({"test": test, "audit": audit["id"], "finished_at": audit["finished_at"], "http": r.status_code, "latency_s": dt, "body": r.json()}, indent=2, ensure_ascii=False))
    return r, dt


def pages(path: str, user=None, token=None):
    out, page = [], 1
    while True:
        r = req("GET", f"{path}?per_page=100&page={page}", user=user, token=token)
        assert r.status_code == 200, r.text[:200]
        j = r.json()
        out += j["data"]
        if page >= j["meta"]["last_page"]:
            return out, j["meta"]
        page += 1
