"""Alat bantu bersama untuk tes Fase 3+: HTTP ke server uji, sesi user uji, database/Redis TESTING saja."""
import json
import os
import re
import subprocess
import time
import uuid
from urllib.parse import quote
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

import requests

ROOT = Path(__file__).resolve().parent
REPO = ROOT.parent
BACKEND = REPO / "backend"
BASE = os.environ.get("TEST_BASE", "http://127.0.0.1:8000") + "/api/v1"
ORIGIN = "http://localhost:3000"  # origin frontend (SANCTUM_STATEFUL_DOMAINS)
TEST_ENV = {"DB_DATABASE": "audit_app_testing", "REDIS_DB": "5", "REDIS_CACHE_DB": "6"}
WIB = ZoneInfo("Asia/Jakarta")
ULID = re.compile(r"^[0-9a-hjkmnp-tv-z]{26}$")
FINAL = ("completed", "partial", "failed")
# Repo publik pihak lain, baca-saja (FUN-11, INT-13; disetujui pengguna 2026-12-10).
PUBLIC_REPO = "https://github.com/gothinkster/node-express-realworld-example-app"


def zpath(name: str) -> Path:
    p = ROOT / "fixtures" / "zips" / name
    assert p.exists(), f"fixture hilang: {p}; jalankan fixtures/generate.py"
    return p


def wib(ts: str | None) -> str:
    """ISO UTC (`...Z`) -> 'YYYY-MM-DD HH:MM:SS WIB'."""
    if not ts:
        return "-"
    return datetime.fromisoformat(ts.replace("Z", "+00:00")).astimezone(WIB).strftime("%Y-%m-%d %H:%M:%S WIB")


def now_wib() -> str:
    return datetime.now(WIB).strftime("%Y-%m-%d %H:%M:%S WIB")


def sca_stamp(audit: dict) -> str:
    """Penanda waktu kueri OSV.dev untuk setiap angka SCA (permintaan pengguna)."""
    return f"[audit beserta kueri OSV.dev selesai {wib(audit.get('finished_at'))}]"


# ------------------------------------------------------------------ database / redis (TESTING saja)
def mysql(sql: str) -> str:
    r = subprocess.run(["mysql", "-u", "root", "-h", "127.0.0.1", "-N", "-B", "audit_app_testing", "-e", sql], capture_output=True, text=True)
    assert r.returncode == 0, r.stderr
    return r.stdout.strip()


def redis_keys(pattern: str, db: int) -> list[str]:
    r = subprocess.run(["redis-cli", "-n", str(db), "--scan", "--pattern", pattern], capture_output=True, text=True)
    return [k for k in r.stdout.split("\n") if k]


def redis_del(keys: list[str], db: int) -> None:
    for k in keys:
        subprocess.run(["redis-cli", "-n", str(db), "DEL", k], capture_output=True, text=True)


def clear_audit_limits() -> int:
    """Hapus HANYA key batas audit harian di Redis cache testing (tanpa FLUSH)."""
    keys = redis_keys("*audit-submit*", 6)
    redis_del(keys, 6)
    return len(keys)


def audit_count() -> int:
    return int(mysql("select count(*) from audit_scans"))


def config_value(key: str) -> str:
    r = subprocess.run(["php", "artisan", "config:show", key.rsplit(".", 1)[0]], cwd=BACKEND, capture_output=True, text=True, env={**os.environ, **TEST_ENV})
    name = key.rsplit(".", 1)[1]
    for line in r.stdout.splitlines():
        m = re.match(rf"\s*{name}\s+\.*\s*(.*)$", line)
        if m:
            return m.group(1).strip()
    raise AssertionError(f"config {key} tidak ditemukan")


def workspaces_path() -> Path:
    return Path(config_value("audit.storage.workspaces_path"))


def uploads_path() -> Path:
    v = config_value("audit.storage.uploads_path")
    return Path(v) if v.startswith("/") else BACKEND / v


# ------------------------------------------------------------------ aktor
class User:
    """User uji dengan sesi nyata di Redis testing (dibuat make_session.php, tanpa Google)."""

    def __init__(self, label: str = "u"):
        self.email = f"{label}-{uuid.uuid4().hex[:10]}@example.test"
        r = subprocess.run(["php", str(ROOT / "run/make_session.php"), self.email], capture_output=True, text=True, env={**os.environ, **TEST_ENV})
        assert r.returncode == 0, r.stderr
        d = json.loads(r.stdout)
        self.id, self.session_id = d["user_id"], d["session_id"]
        self.cookie_name, self.cookie = d["session_cookie_name"], d["session_cookie"]
        self.xsrf = d["xsrf_cookie"]  # nilai header X-XSRF-TOKEN: Laravel men-decrypt header apa adanya

    def headers(self, mutate: bool, csrf: bool = True) -> dict:
        h = {"Origin": ORIGIN, "Referer": ORIGIN + "/", "Accept": "application/json"}
        if mutate and csrf:
            h["X-XSRF-TOKEN"] = self.xsrf
        return h

    def cookies(self) -> dict:
        return {self.cookie_name: quote(self.cookie, safe='')}  # PHP men-decode nilai cookie (+ -> spasi), jadi harus di-encode


def req(method: str, path: str, user: User | None = None, token: str | None = None, csrf: bool = True, headers: dict | None = None, timeout: int = 60, **kw):
    h = dict(headers or {})
    cookies = None
    if user is not None:
        h = {**user.headers(method.upper() not in ("GET", "HEAD"), csrf), **h}
        cookies = user.cookies()
    if token:
        h["X-Guest-Token"] = token
    url = path if path.startswith("http") else BASE + path
    return requests.request(method, url, headers=h, cookies=cookies, timeout=timeout, allow_redirects=False, **kw)


def post_zip(name: str, user: User | None = None, filename: str | None = None, **kw):
    p = zpath(name)
    with open(p, "rb") as f:
        return req("POST", "/audits", user=user, data={"source_type": "zip"}, files={"file": (filename or name, f, "application/zip")}, timeout=300, **kw)


def wait_final(aid: str, user: User | None = None, token: str | None = None, timeout: int = 240) -> dict:
    end = time.time() + timeout
    while time.time() < end:
        r = req("GET", f"/audits/{aid}", user=user, token=token)
        assert r.status_code == 200, f"{r.status_code} {r.text[:200]}"
        a = r.json()["data"]
        if a["status"] in FINAL:
            return a
        time.sleep(0.5)
    raise AssertionError(f"audit {aid} tidak selesai dalam {timeout} dtk")


_cache: dict = {}


class Scan:
    def __init__(self, name, owner, post, final, t_post):
        self.name, self.owner, self.post, self.final, self.t_post = name, owner, post, final, t_post
        d = post.json()["data"]
        self.id = d["audit"]["id"]
        self.token = d.get("guest_token")

    def get(self, path, **kw):
        return req("GET", f"/audits/{self.id}{path}", user=self.owner, token=self.token, **kw)

    def pages(self, path, per_page=100):
        out, page = [], 1
        while True:
            r = self.get(f"{path}{'&' if '?' in path else '?'}per_page={per_page}&page={page}")
            assert r.status_code == 200, r.text[:200]
            j = r.json()
            out += j["data"]
            if page >= j["meta"]["last_page"]:
                return out, j["meta"]
            page += 1


def scan(name: str, owner: User | None = None, fresh: bool = False) -> Scan:
    """Unggah ZIP fixture, tunggu selesai. Hasil di-cache per (fixture, pemilik)."""
    key = (name, owner.id if owner else None)
    if not fresh and key in _cache:
        return _cache[key]
    t0 = time.time()
    r = post_zip(f"{name}.zip", user=owner)
    assert r.status_code == 202, f"{r.status_code} {r.text[:300]}"
    dt = time.time() - t0
    aid = r.json()["data"]["audit"]["id"]
    token = r.json()["data"].get("guest_token")
    final = wait_final(aid, owner, token)
    s = Scan(name, owner, r, final, dt)
    _cache[key] = s
    return s


def user_quota(user: User) -> dict:
    r = req("GET", "/auth/me", user=user)
    assert r.status_code == 200, r.text[:200]
    return r.json()["data"]["ai_quota"]
