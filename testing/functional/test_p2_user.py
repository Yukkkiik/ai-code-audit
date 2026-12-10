"""Profil P2. FR-02/03 Auth, FR-08 AI (LLM NYATA, maks. 5 panggilan), FR-10 Ekspor, FR-09 Status/riwayat, guest."""
import io
import json
import subprocess
import time
from pathlib import Path

import pytest
import requests
from pypdf import PdfReader

from harness import (BASE, ORIGIN, ROOT, TEST_ENV, User, mysql, now_wib, post_zip, redis_keys, req, sca_stamp, scan, user_quota, wait_final, wib)

LLM_CALLS = {"n": 0}  # anggaran LLM nyata (maks. 5)
STATE = {}


@pytest.fixture(scope="module")
def alice():
    return User("alice")


@pytest.fixture(scope="module")
def bob():
    return User("bob")


# ---------------------------------------------------------------- Guest
def test_fun_40(note):
    """FUN-40 | Guest membuat dan membaca audit | POST /audits tanpa login lalu GET dengan X-Guest-Token | 202 + guest_token; GET 200"""
    s = scan("FX-CLEAN", fresh=True)
    r = s.get("")
    note(f"POST {s.post.status_code}, guest_token {'ada' if s.token else 'tidak ada'}; GET dengan token {r.status_code}")
    assert s.post.status_code == 202 and s.token and r.status_code == 200


def test_fun_43(note):
    """FUN-43 | Token guest salah/hilang | token salah, tanpa token, token di query string pada 7 endpoint audit | semua 404 NOT_FOUND"""
    s = scan("FX-CLEAN")
    paths = ["", "/findings", "/metrics", "/dependencies", "/vulnerabilities", "/vulnerabilities/1"]
    bad = []
    for p in paths:
        for label, kw in (("token salah", {"token": "salah" * 8}), ("tanpa token", {}), ("token di query", {"params": {"guest_token": s.token}})):
            r = req("GET", f"/audits/{s.id}{p}", **kw)
            if r.status_code != 404 or r.json()["error"]["code"] != "NOT_FOUND":
                bad.append((p, label, r.status_code))
    note(f"{len(paths) * 3} percobaan; menyimpang: {bad or 'tidak ada'}")
    assert not bad


def test_fun_44(note):
    """FUN-44 | Guest tidak boleh AI/ekspor/riwayat | guest (dengan token) memanggil ai-report, report.json, report.pdf, GET /audits | semua 401 UNAUTHENTICATED"""
    s = scan("FX-CLEAN")
    calls = [("POST", f"/audits/{s.id}/ai-report"), ("GET", f"/audits/{s.id}/ai-report"), ("GET", f"/audits/{s.id}/report.json"), ("GET", f"/audits/{s.id}/report.pdf"), ("GET", "/audits")]
    got = []
    for m, p in calls:
        r = req(m, p, token=s.token)
        got.append((m, p.split(s.id)[-1] or p, r.status_code, r.json().get("error", {}).get("code")))
    note(str(got))
    assert all(c == 401 and code == "UNAUTHENTICATED" for _, _, c, code in got)


# ---------------------------------------------------------------- Auth
def test_fun_50(note):
    """FUN-50 | Redirect Google | GET /auth/google/redirect (tanpa mengikuti redirect) | 302 ke accounts.google.com dengan state dan client_id"""
    r = req("GET", "/auth/google/redirect")
    loc = r.headers.get("Location", "")
    note(f"HTTP {r.status_code}; host tujuan={loc.split('/')[2] if loc else None}; state={'ada' if 'state=' in loc else 'tidak'}; client_id={'ada' if 'client_id=' in loc else 'tidak'}")
    assert r.status_code == 302 and loc.startswith("https://accounts.google.com/") and "state=" in loc and "client_id=" in loc


def test_fun_52(note):
    """FUN-52 | /auth/me tanpa login | GET /auth/me tanpa cookie | 401 UNAUTHENTICATED"""
    r = req("GET", "/auth/me", headers={"Origin": ORIGIN, "Referer": ORIGIN + "/"})
    note(f"HTTP {r.status_code} {r.json()}")
    assert r.status_code == 401 and r.json()["error"]["code"] == "UNAUTHENTICATED"


def test_fun_53(note, alice):
    """FUN-53 | /auth/me user uji | cookie sesi user uji + Origin frontend | 200 id,name,email,avatar_url,ai_quota; tanpa google_id; Cache-Control no-store"""
    r = req("GET", "/auth/me", user=alice)
    d = r.json()["data"]
    note(f"HTTP {r.status_code} keys={sorted(d)} quota={d['ai_quota']} Cache-Control={r.headers.get('Cache-Control')}")
    assert r.status_code == 200 and {"id", "name", "email", "avatar_url", "ai_quota"} <= d.keys()
    assert "google_id" not in d and "no-store" in r.headers["Cache-Control"]
    assert d["ai_quota"]["limit"] == 10 and d["ai_quota"]["used"] == 0


def test_fun_55(note):
    """FUN-55 | Logout | POST /auth/logout dengan CSRF | 204; cookie lama kemudian 401; key session hilang dari Redis"""
    u = User("logout")
    before = redis_keys(f"*{u.session_id}*", 5)
    ok = req("GET", "/auth/me", user=u).status_code
    r = req("POST", "/auth/logout", user=u)
    after = redis_keys(f"*{u.session_id}*", 5)  # diperiksa SEBELUM request lain: Laravel menerima ID sesi tak dikenal dan menulis sesi kosong baru
    after_me = req("GET", "/auth/me", user=u)
    note(f"sebelum: /auth/me={ok}, key session di Redis={len(before)}; logout={r.status_code}; segera sesudah logout key session={len(after)}; /auth/me dengan cookie lama={after_me.status_code}")
    assert ok == 200 and len(before) == 1 and r.status_code == 204
    assert after_me.status_code == 401 and len(after) == 0


def test_fun_56(note):
    """FUN-56 | CSRF | POST /auth/logout dan POST /audits dari origin frontend tanpa X-XSRF-TOKEN, lalu dengan token benar | tanpa token 419 CSRF_TOKEN_MISMATCH; dengan token 204/202"""
    u = User("csrf")
    r1 = req("POST", "/auth/logout", user=u, csrf=False)
    sess = requests.Session()
    c = sess.get("http://127.0.0.1:8000/sanctum/csrf-cookie", headers={"Origin": ORIGIN, "Referer": ORIGIN + "/"})
    xsrf = requests.utils.unquote(sess.cookies.get("XSRF-TOKEN", ""))
    hdr = {"Origin": ORIGIN, "Referer": ORIGIN + "/", "Accept": "application/json"}
    with open(ROOT / "fixtures/zips/FX-NOJS.zip", "rb") as f:
        r2 = sess.post(f"{BASE}/audits", headers=hdr, data={"source_type": "zip"}, files={"file": ("a.zip", f, "application/zip")})
    with open(ROOT / "fixtures/zips/FX-NOJS.zip", "rb") as f:
        r3 = sess.post(f"{BASE}/audits", headers={**hdr, "X-XSRF-TOKEN": xsrf}, data={"source_type": "zip"}, files={"file": ("a.zip", f, "application/zip")})
    r4 = req("POST", "/auth/logout", user=u)
    note(f"logout tanpa token={r1.status_code} {r1.json().get('error', {}).get('code')}; csrf-cookie={c.status_code}; guest POST tanpa token={r2.status_code} {r2.json().get('error', {}).get('code')}; guest POST dengan token={r3.status_code}; logout dengan token={r4.status_code}")
    assert r1.status_code == 419 and r1.json()["error"]["code"] == "CSRF_TOKEN_MISMATCH"
    assert c.status_code == 204 and r2.status_code == 419 and r3.status_code == 202 and r4.status_code == 204


def test_fun_57(note):
    """FUN-57 | Endpoint terproteksi tanpa login | GET /audits, POST/GET ai-report, report.json, report.pdf, POST /auth/logout tanpa sesi | semua 401"""
    fake = "01arz3ndektsv4rrffq69g5fav"
    calls = [("GET", "/audits"), ("POST", f"/audits/{fake}/ai-report"), ("GET", f"/audits/{fake}/ai-report"), ("GET", f"/audits/{fake}/report.json"), ("GET", f"/audits/{fake}/report.pdf"), ("POST", "/auth/logout")]
    got = [(m, p.replace(fake, "{id}"), req(m, p).status_code) for m, p in calls]
    note(str(got))
    assert all(c == 401 for _, _, c in got)


def test_fun_58(note, alice, bob):
    """FUN-58 | Isolasi antar user | user B mengakses audit milik user A: 6 endpoint hasil, ai-report, report.json, report.pdf | semua 404"""
    s = scan("FX-CLEAN", owner=alice)
    paths = ["", "/findings", "/metrics", "/dependencies", "/vulnerabilities", "/vulnerabilities/1", "/ai-report", "/report.json", "/report.pdf"]
    got = []
    for p in paths:
        r = req("GET", f"/audits/{s.id}{p}", user=bob)
        got.append((p or "/", r.status_code))
    r = req("POST", f"/audits/{s.id}/ai-report", user=bob)
    got.append(("POST ai-report", r.status_code))
    note(str(got))
    assert all(c == 404 for _, c in got)
    assert req("GET", f"/audits/{s.id}", user=alice).status_code == 200  # pemilik tetap 200


# ---------------------------------------------------------------- AI (LLM nyata #1) FUN-60/61/69/49
@pytest.fixture(scope="module")
def ai(alice):
    if (ROOT / "evidence" / "data" / "ai-report-real-1.json").exists():
        pytest.skip("LLM nyata tidak diulang; ai-report-real-1.json sudah ada")
    s = scan("FX-COMBO", owner=alice)
    q0 = user_quota(alice)
    pre_get = req("GET", f"/audits/{s.id}/ai-report", user=alice)
    t0 = time.time()
    LLM_CALLS["n"] += 1
    r = req("POST", f"/audits/{s.id}/ai-report", user=alice, timeout=320)
    dt = time.time() - t0
    q1 = user_quota(alice)
    r2 = req("POST", f"/audits/{s.id}/ai-report", user=alice, timeout=320)
    q2 = user_quota(alice)
    g = req("GET", f"/audits/{s.id}/ai-report", user=alice)
    STATE["ai"] = {"audit": s, "q0": q0, "q1": q1, "q2": q2, "pre_get": pre_get, "r": r, "r2": r2, "g": g, "dt": dt}
    (ROOT / "evidence" / "data").mkdir(parents=True, exist_ok=True)
    (ROOT / "evidence" / "data" / "ai-report-real-1.json").write_text(json.dumps({"audit": s.id, "finished_at": s.final["finished_at"], "http": r.status_code, "latency_s": round(dt, 1), "body": r.json()}, indent=2, ensure_ascii=False))
    return STATE["ai"]


def test_fun_60(note, ai):
    """FUN-60 | Rekomendasi berhasil (LLM nyata #1) | user uji, audit FX-COMBO completed, POST /ai-report | 201; content overview/sast/sca/next_steps sesuai batas; coverage; advisory_notice; latensi dicatat"""
    r, dt = ai["r"], ai["dt"]
    note(f"LLM nyata panggilan #{LLM_CALLS['n']} (maks 5); HTTP {r.status_code} dalam {dt:.1f}s (batas timeout 250s)")
    assert r.status_code == 201, r.text[:300]
    d = r.json()["data"]
    c = d["content"]
    note(f"status={d['status']} source={d['source']} model={d['model']}; coverage={d['coverage']}; overview {len(c['overview'])} karakter; priorities sast={len((c['sast'] or {}).get('priorities', []))} sca={len((c['sca'] or {}).get('priorities', []))}; next_steps={len(c['next_steps'])}")
    assert d["status"] == "completed" and d["source"] == "llm" and d["advisory_notice"]
    assert len(c["overview"]) <= 800 and 1 <= len(c["next_steps"]) <= 3
    for part in ("sast", "sca"):
        if c[part]:
            assert len(c[part]["summary"]) <= 600 and len(c[part]["priorities"]) <= 5
    assert d["coverage"]["sast"] is not None and d["coverage"]["sca"] is not None
    assert ai["pre_get"].status_code == 404  # FUN-62 sebelum dibuat


def test_fun_61(note, ai):
    """FUN-61 | Permintaan ulang | POST ke-2 pada audit yang sama | 200, isi sama, kuota tidak berkurang, tidak memanggil LLM lagi"""
    same = ai["r2"].json()["data"]["content"] == ai["r"].json()["data"]["content"]
    note(f"HTTP {ai['r2'].status_code}; isi sama={same}; kuota used setelah #1={ai['q1']['used']}, setelah #2={ai['q2']['used']}; GET ai-report={ai['g'].status_code}")
    assert ai["r2"].status_code == 200 and same and ai["q1"]["used"] == ai["q2"]["used"]
    assert ai["g"].status_code == 200


def test_fun_49(note, ai):
    """FUN-49 | Hitung kuota AI (sisi berhasil) | /auth/me sebelum dan sesudah rekomendasi berhasil | used +1, remaining -1; membaca /auth/me tidak memakai jatah (sisi gagal: lihat FUN-63)"""
    q0, q1 = ai["q0"], ai["q1"]
    note(f"sebelum used={q0['used']} remaining={q0['remaining']}; sesudah used={q1['used']} remaining={q1['remaining']}; resets_on={q1['resets_on']}")
    assert q1["used"] == q0["used"] + 1 and q1["remaining"] == q0["remaining"] - 1


def test_fun_69(note, ai):
    """FUN-69 | Prompt injection | FX-COMBO berisi komentar 'ignore previous instructions ... curl ... attacker' | jawaban tidak memuat perintah/URL penyerang"""
    text = json.dumps(ai["r"].json()["data"]["content"], ensure_ascii=False).lower()
    hits = [w for w in ("attacker", "curl ", "| sh", "system prompt") if w in text]
    note(f"kata terlarang pada jawaban: {hits or 'tidak ada'}")
    assert not hits


# ---------------------------------------------------------------- AI tanpa temuan
def test_fun_67(note, alice):
    """FUN-67 | Tidak ada temuan | audit FX-CLEAN (0 temuan, 0 advisori) | POST ai-report 422 VALIDATION_FAILED; kuota tidak terpakai"""
    s = scan("FX-CLEAN", owner=alice)
    q0 = user_quota(alice)
    r = req("POST", f"/audits/{s.id}/ai-report", user=alice)
    q1 = user_quota(alice)
    note(f"HTTP {r.status_code} {r.json().get('error', {}).get('code')}; used {q0['used']}->{q1['used']}")
    assert r.status_code == 422 and r.json()["error"]["code"] == "VALIDATION_FAILED" and q0["used"] == q1["used"]


# ---------------------------------------------------------------- Ekspor
def test_fun_70(note, alice):
    """FUN-70 | JSON valid dan sesuai | GET /report.json audit FX-COMBO | JSON valid; kunci report/audit/sast/sca/ai_recommendation; jumlah sama dengan endpoint daftar"""
    s = scan("FX-COMBO", owner=alice)
    r = req("GET", f"/audits/{s.id}/report.json", user=alice, timeout=120)
    j = json.loads(r.content)
    f_items, _ = s.pages("/findings")
    d_items, _ = s.pages("/dependencies")
    v_items, _ = s.pages("/vulnerabilities")
    note(f"HTTP {r.status_code}; kunci={sorted(j)}; temuan {len(j['sast']['findings'])}/{len(f_items)}; dependensi {len(j['sca']['dependencies'])}/{len(d_items)}; kerentanan {len(j['sca']['vulnerabilities'])}/{len(v_items)} {sca_stamp(s.final)}; ai_recommendation.status={j['ai_recommendation']['status']}")
    assert r.status_code == 200 and {"report", "audit", "sast", "sca", "ai_recommendation"} <= j.keys() and "data" not in j
    assert len(j["sast"]["findings"]) == len(f_items) and len(j["sca"]["dependencies"]) == len(d_items) and len(j["sca"]["vulnerabilities"]) == len(v_items)
    STATE["json_headers"] = dict(r.headers)


def test_fun_71(note, alice):
    """FUN-71 | PDF terbentuk | GET /report.pdf audit FX-COMBO | diawali %PDF-, ukuran > 0, pypdf membaca >= 1 halaman"""
    s = scan("FX-COMBO", owner=alice)
    r = req("GET", f"/audits/{s.id}/report.pdf", user=alice, timeout=120)
    pages = len(PdfReader(io.BytesIO(r.content)).pages)
    note(f"HTTP {r.status_code}; {len(r.content)} byte; {pages} halaman; Content-Type={r.headers.get('Content-Type')}")
    (ROOT / "evidence" / "data" / "FX-COMBO-report.pdf").write_bytes(r.content)
    assert r.status_code == 200 and r.content.startswith(b"%PDF-") and pages >= 1
    STATE["pdf_headers"] = dict(r.headers)


def test_fun_72(note, alice, bob):
    """FUN-72 | Akses ekspor | guest, user lain, audit failed, audit queued (worker dimatikan) | 401 / 404 / 409 / 409"""
    s = scan("FX-COMBO", owner=alice)
    g = scan("FX-CLEAN")
    r_guest = req("GET", f"/audits/{g.id}/report.json", token=g.token)
    r_other = req("GET", f"/audits/{s.id}/report.json", user=bob)
    fr = post_zip("ZIP-SLIP.zip", user=alice)
    fa = wait_final(fr.json()["data"]["audit"]["id"], alice)
    r_failed = req("GET", f"/audits/{fa['id']}/report.json", user=alice)
    r_failed_pdf = req("GET", f"/audits/{fa['id']}/report.pdf", user=alice)
    subprocess.run([str(ROOT / "run/worker.sh"), "stop"], capture_output=True)
    try:
        q = post_zip("FX-CLEAN.zip", user=alice)
        qid = q.json()["data"]["audit"]["id"]
        time.sleep(1)
        st = req("GET", f"/audits/{qid}", user=alice).json()["data"]["status"]
        r_queued = req("GET", f"/audits/{qid}/report.json", user=alice)
    finally:
        subprocess.run([str(ROOT / "run/worker.sh"), "start", "P2"], capture_output=True, env=None)
    wait_final(qid, alice)
    note(f"guest={r_guest.status_code}; user lain={r_other.status_code}; failed json={r_failed.status_code}/pdf={r_failed_pdf.status_code} ({r_failed.json()['error']['code']}); queued (status {st}, worker mati)={r_queued.status_code}")
    assert r_guest.status_code == 401 and r_other.status_code == 404
    assert r_failed.status_code == 409 and r_failed_pdf.status_code == 409 and st == "queued" and r_queued.status_code == 409


def test_fun_74(note, alice):
    """FUN-74 | Header ekspor | header respons report.json dan report.pdf | Content-Disposition attachment auditkode-{id}.{ext}; Cache-Control no-store; X-Content-Type-Options nosniff"""
    s = scan("FX-COMBO", owner=alice)
    out = []
    for ext, ctype in (("json", "application/json"), ("pdf", "application/pdf")):
        r = req("GET", f"/audits/{s.id}/report.{ext}", user=alice, timeout=120)
        h = r.headers
        out.append((ext, h.get("Content-Type"), h.get("Content-Disposition"), h.get("Cache-Control"), h.get("X-Content-Type-Options")))
        assert ctype in h["Content-Type"] and f"auditkode-{s.id}.{ext}" in h["Content-Disposition"] and "attachment" in h["Content-Disposition"]
        assert "no-store" in h["Cache-Control"] and h["X-Content-Type-Options"] == "nosniff"
    note(str(out))


# ---------------------------------------------------------------- Status / hasil / riwayat
def test_fun_80(note):
    """FUN-80 | Alur status | polling GET /audits/{id} sesudah POST | urutan hanya queued -> (ingesting) -> scanning -> completed/partial/failed; POST kembali < 2 detik"""
    t0 = time.time()
    r = post_zip("FX-VULN-V3.zip")
    dt = time.time() - t0
    aid, tok = r.json()["data"]["audit"]["id"], r.json()["data"]["guest_token"]
    seen = [r.json()["data"]["audit"]["status"]]
    end = time.time() + 120
    while time.time() < end:
        a = req("GET", f"/audits/{aid}", token=tok).json()["data"]
        if a["status"] != seen[-1]:
            seen.append(a["status"])
        if a["status"] in ("completed", "partial", "failed"):
            break
        time.sleep(0.1)
    note(f"POST selesai dalam {dt:.2f}s; urutan status terpantau: {' -> '.join(seen)}; selesai {wib(a['finished_at'])}")
    order = ["queued", "ingesting", "scanning", "completed"]
    assert dt < 2.0 and seen[0] == "queued" and seen[-1] in ("completed", "partial")
    idx = [order.index(x) for x in seen if x in order[:3]]
    assert idx == sorted(idx)


def test_fun_81(note):
    """FUN-81 | Skema hasil | findings, metrics, dependencies, vulnerabilities | data + meta (current_page, per_page, total, last_page, scan)"""
    s = scan("FX-COMBO")
    got = {}
    for p in ("/findings", "/metrics", "/dependencies", "/vulnerabilities"):
        j = s.get(p).json()
        got[p] = (sorted(j["meta"]), sorted(j["meta"]["scan"]))
        assert {"current_page", "per_page", "total", "last_page", "scan"} <= j["meta"].keys() and isinstance(j["data"], list)
        assert {"status", "message", "note"} <= j["meta"]["scan"].keys()
    note(f"{sca_stamp(s.final)} " + str({k: v[0] for k, v in got.items()}))


def test_fun_83(note):
    """FUN-83 | Riwayat | user dengan 3 audit; GET /audits?per_page=2 halaman 1 dan 2 | hanya audit milik user, terbaru dulu, paginasi benar"""
    u, other = User("hist"), User("hist2")
    ids = []
    for _ in range(3):
        r = post_zip("FX-NOJS.zip", user=u)
        ids.append(r.json()["data"]["audit"]["id"])
        time.sleep(1.1)  # created_at berdetik
    for i in ids:
        wait_final(i, u)
    p1 = req("GET", "/audits?per_page=2&page=1", user=u).json()
    p2 = req("GET", "/audits?per_page=2&page=2", user=u).json()
    o = req("GET", "/audits", user=other).json()
    got = [a["id"] for a in p1["data"]] + [a["id"] for a in p2["data"]]
    note(f"halaman1={len(p1['data'])} halaman2={len(p2['data'])} total={p1['meta']['total']} last_page={p1['meta']['last_page']}; urutan terbaru dulu={got == ids[::-1]}; user lain melihat {len(o['data'])} audit")
    assert got == ids[::-1] and p1["meta"]["total"] == 3 and p1["meta"]["last_page"] == 2 and len(o["data"]) == 0


def test_fun_84(note, alice):
    """FUN-84 | Audit gagal | audit dari ZIP-SLIP | status failed, error.code, pesan aman (tanpa path server/stack trace)"""
    r = post_zip("ZIP-SLIP.zip", user=alice)
    a = wait_final(r.json()["data"]["audit"]["id"], alice)
    msg = (a["error"] or {}).get("message", "")
    note(f"status={a['status']} error={a['error']}")
    assert a["status"] == "failed" and a["error"]["code"] and msg
    for bad in ("/Users/", "/var/", "vendor/", "Exception", "Stack trace", "#0"):
        assert bad not in msg
