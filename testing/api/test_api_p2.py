"""Profil P2. Pengujian API: kesesuaian kontrak per endpoint (hanya prioritas Inti)."""
import json
import re

import pytest
import requests

from harness import BASE, ORIGIN, ROOT, ULID, User, audit_count, post_zip, req, sca_stamp, scan, wait_final

AUDIT_KEYS = {"id", "source_type", "repository_name", "repository_url", "commit_sha", "status", "sast", "sca", "health_score",
              "health_category", "summary", "error", "queued_at", "started_at", "finished_at", "created_at"}
SUMMARY_KEYS = {"findings_by_severity", "dependencies_total", "dependencies_unresolved", "vulnerabilities_total"}
LEAK = ("/Users/", "/var/folders", "vendor/", "Stack trace", "Illuminate\\", "#0 ", "Symfony\\")


@pytest.fixture(scope="module")
def alice():
    return User("apialice")


def error_shape(r):
    j = r.json()
    assert set(j) == {"error"} and {"code", "message", "details"} <= j["error"].keys(), j
    assert not any(x in r.text for x in LEAK), "kebocoran detail internal"
    return j["error"]


def test_api_01(note):
    """API-01 | GET /health | tanpa auth | 200 status ok, checks.database/redis ok, time berakhiran Z; tanpa header rate limit"""
    r = req("GET", "/health")
    d = r.json()["data"]
    note(f"{r.status_code} {d}; X-RateLimit-Limit={'ada' if 'X-RateLimit-Limit' in r.headers else 'tidak ada'}")
    assert r.status_code == 200 and d["status"] == "ok" and d["checks"] == {"database": "ok", "redis": "ok"} and d["time"].endswith("Z")
    assert "X-RateLimit-Limit" not in r.headers


def test_api_02(note):
    """API-02 | POST /audits skema | ZIP valid, 413, 422 | 202 dengan skema Audit (tanpa user_id/guest_token_hash/id integer); 413; 422 + details"""
    r = post_zip("FX-NOJS.zip")
    a = r.json()["data"]["audit"]
    keys = set(a)
    note(f"202 kunci={sorted(keys)}; sast={a['sast']}; summary={a['summary']}")
    assert r.status_code == 202 and keys == AUDIT_KEYS and set(a["summary"]) == SUMMARY_KEYS
    assert not ({"user_id", "guest_token_hash"} & keys) and isinstance(a["id"], str) and ULID.match(a["id"])
    assert set(a["sast"]) == {"status", "error"} and a["source_type"] == "zip"
    r413 = post_zip("ZIP-BESAR.zip")
    r422 = req("POST", "/audits", data={"source_type": "foo"})
    assert r413.status_code == 413 and error_shape(r413)["code"] == "PAYLOAD_TOO_LARGE"
    assert r422.status_code == 422 and error_shape(r422)["details"]
    note(f"413={r413.status_code}, 422={r422.status_code}")


def test_api_04(note, alice):
    """API-04 | GET /audits | paginasi; per_page=0/101/abc, page=0; tanpa login | 200 paginasi; parameter tidak valid 422; tanpa login 401"""
    for _ in range(2):
        scan("FX-NOJS", owner=alice, fresh=True)
    ok = req("GET", "/audits?per_page=100&page=1", user=alice)
    meta = ok.json()["meta"]
    bad = {q: req("GET", f"/audits?{q}", user=alice).status_code for q in ("per_page=0", "per_page=101", "per_page=abc", "page=0")}
    anon = req("GET", "/audits")
    note(f"200 meta={meta}; tidak valid={bad}; tanpa login={anon.status_code}")
    assert ok.status_code == 200 and {"current_page", "per_page", "total", "last_page"} <= meta.keys() and meta["per_page"] == 100
    assert all(c == 422 for c in bad.values()) and anon.status_code == 401


def test_api_06(note):
    """API-06 | GET /audits/{id} | audit skip, ULID tidak valid/acak | 200 skema Audit; summary null untuk tahap tak selesai (bukan 0); ULID tidak valid 404"""
    s = scan("FX-NOJS")
    a = s.get("").json()["data"]
    bad = {x: req("GET", f"/audits/{x}", token=s.token).status_code for x in (s.id.upper(), s.id[:-1], "bukan-ulid", "01arz3ndektsv4rrffq69g5fav")}
    note(f"kunci={'sesuai' if set(a) == AUDIT_KEYS else sorted(a)}; summary={a['summary']}; ID tidak valid/acak={bad}")
    assert set(a) == AUDIT_KEYS
    assert a["summary"]["findings_by_severity"] is None and a["summary"]["dependencies_total"] is None and a["summary"]["vulnerabilities_total"] is None
    assert all(c == 404 for c in bad.values())


def test_api_07(note):
    """API-07 | GET /findings filter | severity/tool/category valid dan tidak valid, per_page=101 | filter bekerja; nilai di luar enum 422; urutan severity; meta.scan"""
    s = scan("FX-CODE")
    allf = s.pages("/findings")[0]
    order = {"critical": 0, "high": 1, "medium": 2, "low": 3, "info": 4}
    ranks = [order[f["severity"]] for f in allf]
    tool = s.get("/findings?tool=semgrep").json()
    sev = allf[0]["severity"]
    bysev = s.get(f"/findings?severity={sev}").json()
    cat = s.get("/findings?category=security").json()
    bad = {q: s.get(f"/findings?{q}").status_code for q in ("severity=fatal", "tool=bandit", "category=x", "per_page=101")}
    note(f"total={len(allf)}; urut severity={ranks == sorted(ranks)}; tool=semgrep {tool['meta']['total']}; severity={sev} {bysev['meta']['total']}; category=security {cat['meta']['total']}; tidak valid={bad}")
    assert ranks == sorted(ranks) and all(f["tool"] == "semgrep" for f in tool["data"]) and all(f["severity"] == sev for f in bysev["data"])
    assert all(c == 422 for c in bad.values())
    assert not ({"fingerprint", "audit_scan_id"} & set(allf[0]))


def test_api_09(note):
    """API-09 | GET /dependencies | audit FX-NOLOCK (rentang tanpa lockfile) dan FX-VULN-V3 | filter scope/relation/version_status; vulnerabilities_count null untuk yang tidak diperiksa (bukan 0)"""
    n = scan("FX-NOLOCK")
    deps, meta = n.pages("/dependencies")
    unres = [d for d in deps if d["version_status"] == "unresolved"]
    exact = [d for d in deps if d["version_status"] == "exact"]
    note(f"FX-NOLOCK {sca_stamp(n.final)}: {len(deps)} dependensi; unresolved={len(unres)} (alasan {sorted({d['unresolved_reason'] for d in unres})}); exact={len(exact)}; coverage={meta['scan']['coverage']}")
    assert unres and all(d["vulnerabilities_count"] is None and d["osv_status"] == "not_queried" for d in unres)
    v = scan("FX-VULN-V3")
    f1 = v.get("/dependencies?scope=development").json()["data"]
    f2 = v.get("/dependencies?relation=transitive").json()["data"]
    f3 = v.get("/dependencies?version_status=exact").json()["data"]
    bad = {q: v.get(f"/dependencies?{q}").status_code for q in ("scope=x", "relation=y", "version_status=z")}
    note(f"FX-VULN-V3: scope=development {len(f1)}, relation=transitive {len(f2)}, exact {len(f3)}; tidak valid={bad}")
    assert all(d["scope"] == "development" for d in f1) and all(d["relation"] == "transitive" for d in f2) and f3
    assert all(c == 422 for c in bad.values())


def test_api_10(note):
    """API-10 | GET /vulnerabilities | FX-VULN-V3 | daftar tanpa details/reference_urls/versi perbaikan; urutan severity; filter severity; nilai tidak valid 422"""
    s = scan("FX-VULN-V3")
    vulns, meta = s.pages("/vulnerabilities")
    forbidden = {"details", "reference_urls", "severity_vectors", "affected_ranges", "fix_match", "combined_fix", "fixed_versions", "osv_fixed_versions"}
    leaked = forbidden & set().union(*[set(v) for v in vulns])
    rank = {"critical": 0, "high": 1, "unknown": 2, "medium": 3, "low": 4}
    ranks = [rank[v["severity"]] for v in vulns]
    bad = s.get("/vulnerabilities?severity=extreme").status_code
    note(f"{sca_stamp(s.final)} {len(vulns)} baris; urut severity={ranks == sorted(ranks)}; kunci terlarang={leaked or 'tidak ada'}; severity=extreme -> {bad}; severity: {sorted({v['severity'] for v in vulns})}")
    assert not leaked and ranks == sorted(ranks) and bad == 422


def test_api_11(note):
    """API-11 | GET /vulnerabilities/{vid} | detail; vid non-angka, milik audit lain, tidak ada | 200 tanpa fix_match/combined_fix/affected_ranges/osv_fixed_versions; lainnya 404"""
    s = scan("FX-VULN-V3")
    other = scan("FX-VULN-V2")
    v = s.pages("/vulnerabilities")[0][0]
    ov = other.pages("/vulnerabilities")[0][0]
    r = s.get(f"/vulnerabilities/{v['id']}")
    d = r.json()["data"]
    banned = {"fix_match", "combined_fix", "affected_ranges", "affected_versions", "osv_fixed_versions"}
    codes = {x: s.get(f"/vulnerabilities/{x}").status_code for x in ("abc", "999999999", str(ov["id"]), "1.5")}
    note(f"{sca_stamp(s.final)} 200 kunci={sorted(d)}; kunci terlarang={banned & set(d) or 'tidak ada'}; 404 untuk {codes}")
    assert r.status_code == 200 and {"details", "reference_urls", "severity_vectors", "dependency"} <= d.keys() and not (banned & set(d))
    assert all(c == 404 for c in codes.values())


def test_api_12(note, alice):
    """API-12 | POST/GET /ai-report (jalur non-LLM) | GET sebelum ada, POST audit failed, POST milik orang lain | GET 404; POST failed 409; guest 401"""
    s = scan("FX-CODE", owner=alice)
    g = req("GET", f"/audits/{s.id}/ai-report", user=alice)
    fa = wait_final(post_zip("ZIP-SLIP.zip", user=alice).json()["data"]["audit"]["id"], alice)
    p = req("POST", f"/audits/{fa['id']}/ai-report", user=alice)
    guest = req("POST", f"/audits/{s.id}/ai-report")
    nc = {r.headers.get("Cache-Control") for r in (g, p)}
    note(f"GET belum ada={g.status_code}; POST audit failed={p.status_code} {p.json()['error']['code']}; guest={guest.status_code}; Cache-Control={nc}")
    assert g.status_code == 404 and p.status_code == 409 and p.json()["error"]["code"] == "AUDIT_NOT_READY" and guest.status_code == 401
    assert all("no-store" in c for c in nc)


def test_api_13(note, alice):
    """API-13 | GET /report.json | audit completed, guest, user lain, audit failed | 200 dokumen (bukan amplop data); 401/404/409 berformat seragam"""
    s = scan("FX-CODE", owner=alice)
    ok = req("GET", f"/audits/{s.id}/report.json", user=alice, timeout=120)
    j = ok.json()
    note(f"200 kunci={sorted(j)}; report.format={j['report']['format']} version={j['report']['version']}")
    assert ok.status_code == 200 and "data" not in j and j["report"]["format"] == "auditkode-audit-report"
    fa = wait_final(post_zip("ZIP-SLIP.zip", user=alice).json()["data"]["audit"]["id"], alice)
    for label, r, code in (("guest", req("GET", f"/audits/{s.id}/report.json"), 401), ("user lain", req("GET", f"/audits/{s.id}/report.json", user=User("x")), 404),
                           ("failed", req("GET", f"/audits/{fa['id']}/report.json", user=alice), 409)):
        assert r.status_code == code, (label, r.status_code)
        error_shape(r)


def test_api_14(note, alice):
    """API-14 | GET /report.pdf | audit completed dan audit failed | 200 application/pdf; error 409 tetap JSON seragam"""
    s = scan("FX-CODE", owner=alice)
    ok = req("GET", f"/audits/{s.id}/report.pdf", user=alice, timeout=120)
    fa = wait_final(post_zip("ZIP-SLIP.zip", user=alice).json()["data"]["audit"]["id"], alice)
    bad = req("GET", f"/audits/{fa['id']}/report.pdf", user=alice)
    note(f"200 Content-Type={ok.headers['Content-Type']}; 409 Content-Type={bad.headers['Content-Type']} code={bad.json()['error']['code']}")
    assert ok.status_code == 200 and "application/pdf" in ok.headers["Content-Type"] and bad.status_code == 409 and "json" in bad.headers["Content-Type"]
    error_shape(bad)


def test_api_15(note):
    """API-15 | Metode HTTP salah | DELETE /audits/{id}, PUT /audits, POST /health, POST /audits/{id}/findings | 405 METHOD_NOT_ALLOWED"""
    s = scan("FX-NOJS")
    got = []
    for m, p in (("DELETE", f"/audits/{s.id}"), ("PUT", "/audits"), ("POST", "/health"), ("POST", f"/audits/{s.id}/findings")):
        r = req(m, p, token=s.token, csrf=False)
        got.append((m, p.replace(s.id, "{id}"), r.status_code, r.json().get("error", {}).get("code")))
    note(str(got))
    assert all(c == 405 and code == "METHOD_NOT_ALLOWED" for _, _, c, code in got)


def test_api_16(note):
    """API-16 | Rute/ID tidak ada | GET /audits/<ULID acak>, /tidak-ada, /audits/x/findings | 404 NOT_FOUND berformat seragam"""
    got = []
    for p in ("/audits/01arz3ndektsv4rrffq69g5fav", "/tidak-ada", "/audits/x/findings"):
        r = req("GET", p)
        e = error_shape(r)
        got.append((p, r.status_code, e["code"]))
    note(str(got))
    assert all(c == 404 and code == "NOT_FOUND" for _, c, code in got)


def test_api_17(note):
    """API-17 | Format error seragam | 401, 404, 405, 413, 422 tanpa header Accept | semua {error:{code,message,details}}; tanpa stack trace/path server (APP_DEBUG=true)"""
    s = scan("FX-NOJS")
    cases = [("401", req("GET", "/audits", headers={"Accept": "*/*"})), ("404", req("GET", "/audits/x")), ("405", req("DELETE", f"/audits/{s.id}", token=s.token)),
             ("413", post_zip("ZIP-BESAR.zip")), ("422", req("POST", "/audits", data={}, headers={"Accept": "*/*"}))]
    out = []
    for label, r in cases:
        e = error_shape(r)
        out.append((label, r.status_code, e["code"], r.headers.get("Content-Type")))
        assert str(r.status_code) == label and "json" in r.headers["Content-Type"]
    # galat tak terduga: tidak ada jalur aman untuk memicu 500 tanpa mengubah aplikasi; dicatat sebagai tidak diuji
    note(f"{out}; 500 tidak dipicu (tak ada cara aman tanpa mengubah aplikasi)")


def test_api_18(note):
    """API-18 | Header keamanan dasar | hasil audit (200/404/409/422), CORS dari origin lain | Cache-Control no-store+private, nosniff; tanpa Access-Control-Allow-Origin"""
    s = scan("FX-CODE")
    probes = {"200": s.get("/findings"), "404": req("GET", f"/audits/{s.id}/findings"), "422": s.get("/findings?severity=zzz")}
    out = {}
    for k, r in probes.items():
        out[k] = (r.status_code, r.headers.get("Cache-Control"), r.headers.get("X-Content-Type-Options"))
        assert "no-store" in r.headers["Cache-Control"] and "private" in r.headers["Cache-Control"] and r.headers["X-Content-Type-Options"] == "nosniff", k
    cors = requests.get(f"{BASE}/health", headers={"Origin": "https://evil.example"}, timeout=10)
    pre = requests.options(f"{BASE}/audits", headers={"Origin": "https://evil.example", "Access-Control-Request-Method": "POST"}, timeout=10)
    note(f"{out}; CORS GET: ACAO={cors.headers.get('Access-Control-Allow-Origin')}; preflight {pre.status_code} ACAO={pre.headers.get('Access-Control-Allow-Origin')}; 409 dicakup oleh tes ekspor (FUN-72)")
    assert "Access-Control-Allow-Origin" not in cors.headers and "Access-Control-Allow-Origin" not in pre.headers
