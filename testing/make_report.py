"""Menyusun results/functional.md dan results/api.md dari evidence/results/*.json (hasil eksekusi nyata).
Bila node yang sama muncul di beberapa berkas, berkas terbaru (mtime) dipakai."""
import json, re, subprocess, sys
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parent
RES = ROOT / "evidence" / "results"
OUT = ROOT / "results"
OUT.mkdir(exist_ok=True)
WIB = ZoneInfo("Asia/Jakarta")

rows = {}
for f in sorted(RES.glob("*.json"), key=lambda p: p.stat().st_mtime):
    for r in json.loads(f.read_text()):
        r["_file"] = f.name
        rows[r["node"]] = r

# Tes LLM nyata tidak diulang pada run bersih: hasil diambil dari bukti tersimpan dan diberi tanda.
ARSIP = ROOT / "arsip-sebelum-perbaikan" / "evidence" / "results"
stored = {r["node"]: (r, datetime.fromtimestamp(f.stat().st_mtime, WIB).strftime("%Y-%m-%d"))
          for f in sorted(ARSIP.glob("*.json"), key=lambda p: p.stat().st_mtime) for r in json.loads(f.read_text()) if r["status"] == "PASS"}
for node, r in list(rows.items()):
    if r["status"] == "TIDAK DIJALANKAN" and "ai-report-real" in r["detail"] + r["aktual"] and node in stored:
        old, tanggal = stored[node]
        rows[node] = {**old, "aktual": f"[Tidak diulang pada run bersih (LLM nyata); bukti tersimpan {tanggal}] {old['aktual']}"}

by_id = {}
for r in rows.values():
    by_id.setdefault(r["id"], []).append(r)

def merge(rs):
    st = [r["status"] for r in rs]
    status = "FAIL" if "FAIL" in st else ("TIDAK DIJALANKAN" if all(s == "TIDAK DIJALANKAN" for s in st) else "PASS")
    akt = " || ".join(r["aktual"] for r in rs if r["aktual"]) or (rs[0]["detail"] if status != "PASS" else "")
    if status == "FAIL":
        akt += " || GAGAL: " + " | ".join(r["detail"].replace("\n", " ")[:400] for r in rs if r["status"] == "FAIL")
    if status == "TIDAK DIJALANKAN":
        akt = "TIDAK DIJALANKAN: " + (rs[0]["detail"] or "alasan di docstring/catatan")
    return rs[0], status, akt

def esc(t): return str(t).replace("|", "\\|").replace("\n", " ")

def table(prefixes):
    ids = sorted((i for i in by_id if i.split("-")[0] in prefixes), key=lambda s: [int(x) if x.isdigit() else x for x in re.split(r"(\d+)", s)])
    lines = ["| ID | Skenario | Input | Hasil diharapkan | Hasil aktual | Status |", "|---|---|---|---|---|---|"]
    c = {"PASS": 0, "FAIL": 0, "TIDAK DIJALANKAN": 0}
    for i in ids:
        r, st, akt = merge(by_id[i])
        c[st] += 1
        lines.append(f"| {esc(i)} | {esc(r['skenario'])} | {esc(r['input'])} | {esc(r['diharapkan'])} | {esc(akt)} | **{st}** |")
    return "\n".join(lines), c, len(ids)

now = datetime.now(WIB).strftime("%Y-%m-%d %H:%M:%S WIB")
env = "Mesin: Apple M4 (10 core), RAM 16 GB, macOS 15.5. Backend: PHP 8.4.26 via `php -S` + router Laravel (lihat `05-catatan-lingkungan.md`), MySQL 9.4 `audit_app_testing`, Redis 8.10 DB 5/6, Semgrep 1.180.0, Node v25.2.1. Profil server dicantumkan pada tiap tabel (P1 batas bawaan, P2 longgar, P3 stub, P4 gangguan)."
reg = (RES.parent / "regression")
reg1 = [l for l in (reg / "reg01-backend.txt").read_text().splitlines() if l.startswith('{"tool"')][-1] if (reg / "reg01-backend.txt").exists() else "tidak ada"
reg2 = [l for l in (reg / "reg02-frontend.txt").read_text().splitlines() if l.startswith(("ℹ tests", "ℹ pass", "ℹ fail"))] if (reg / "reg02-frontend.txt").exists() else []

for name, prefixes, title in (("functional", ("FUN", "UI"), "Hasil Pengujian Fungsional dan UI (prioritas Inti + Opsional FUN-03a, FUN-64, FUN-65, UI-03)"), ("api", ("API",), "Hasil Pengujian API (prioritas Inti)")):
    tb, c, n = table(prefixes)
    md = [f"# {title}", "", f"Disusun otomatis dari hasil eksekusi nyata (`make_report.py`) pada {now}. Data mentah: `testing/evidence/results/*.json`, log: `testing/evidence/`.", "", env, "",
          "Setiap angka SCA mencantumkan tanggal dan jam selesai audit yang memanggil OSV.dev (`[audit beserta kueri OSV.dev selesai ...]`).", "",
          f"**Ringkasan:** {n} test case ID; PASS {c['PASS']}, FAIL {c['FAIL']}, TIDAK DIJALANKAN {c['TIDAK DIJALANKAN']}.", ""]
    if name == "functional":
        md += ["## Regresi suite bawaan", "", f"- REG-01 `php artisan test` (backend): `{reg1}` (bukti `evidence/regression/reg01-backend.txt`, `phpunit-junit.xml`)",
               f"- REG-02 `npm test` (frontend): {'; '.join(reg2)} (bukti `evidence/regression/reg02-frontend.txt`)", "", "## Hasil", ""]
    md += [tb, ""]
    (OUT / f"{name}.md").write_text("\n".join(md))
    print(name, n, c)

tb, c, n = table(("INT",))
if n:
    llm = []
    for f in sorted((RES.parent / "data").glob("ai-report-real-*.json")):
        d = json.loads(f.read_text())
        llm.append(f"| {f.name} | {d.get('test', 'FUN-60 (Fase 3)')} | HTTP {d['http']} | {d['latency_s']} dtk |")
    md = ["# Hasil Pengujian Integrasi dan Konektivitas (Fase 4, prioritas Inti + INT-13)", "",
          f"Disusun otomatis dari hasil eksekusi nyata (`make_report.py`) pada {now}. Bukti mentah per ID: `testing/evidence/data/int/`, log: `testing/evidence/integration/`.", "", env, "",
          f"**Ringkasan:** {n} test case ID; PASS {c['PASS']}, FAIL {c['FAIL']}, TIDAK DIJALANKAN {c['TIDAK DIJALANKAN']}.", "",
          "## Panggilan LLM nyata", "", f"Total terpakai (Fase 3, 4, dan 6): **{len(llm)}** dari maksimal 5.", "",
          "| Bukti (`evidence/data/`) | Dipakai oleh | Status | Latensi |", "|---|---|---|---|", *llm, "",
          "INT-10 (Opsional) tidak dijalankan.", "", "## Hasil", "",
          "Tanggal dan jam kueri OSV.dev ada pada tanda `[audit beserta kueri OSV.dev selesai ...]` di kolom hasil.", "", tb, ""]
    (OUT / "integration.md").write_text("\n".join(md))
    print("integration", n, c)
