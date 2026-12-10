"""Profil P2 (komponen nyata: MySQL, Redis, Semgrep, ESLint, OSV.dev, LLM, git)."""
import io
import re
import subprocess
import time
from pathlib import Path

from pypdf import PdfReader

from harness import (PUBLIC_REPO, ROOT, User, mysql, now_wib, post_zip, redis_keys, req, sca_stamp, uploads_path, wait_final,
                     wib, workspaces_path)
from int_common import llm_call, pages, redis, save

TABLES = {"users", "audit_scans", "scan_tool_runs", "scan_findings", "code_metrics", "dependencies", "vulnerabilities",
          "ai_refactorings", "ai_usage_logs", "audit_ai_reports", "failed_jobs", "migrations"}
CHILDREN = ["scan_tool_runs", "scan_findings", "code_metrics", "dependencies", "vulnerabilities"]


def run(zip_name, user=None):
    r = post_zip(zip_name, user=user)
    assert r.status_code == 202, r.text[:300]
    d = r.json()["data"]
    tok = d.get("guest_token")
    return wait_final(d["audit"]["id"], user, tok, timeout=400), tok


def internal_id(public_id):
    return int(mysql(f"select id from audit_scans where public_id='{public_id}'"))


def counts(iid):
    return {t: int(mysql(f"select count(*) from {t} where audit_scan_id={iid}")) for t in CHILDREN}


def test_int_01(note):
    """INT-01 | Laravel <-> MySQL | 12 tabel; audit FX-COMBO lewat API lalu dibaca di DB; hapus baris audit uji | data tersimpan sama dengan API; cascade menghapus baris anak"""
    tables = set(mysql("show tables").split())
    a, tok = run("FX-COMBO.zip")
    iid = internal_id(a["id"])
    f, _ = pages(f"/audits/{a['id']}/findings", token=tok)
    d, _ = pages(f"/audits/{a['id']}/dependencies", token=tok)
    v, _ = pages(f"/audits/{a['id']}/vulnerabilities", token=tok)
    before = counts(iid)
    mysql(f"delete from audit_scans where id={iid}")  # data uji milik tes ini sendiri
    after = counts(iid)
    gone = req("GET", f"/audits/{a['id']}", token=tok).status_code
    save("INT-01", {"tabel": sorted(tables), "audit": a, "api": {"findings": len(f), "dependencies": len(d), "vulnerabilities": len(v)}, "db_sebelum_hapus": before, "db_sesudah_hapus": after, "get_sesudah_hapus": gone})
    note(f"{len(tables)} tabel (sesuai DATABASE.md={tables == TABLES}); audit {a['id']} {a['status']}; DB={before}; API temuan/dependensi/kerentanan={len(f)}/{len(d)}/{len(v)}; sesudah delete audit_scans baris anak={sum(after.values())}, GET={gone} {sca_stamp(a)}")
    assert tables == TABLES
    assert (before["scan_findings"], before["dependencies"], before["vulnerabilities"]) == (len(f), len(d), len(v)) and len(f) and len(v)
    assert sum(after.values()) == 0 and gone == 404


def test_int_02(note):
    """INT-02 | Laravel <-> Redis (antrean) | worker dimatikan, POST /audits, cek antrean Redis DB 5, worker dinyalakan | job tertahan di Redis, status queued; diproses setelah worker menyala"""
    def queue_len():
        return sum(int(redis(5, "llen", k)) for k in redis_keys("*queues:default", 5))

    subprocess.run([str(ROOT / "run/worker.sh"), "stop"], capture_output=True, check=True)
    try:
        time.sleep(2)
        n0 = queue_len()
        r = post_zip("FX-CLEAN.zip")
        d = r.json()["data"]
        aid, tok = d["audit"]["id"], d["guest_token"]
        time.sleep(3)
        n1 = queue_len()
        keys = redis_keys("*queues*", 5)
        held = req("GET", f"/audits/{aid}", token=tok).json()["data"]["status"]
    finally:
        subprocess.run([str(ROOT / "run/worker.sh"), "start", "P2"], capture_output=True, check=True)
    a = wait_final(aid, token=tok)
    n2 = queue_len()
    save("INT-02", {"queue_keys": keys, "panjang_sebelum": n0, "panjang_worker_mati": n1, "panjang_sesudah": n2, "status_worker_mati": held, "audit": a})
    note(f"worker mati: antrean {n0}->{n1} (key {keys}), status={held} setelah 3 dtk; worker menyala: status={a['status']}, antrean={n2}, selesai {wib(a['finished_at'])}")
    assert n1 == n0 + 1 and held == "queued" and a["status"] == "completed" and n2 == 0


def test_int_05(note):
    """INT-05 | Laravel <-> Semgrep/ESLint (Process) | scan FX-CODE | scan_tool_runs semgrep dan eslint completed dengan files_scanned; scan_findings terisi dari keduanya"""
    a, _ = run("FX-CODE.zip")
    iid = internal_id(a["id"])
    runs = [x.split("\t") for x in mysql(f"select tool,status,files_scanned,findings_count,duration_ms from scan_tool_runs where audit_scan_id={iid} order by tool").splitlines()]
    found = dict(x.split("\t") for x in mysql(f"select tool,count(*) from scan_findings where audit_scan_id={iid} group by tool").splitlines())
    save("INT-05", {"audit": a, "scan_tool_runs(tool,status,files,findings,duration_ms)": runs, "scan_findings_per_tool": found})
    note(f"audit {a['id']}; scan_tool_runs={runs}; scan_findings per tool={found}")
    assert [r[0] for r in runs] == ["eslint", "semgrep"] and all(r[1] == "completed" and int(r[2]) > 0 for r in runs)
    assert all(int(found.get(r[0], 0)) == int(r[3]) > 0 for r in runs)


def test_int_07(note):
    """INT-07 | Laravel <-> OSV.dev nyata | scan FX-VULN-V3 | advisori tersimpan; osv_status=queried; jumlah query dan waktu dicatat"""
    started = now_wib()
    t0 = time.time()
    a, _ = run("FX-VULN-V3.zip")
    dt = time.time() - t0
    iid = internal_id(a["id"])
    status = dict(x.split("\t") for x in mysql(f"select osv_status,count(*) from dependencies where audit_scan_id={iid} group by osv_status").splitlines())
    rows = int(mysql(f"select count(*) from vulnerabilities where audit_scan_id={iid}"))
    ids = int(mysql(f"select count(distinct osv_id) from vulnerabilities where audit_scan_id={iid}"))
    save("INT-07", {"audit": a, "mulai": started, "detik_upload_sampai_final": round(dt, 1), "osv_status": status, "baris_vulnerabilities": rows, "osv_id_unik": ids})
    note(f"dependensi per osv_status={status}; {rows} baris kerentanan, {ids} osv_id unik; query diturunkan dari data (tidak dihitung di jaringan): 1 querybatch berisi {status.get('queried')} paket + {ids} GET detail; unggah->final {dt:.1f} dtk {sca_stamp(a)}")
    assert a["sca"]["status"] == "completed" and status == {"queried": "5"} and rows > 0


def test_int_09(note):
    """INT-09 | Laravel <-> LLM nyata | user uji, audit FX-CODE, POST /ai-report | 201 completed; latensi (latency_ms) dicatat; kuota +1"""
    u = User("int09")
    a, _ = run("FX-CODE.zip", user=u)
    r, dt = llm_call("INT-09", 2, a, u)
    row = mysql(f"select status,provider,model,latency_ms from audit_ai_reports where audit_scan_id={internal_id(a['id'])}").split("\t")
    quota = mysql(f"select request_count,success_count,failed_count from ai_usage_logs where user_id={u.id}").split("\t")
    save("INT-09", {"audit": a["id"], "user_id": u.id, "http": r.status_code, "detik": dt, "audit_ai_reports(status,provider,model,latency_ms)": row, "ai_usage_logs(request,success,failed)": quota})
    note(f"LLM nyata #2: HTTP {r.status_code} dalam {dt} dtk ({now_wib()}); baris audit_ai_reports={row}; ai_usage_logs(request,success,failed)={quota}")
    assert r.status_code == 201 and row[0] == "completed" and int(row[3]) > 0 and quota == ["1", "1", "0"]


def test_int_11(note):
    """INT-11 | Alur gabungan tanpa UI | upload FX-COMBO -> polling -> SAST+SCA -> AI -> ekspor JSON/PDF | setiap langkah sukses; angka ekspor sama dengan API"""
    u = User("int11")
    a, _ = run("FX-COMBO.zip", user=u)
    f, _ = pages(f"/audits/{a['id']}/findings", user=u)
    v, _ = pages(f"/audits/{a['id']}/vulnerabilities", user=u)
    d, _ = pages(f"/audits/{a['id']}/dependencies", user=u)
    r, dt = llm_call("INT-11", 3, a, u)
    j = req("GET", f"/audits/{a['id']}/report.json", user=u, timeout=120)
    p = req("GET", f"/audits/{a['id']}/report.pdf", user=u, timeout=120)
    jj = j.json()
    n_pages = len(PdfReader(io.BytesIO(p.content)).pages)
    got = {"findings": (len(jj["sast"]["findings"]), len(f)), "dependencies": (len(jj["sca"]["dependencies"]), len(d)), "vulnerabilities": (len(jj["sca"]["vulnerabilities"]), len(v))}
    save("INT-11", {"audit": a, "ai_http": r.status_code, "ai_detik": dt, "json_vs_api": got, "ai_status_di_json": jj["ai_recommendation"]["status"], "pdf_halaman": n_pages, "pdf_byte": len(p.content)})
    note(f"audit {a['id']} {a['status']} sast={a['sast']['status']} sca={a['sca']['status']}; LLM nyata #3 HTTP {r.status_code} {dt} dtk; report.json {j.status_code} (ekspor/API {got}, ai={jj['ai_recommendation']['status']}); report.pdf {p.status_code} {n_pages} halaman {sca_stamp(a)}")
    assert a["status"] == "completed" and r.status_code == 201 and j.status_code == p.status_code == 200
    assert all(x == y and y > 0 for x, y in got.values()) and jj["ai_recommendation"]["status"] == "completed" and p.content.startswith(b"%PDF-")


def test_int_12(note):
    """INT-12 | Pembersihan nyata | audit sukses (FX-COMBO) dan gagal (ZIP-SLIP, ZIP-KORUP) dengan worker nyata | workspaces dan uploads tidak berisi sisa audit itu"""
    audits = [run(n)[0] for n in ("FX-COMBO.zip", "ZIP-SLIP.zip", "ZIP-KORUP.zip")]
    time.sleep(1)
    ws, up = workspaces_path(), uploads_path()
    left = [str(p) for a in audits for p in (ws / a["id"], up / f"{a['id']}.zip") if p.exists()]
    all_ws = sorted(x.name for x in ws.iterdir()) if ws.exists() else []
    all_up = sorted(x.name for x in up.iterdir()) if up.exists() else []
    save("INT-12", {"audit": {a["id"]: a["status"] for a in audits}, "sisa_audit_ini": left, "isi_workspaces": all_ws, "isi_uploads": all_up})
    note(f"audit={[a['status'] for a in audits]}; sisa milik audit itu={left or 'tidak ada'}; isi folder workspaces={len(all_ws)}, uploads={len(all_up)} entri")
    assert [a["status"] for a in audits] == ["completed", "failed", "failed"] and not left


def test_int_13(note):
    """INT-13 | Git clone nyata | repo publik kecil pihak lain (baca-saja) | berhasil dengan commit_sha sama dengan HEAD remote; tidak ada proses git tersisa (kasus repo > 50 MB tidak dijalankan)"""
    head = subprocess.run(["git", "ls-remote", PUBLIC_REPO, "HEAD"], capture_output=True, text=True, check=True).stdout.split()[0]
    t0 = time.time()
    r = req("POST", "/audits", json={"source_type": "git", "repository_url": PUBLIC_REPO})
    assert r.status_code == 202, r.text[:300]
    a = wait_final(r.json()["data"]["audit"]["id"], token=r.json()["data"]["guest_token"], timeout=600)
    dt = time.time() - t0
    left = subprocess.run(["pgrep", "-fl", "git .*clone"], capture_output=True, text=True).stdout.strip()
    ws = workspaces_path() / a["id"]
    save("INT-13", {"url": PUBLIC_REPO, "diuji": now_wib(), "head_remote": head, "audit": a, "detik": round(dt, 1), "proses_git_sisa": left, "workspace_ada": ws.exists()})
    note(f"{PUBLIC_REPO} (diuji {now_wib()}): status={a['status']} sast={a['sast']['status']} sca={a['sca']['status']}; commit_sha={a['commit_sha']} = HEAD remote: {a['commit_sha'] == head}; {dt:.1f} dtk; proses git sisa={left or 'tidak ada'}; workspace tersisa={ws.exists()} {sca_stamp(a)}")
    assert a["status"] == "completed" and a["commit_sha"] == head and not left and not ws.exists()


def test_int_14(note):
    """INT-14 | Frontend <-> Backend (proxy Next) | health, csrf-cookie, POST audit dan GET status lewat localhost:3000 | respons sama dengan akses langsung; cookie first-party"""
    import requests

    web = "http://localhost:3000"
    direct = req("GET", "/health").json()["data"]
    s = requests.Session()
    via = s.get(f"{web}/api/v1/health", timeout=20).json()["data"]
    c = s.get(f"{web}/sanctum/csrf-cookie", headers={"Referer": web + "/"}, timeout=20)
    cookies = {x.name: x.domain for x in s.cookies}
    h = {"Origin": web, "Referer": web + "/", "Accept": "application/json", "X-XSRF-TOKEN": requests.utils.unquote(s.cookies["XSRF-TOKEN"])}
    with open(ROOT / "fixtures/zips/FX-CLEAN.zip", "rb") as f:
        p = s.post(f"{web}/api/v1/audits", headers=h, data={"source_type": "zip"}, files={"file": ("FX-CLEAN.zip", f, "application/zip")}, timeout=60)
    d = p.json()["data"]
    aid, tok = d["audit"]["id"], d["guest_token"]
    a = wait_final(aid, token=tok)
    g = s.get(f"{web}/api/v1/audits/{aid}", headers={"X-Guest-Token": tok, "Origin": web, "Referer": web + "/"}, timeout=20).json()["data"]
    strip = lambda x: {k: v for k, v in x.items() if k != "time"}
    save("INT-14", {"health_langsung": direct, "health_proxy": via, "csrf": c.status_code, "cookie_domain": cookies, "post_proxy": p.status_code, "get_proxy_sama": g == a, "audit": a})
    note(f"health proxy=langsung: {strip(via) == strip(direct)} ({strip(via)}); csrf-cookie={c.status_code}, cookie={cookies}; POST lewat proxy={p.status_code}; GET proxy = GET langsung: {g == a} (status={a['status']})")
    assert strip(via) == strip(direct) and c.status_code == 204 and p.status_code == 202 and g == a
    assert all(dom.startswith("localhost") for dom in cookies.values()) and cookies
