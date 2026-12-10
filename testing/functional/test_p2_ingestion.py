"""Profil P2. FR-05 Ingesti (FUN-01..16, hanya prioritas Inti)."""
import re
import time
from pathlib import Path

import pytest

from harness import *  # noqa: F401,F403
from harness import PUBLIC_REPO, ULID, audit_count, now_wib, sca_stamp, post_zip, req, scan, uploads_path, wait_final, workspaces_path, zpath

FAIL_CASES = {}  # id audit gagal -> untuk FUN-15


def run_failed(zip_name, user=None):
    r = post_zip(zip_name, user=user)
    assert r.status_code == 202, f"{zip_name}: {r.status_code} {r.text[:200]}"
    aid = r.json()["data"]["audit"]["id"]
    final = wait_final(aid, user, r.json()["data"].get("guest_token"))
    FAIL_CASES[aid] = zip_name
    return aid, final


def test_fun_01(note):
    """FUN-01 | ZIP valid diterima | POST /audits ZIP FX-CLEAN (guest) | 202, id ULID 26 karakter, status queued, guest_token ada; akhirnya completed"""
    s = scan("FX-CLEAN", fresh=True)
    d = s.post.json()["data"]
    note(f"HTTP {s.post.status_code} dalam {s.t_post:.2f}s; id={s.id}; status awal={d['audit']['status']}; guest_token={'ada' if d.get('guest_token') else 'TIDAK ADA'}; status akhir={s.final['status']}")
    assert s.post.status_code == 202 and ULID.match(s.id)
    assert d["audit"]["status"] == "queued" and d.get("guest_token")
    assert s.final["status"] == "completed"
    FAIL_CASES[s.id] = "FX-CLEAN"


def test_fun_02(note):
    """FUN-02 | ZIP > 50 MB ditolak | ZIP-BESAR (±53,5 MB) | 413 PAYLOAD_TOO_LARGE, tidak ada audit baru"""
    before = audit_count()
    r = post_zip("ZIP-BESAR.zip")
    after = audit_count()
    note(f"HTTP {r.status_code} {r.json().get('error', {}).get('code')}; audit di DB {before}->{after}")
    assert r.status_code == 413 and r.json()["error"]["code"] == "PAYLOAD_TOO_LARGE"
    assert before == after


def test_fun_04(note):
    """FUN-04 | File bukan ZIP | ZIP-BUKAN-TEKS.zip, ZIP-BUKAN-PNG.zip | 422 VALIDATION_FAILED, details.file 'Berkas bukan arsip ZIP yang valid.'"""
    before = audit_count()
    for name in ("ZIP-BUKAN-TEKS.zip", "ZIP-BUKAN-PNG.zip"):
        r = post_zip(name)
        j = r.json()
        note(f"{name}: HTTP {r.status_code} {j['error']['code']} details={j['error']['details']}")
        assert r.status_code == 422 and j["error"]["code"] == "VALIDATION_FAILED"
        assert "Berkas bukan arsip ZIP yang valid." in j["error"]["details"]["file"]
    assert audit_count() == before


def test_fun_06(note):
    """FUN-06 | ZIP korup | ZIP-KORUP.zip (header PK benar, isi terpotong) | audit failed dengan error.code ARCHIVE_CORRUPT"""
    aid, final = run_failed("ZIP-KORUP.zip")
    note(f"status={final['status']} error={final['error']}")
    assert final["status"] == "failed" and final["error"]["code"] == "ARCHIVE_CORRUPT"


def test_fun_07(note):
    """FUN-07 | Zip slip | ZIP-SLIP (../), ZIP-SLIP-ABS (path absolut), ZIP-SLIP-DRIVE (C:\\) | audit failed ZIP_SLIP_DETECTED; file kenari di luar workspace tidak ada"""
    ws = workspaces_path()
    canaries = [ws / "evil.txt", ws.parent / "evil.txt", Path("/tmp/zip-slip-canary.txt")]
    for c in canaries:
        c.unlink(missing_ok=True)
    for name in ("ZIP-SLIP.zip", "ZIP-SLIP-ABS.zip", "ZIP-SLIP-DRIVE.zip"):
        aid, final = run_failed(name)
        note(f"{name}: status={final['status']} code={final['error']['code'] if final['error'] else None}")
        assert final["status"] == "failed" and final["error"]["code"] == "ZIP_SLIP_DETECTED"
    leaked = [str(c) for c in canaries if c.exists()]
    note(f"file kenari di luar workspace: {leaked or 'tidak ada'}")
    assert not leaked


def test_fun_08(note):
    """FUN-08 | Symlink dalam ZIP | ZIP-SYMLINK.zip (symlink ke /etc/passwd) | failed ZIP_SLIP_DETECTED"""
    aid, final = run_failed("ZIP-SYMLINK.zip")
    note(f"status={final['status']} code={final['error']['code'] if final['error'] else None}")
    assert final["status"] == "failed" and final["error"]["code"] == "ZIP_SLIP_DETECTED"


def test_fun_09(note):
    """FUN-09 | Zip bomb dan ZIP terenkripsi | ZIP-BOM.zip (200 KB, hasil ekstraksi 200 MB), ZIP-ENKRIPSI.zip | ARCHIVE_TOO_LARGE; ARCHIVE_ENCRYPTED; /health tetap ok"""
    for name, code in (("ZIP-BOM.zip", "ARCHIVE_TOO_LARGE"), ("ZIP-ENKRIPSI.zip", "ARCHIVE_ENCRYPTED")):
        aid, final = run_failed(name)
        got = final["error"]["code"] if final["error"] else None
        note(f"{name}: status={final['status']} code={got}")
        assert final["status"] == "failed" and got == code
    h = req("GET", "/health")
    note(f"/health setelahnya: {h.status_code} {h.json()['data']['status']}")
    assert h.status_code == 200 and h.json()["data"]["status"] == "ok"


@pytest.mark.parametrize("name", ["ZIP-KOSONG", "FX-NOJS"])
def test_fun_10(note, name):
    """FUN-10 | Repo tanpa file didukung | ZIP-KOSONG.zip dan FX-NOJS.zip | completed; sast=skipped, sca=skipped; health_score null"""
    s = scan(name)
    a = s.final
    note(f"{name}: status={a['status']} sast={a['sast']['status']} sca={a['sca']['status']} health_score={a['health_score']}")
    assert a["status"] == "completed" and a["sast"]["status"] == "skipped" and a["sca"]["status"] == "skipped"
    assert a["health_score"] is None


def test_fun_11(note):
    """FUN-11 | Git publik valid | source_type=git, URL repositori publik kecil | 202 -> completed, commit_sha terisi"""
    r = req("POST", "/audits", json={"source_type": "git", "repository_url": PUBLIC_REPO})
    assert r.status_code == 202, r.text[:300]
    a = wait_final(r.json()["data"]["audit"]["id"], token=r.json()["data"]["guest_token"], timeout=600)
    note(f"{PUBLIC_REPO} (diuji {now_wib()}): HTTP 202; status={a['status']}; commit_sha={a['commit_sha']}; sast={a['sast']['status']} sca={a['sca']['status']} {sca_stamp(a)}")
    assert a["status"] == "completed" and re.fullmatch(r"[0-9a-f]{40}", a["commit_sha"] or "")


def test_fun_12(note):
    """FUN-12 | Host Git tidak diizinkan | https://example.com/a/b | 422, details.repository_url"""
    before = audit_count()
    r = req("POST", "/audits", json={"source_type": "git", "repository_url": "https://example.com/a/b"})
    j = r.json()
    note(f"HTTP {r.status_code} details={j['error']['details']}")
    assert r.status_code == 422 and "repository_url" in j["error"]["details"]
    assert audit_count() == before


BAD_URLS = ["http://github.com/a/b", "https://user:pass@github.com/a/b", "https://127.0.0.1/a/b", "https://localhost/a/b",
            "https://169.254.169.254/a/b", "https://github.com:8443/a/b"]


def test_fun_13(note):
    """FUN-13 | URL berbahaya | http://, user:pass@, 127.0.0.1, localhost, 169.254.169.254, port 8443 | semua 422 details.repository_url; tidak ada audit"""
    before = audit_count()
    for u in BAD_URLS:
        r = req("POST", "/audits", json={"source_type": "git", "repository_url": u})
        j = r.json()
        note(f"{u} -> {r.status_code} {list(j['error']['details'] or {})}")
        assert r.status_code == 422 and "repository_url" in j["error"]["details"], u
    assert audit_count() == before


def test_fun_15(note):
    """FUN-15 | Pembersihan | audit selesai/gagal dari FUN-01, 06, 07, 08, 09 | folder uploads dan workspace audit itu tidak ada"""
    if not FAIL_CASES:
        pytest.skip("butuh audit dari tes sebelumnya di sesi yang sama")
    time.sleep(3)
    up, ws = uploads_path(), workspaces_path()
    left = []
    for aid, name in FAIL_CASES.items():
        for p in (up / f"{aid}.zip", ws / aid):
            if p.exists():
                left.append(str(p))
    note(f"{len(FAIL_CASES)} audit diperiksa; sisa: {left or 'tidak ada'}")
    assert not left


def test_fun_16(note):
    """FUN-16 | Input tidak lengkap | tanpa source_type; source_type=foo; zip tanpa file; git tanpa URL | 422 VALIDATION_FAILED dengan details per field"""
    cases = [({}, "source_type"), ({"source_type": "foo"}, "source_type"), ({"source_type": "zip"}, "file"), ({"source_type": "git"}, "repository_url")]
    before = audit_count()
    for body, field in cases:
        r = req("POST", "/audits", data=body)
        j = r.json()
        note(f"{body} -> {r.status_code} details={list((j['error']['details'] or {}).keys())}")
        assert r.status_code == 422 and j["error"]["code"] == "VALIDATION_FAILED" and field in j["error"]["details"]
    assert audit_count() == before


def test_fun_03a(note):
    """FUN-03a | Batas tepat 50 MB | ZIP 52428800 byte dan 52428801 byte | batas diterima (202), lebih 1 byte ditolak 413 tanpa audit baru"""
    ok, over = zpath("ZIP-TEPAT-50MB.zip").stat().st_size, zpath("ZIP-50MB-PLUS-1.zip").stat().st_size
    r = post_zip("ZIP-TEPAT-50MB.zip")
    assert r.status_code == 202, r.text[:300]
    a = wait_final(r.json()["data"]["audit"]["id"], token=r.json()["data"]["guest_token"], timeout=400)
    before = audit_count()
    r2 = post_zip("ZIP-50MB-PLUS-1.zip")
    note(f"{ok} byte: HTTP {r.status_code}, status={a['status']} error={a['error']}; {over} byte: HTTP {r2.status_code} {r2.json()['error']['code']}; audit di DB {before}->{audit_count()}")
    assert (ok, over) == (52428800, 52428801) and a["status"] == "completed"
    assert r2.status_code == 413 and r2.json()["error"]["code"] == "PAYLOAD_TOO_LARGE" and audit_count() == before
