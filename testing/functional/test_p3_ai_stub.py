"""Profil P3 (server tiruan LLM :9102 dan OSV :9101; APP_ENV=testing). FR-08/FR-04 jalur gagal, tanpa panggilan LLM nyata."""
import json
import subprocess
import time

import pytest
import requests

from harness import TEST_ENV, User, mysql, req, scan, user_quota
from datetime import datetime
from harness import WIB

STUB = "http://127.0.0.1:9102"


def stub(mode, delay=0):
    requests.post(f"{STUB}/_mode", json={"mode": mode, "delay": delay}, timeout=5)


def calls():
    return requests.get(f"{STUB}/_calls", timeout=5).json()["calls"]


def test_fun_63(note):
    """FUN-63 | Jawaban LLM rusak | P3: stub LLM membalas bukan-JSON | 502 UPSTREAM_ERROR; kuota kembali; boleh coba lagi"""
    u = User("stub63")
    s = scan("FX-CODE", owner=u)
    stub("broken")
    c0, q0 = calls(), user_quota(u)
    r = req("POST", f"/audits/{s.id}/ai-report", user=u, timeout=60)
    q1 = user_quota(u)
    r2 = req("POST", f"/audits/{s.id}/ai-report", user=u, timeout=60)
    q2 = user_quota(u)
    c2 = calls()
    row = mysql(f"select status from audit_ai_reports where audit_scan_id=(select id from audit_scans where public_id='{s.id}')")
    note(f"APP_ENV=testing (CSRF dilewati). POST#1 {r.status_code} {r.json()['error']['code']}; kuota used {q0['used']}->{q1['used']}; baris AI status={row}; POST#2 (percobaan ulang) {r2.status_code}; used={q2['used']}; panggilan ke stub: {c2 - c0}")
    assert r.status_code == 502 and r.json()["error"]["code"] == "UPSTREAM_ERROR"
    assert q1["used"] == q0["used"] == q2["used"] and r2.status_code == 502 and c2 - c0 == 2
    assert row in ("failed", "rejected_validation")


def test_fun_66(note):
    """FUN-66 | Kuota AI habis | P3: kuota hari ini diisi 10/10 lewat DB testing, lalu POST ai-report | 429 AI_QUOTA_EXCEEDED + Retry-After; stub LLM tidak dipanggil"""
    u = User("stub66")
    s = scan("FX-CODE", owner=u)
    today = datetime.now(WIB).date().isoformat()
    mysql(f"insert into ai_usage_logs (user_id, usage_date, request_count, success_count, failed_count, fallback_count, created_at, updated_at) values ({u.id}, '{today}', 10, 10, 0, 0, now(), now())")
    stub("broken")
    c0 = calls()
    r = req("POST", f"/audits/{s.id}/ai-report", user=u, timeout=30)
    c1 = calls()
    q = user_quota(u)
    note(f"HTTP {r.status_code} {r.json()['error']['code']} Retry-After={r.headers.get('Retry-After')}; panggilan stub {c1 - c0}; /auth/me: used={q['used']} remaining={q['remaining']}")
    assert r.status_code == 429 and r.json()["error"]["code"] == "AI_QUOTA_EXCEEDED" and int(r.headers["Retry-After"]) > 0 and c1 == c0


def _ai_row(aid):
    return mysql(f"select status, ifnull(validation_errors,'-') from audit_ai_reports where audit_scan_id=(select id from audit_scans where public_id='{aid}')").split("\t")


def test_fun_64(note):
    """FUN-64 | LLM timeout | P3 AI_TIMEOUT_SECONDS=3, stub LLM menahan 10 dtk | 504 UPSTREAM_TIMEOUT; kuota kembali"""
    u = User("stub64")
    s = scan("FX-CODE", owner=u)
    stub("slow", delay=10)
    c0, q0 = calls(), user_quota(u)
    t0 = time.time()
    r = req("POST", f"/audits/{s.id}/ai-report", user=u, timeout=60)
    dt = time.time() - t0
    q1, row, c1 = user_quota(u), _ai_row(s.id), calls()
    note(f"HTTP {r.status_code} {r.json()['error']['code']} dalam {dt:.1f} dtk; kuota used {q0['used']}->{q1['used']}; baris AI status={row[0]}; panggilan stub {c1 - c0}")
    assert r.status_code == 504 and r.json()["error"]["code"] == "UPSTREAM_TIMEOUT"
    assert q0["used"] == q1["used"] and row[0] == "failed" and c1 - c0 == 1


def test_fun_65(note):
    """FUN-65 | Referensi palsu | P3: stub mengembalikan refs 999999999 yang tidak ada di prompt | 502 ditolak validator; status rejected_validation; kuota kembali"""
    u = User("stub65")
    s = scan("FX-CODE", owner=u)
    stub("badrefs")
    q0 = user_quota(u)
    r = req("POST", f"/audits/{s.id}/ai-report", user=u, timeout=60)
    q1, row = user_quota(u), _ai_row(s.id)
    note(f"HTTP {r.status_code} {r.json()['error']['code']}; kuota used {q0['used']}->{q1['used']}; baris AI status={row[0]} validation_errors={row[1]}")
    assert r.status_code == 502 and r.json()["error"]["code"] == "UPSTREAM_ERROR"
    assert q0["used"] == q1["used"] and row[0] == "rejected_validation" and json.loads(row[1]) == ["unknown_ref:sast"]
