"""ACC-01, ACC-01b, ACC-02 (profil P2: Semgrep, ESLint, OSV.dev asli). Keluaran: evidence/accuracy/*.json."""
import json
import sys
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from harness import now_wib, scan  # noqa: E402

OUT = ROOT / "evidence" / "accuracy"


def save(name, obj):
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / f"{name}.json").write_text(json.dumps(obj, indent=2, ensure_ascii=False))


def osv_direct(name, version):
    """Kueri independen (/v1/query, bukan /v1/querybatch yang dipakai aplikasi)."""
    ids, token = set(), None
    while True:
        body = {"package": {"name": name, "ecosystem": "npm"}, "version": version, **({"page_token": token} if token else {})}
        r = requests.post("https://api.osv.dev/v1/query", json=body, timeout=30)
        r.raise_for_status()
        j = r.json()
        ids |= {v["id"] for v in j.get("vulns", []) if not v.get("withdrawn")}
        token = j.get("next_page_token")
        if not token:
            return ids


def acc01():
    planted = json.loads((ROOT / "fixtures/FX-CODE.planted.json").read_text())["planted"]
    s = scan("FX-CODE", fresh=True)
    findings, meta = s.pages("/findings")
    used, rows = set(), []
    for p in planted:
        hit = [f for f in findings if f["file_path"] == p["file"] and f["line_start"] <= p["line"] <= (f["line_end"] or f["line_start"])]
        used |= {f["id"] for f in hit}
        near = [f for f in findings if f["file_path"] == p["file"] and f not in hit and abs(f["line_start"] - p["line"]) <= 2]
        rows.append({**p, "terdeteksi": bool(hit), "temuan": [f"{f['tool']}:{f['rule_id']} {f['file_path']}:{f['line_start']}" for f in hit],
                     "temuan_dekat": [f"{f['tool']}:{f['rule_id']} {f['file_path']}:{f['line_start']}" for f in near]})
    extra = [f for f in findings if f["id"] not in used]
    save("ACC-01", {"waktu": now_wib(), "audit": s.id, "scan": meta["scan"], "pola": rows, "temuan_tambahan": extra, "semua_temuan": findings})
    print("ACC-01", sum(r["terdeteksi"] for r in rows), "/", len(rows), "; total temuan", len(findings), "; tambahan", len(extra))
    for r in rows:
        print(" ", r["id"], "Y" if r["terdeteksi"] else "-", r["temuan"], r["temuan_dekat"] or "")
    for f in extra:
        print("  extra", f["tool"], f["rule_id"], f["file_path"], f["line_start"], f["code_snippet"][:90] if f["code_snippet"] else "")


def acc01b():
    s = scan("FX-CLEAN", fresh=True)
    findings, meta = s.pages("/findings")
    save("ACC-01b", {"waktu": now_wib(), "audit": s.id, "status": s.final["status"], "scan": meta["scan"], "temuan": findings})
    print("ACC-01b temuan", len(findings), s.final["status"], meta["scan"]["tools"])


def acc02():
    out = {}
    for fx in ("FX-VULN-V2", "FX-VULN-V3"):
        s = scan(fx, fresh=True)
        deps, _ = s.pages("/dependencies")
        vulns, _ = s.pages("/vulnerabilities")
        queried_at = now_wib()
        rows = []
        for d in sorted(deps, key=lambda d: d["name"]):
            mine = {v["osv_id"] for v in vulns if v["dependency"]["id"] == d["id"]}
            ref = osv_direct(d["name"], d["version"])
            rows.append({"paket": f"{d['name']}@{d['version']}", "sistem": sorted(mine), "osv_langsung": sorted(ref),
                         "sama": len(mine & ref), "hanya_sistem": sorted(mine - ref), "hanya_osv": sorted(ref - mine)})
        out[fx] = {"audit": s.id, "audit_selesai": s.final["finished_at"], "kueri_langsung": queried_at, "paket": rows}
        for r in rows:
            print("ACC-02", fx, r["paket"], "sistem", len(r["sistem"]), "osv", len(r["osv_langsung"]), "sama", r["sama"], r["hanya_sistem"], r["hanya_osv"])
        print(fx, out[fx]["audit_selesai"], queried_at)
    save("ACC-02", out)


acc01()
acc01b()
acc02()
