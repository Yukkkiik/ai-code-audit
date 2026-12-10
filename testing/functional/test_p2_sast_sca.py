"""Profil P2 (OSV.dev nyata). FR-06 SAST dan FR-07 SCA (hanya prioritas Inti)."""
import json
from pathlib import Path

import pytest

from harness import ROOT, sca_stamp, scan

SEV = {"critical", "high", "medium", "low", "info"}
VSEV = {"critical", "high", "medium", "low", "unknown"}
RAW = ROOT / "evidence" / "data"
RAW.mkdir(parents=True, exist_ok=True)


def forbidden_words(*texts):
    blob = " ".join(t for t in texts if t).lower()
    return [w for w in ("aman", "bersih") if w in blob.split() or f" {w}" in f" {blob}"]


def test_fun_20(note):
    """FUN-20 | Pola tertanam terdeteksi | FX-CODE (20 pola OWASP) | /findings memuat tool, rule_id, file_path, line_start, severity, message"""
    s = scan("FX-CODE")
    items, meta = s.pages("/findings")
    (RAW / "FX-CODE-findings.json").write_text(json.dumps({"audit": s.id, "meta": meta, "findings": items}, indent=2, ensure_ascii=False))
    note(f"audit {s.id}: sast={s.final['sast']['status']}, {len(items)} temuan; tools={[(t['tool'], t['status'], t['findings_count']) for t in meta['scan']['tools']]}")
    assert s.final["sast"]["status"] == "completed" and len(items) > 0
    for f in items:
        assert {"tool", "rule_id", "file_path", "line_start", "severity", "message", "category"} <= f.keys()
        assert f["severity"] in SEV and f["tool"] in ("semgrep", "eslint")
        assert not f["file_path"].startswith("/")


def test_fun_21(note):
    """FUN-21 | Proyek SAST bersih | FX-CLEAN | total=0; note memuat 'bukan jaminan', tanpa kata 'aman'/'bersih'"""
    s = scan("FX-CLEAN")
    r = s.get("/findings")
    j = r.json()
    scanm = j["meta"]["scan"]
    note(f"total={j['meta']['total']}; note={scanm['note']!r}")
    assert j["meta"]["total"] == 0
    assert "bukan jaminan" in scanm["note"]
    assert not forbidden_words(scanm["note"], scanm["message"])


def test_fun_22(note):
    """FUN-22 | Skor kesehatan | FX-CODE dan FX-NOJS | FX-CODE: integer 0-100 + kategori good/fair/poor; FX-NOJS: null"""
    a = scan("FX-CODE").final
    n = scan("FX-NOJS").final
    note(f"FX-CODE skor={a['health_score']} kategori={a['health_category']}; FX-NOJS skor={n['health_score']} kategori={n['health_category']}")
    assert isinstance(a["health_score"], int) and 0 <= a["health_score"] <= 100
    assert a["health_category"] in ("good", "fair", "poor")
    assert n["health_score"] is None and n["health_category"] is None


def test_fun_23(note):
    """FUN-23 | Config repo target tidak dipakai | FX-TRAP (eslint/semgrep dimatikan di repo) | temuan eval/new Function di danger.js tetap terlapor"""
    s = scan("FX-TRAP")
    items, _ = s.pages("/findings")
    hit = [f for f in items if f["file_path"].endswith("danger.js")]
    note(f"status={s.final['status']} sast={s.final['sast']['status']}; temuan di danger.js: {len(hit)} ({sorted({f['rule_id'] for f in hit})})")
    assert hit, "tidak ada temuan di danger.js: config repo target mungkin dipakai"


def test_fun_26(note):
    """FUN-26 | Metrik kode | FX-CODE, scope file dan function | loc, cyclomatic_complexity, maintainability_index ada; nilai desimal berupa string"""
    s = scan("FX-CODE")
    files, _ = s.pages("/metrics?scope=file")
    funcs, _ = s.pages("/metrics?scope=function")
    note(f"{len(files)} baris file, {len(funcs)} baris fungsi; contoh file: {files[0] if files else None}")
    assert files and funcs
    for m in files:
        assert {"loc", "cyclomatic_complexity", "maintainability_index", "halstead_volume"} <= m.keys()
        assert m["maintainability_index"] is None or isinstance(m["maintainability_index"], str)


@pytest.mark.parametrize("name,ftype", [("FX-VULN-V2", "package_lock_v2"), ("FX-VULN-V3", "package_lock_v3")])
def test_fun_30_31(note, name, ftype):
    """FUN-30/31 | Lockfile v2 dan v3 terbaca | FX-VULN-V2, FX-VULN-V3 | /dependencies: source_file_type package_lock_v2/v3, direct dan transitive, version_status exact"""
    s = scan(name)
    deps, meta = s.pages("/dependencies")
    rel = {d["relation"] for d in deps}
    note(f"{name} {sca_stamp(s.final)}: {len(deps)} dependensi; source_file_type={sorted({d['source_file_type'] for d in deps})}; relation={sorted(rel)}; versi={[d['name']+'@'+str(d['version']) for d in deps]}")
    assert s.final["sca"]["status"] == "completed"
    assert deps and {d["source_file_type"] for d in deps} == {ftype}
    assert {"direct", "transitive"} <= rel
    assert all(d["version_status"] == "exact" for d in deps)


@pytest.mark.parametrize("name", ["FX-VULN-V2", "FX-VULN-V3"])
def test_fun_32(note, name):
    """FUN-32 | Kerentanan terdeteksi | FX-VULN-V2/V3 | /vulnerabilities: osv_id, aliases, severity dalam enum, paket+versi benar; detail dapat dibuka"""
    s = scan(name)
    vulns, meta = s.pages("/vulnerabilities")
    (RAW / f"{name}-vulnerabilities.json").write_text(json.dumps({"audit": s.id, "finished_at": s.final["finished_at"], "meta": meta, "vulnerabilities": vulns}, indent=2, ensure_ascii=False))
    pkgs = sorted({f"{v['dependency']['name']}@{v['dependency']['version']}" for v in vulns})
    note(f"{name} {sca_stamp(s.final)}: {len(vulns)} baris, {len({v['osv_id'] for v in vulns})} advisori unik; paket terdampak={pkgs}; coverage={meta['scan']['coverage']}")
    assert len(vulns) > 0
    for v in vulns:
        assert v["osv_id"] and isinstance(v["aliases"], (list, type(None))) and v["severity"] in VSEV
    assert any(v["dependency"]["name"] == "lodash" and v["dependency"]["version"] == "4.17.15" for v in vulns)
    d = s.get(f"/vulnerabilities/{vulns[0]['id']}")
    assert d.status_code == 200 and "details" in d.json()["data"]


def test_fun_33(note):
    """FUN-33 | SCA bersih | FX-CLEAN | 0 advisori; note 'bukan jaminan bebas kerentanan'; tanpa kata 'aman'/'bersih'"""
    s = scan("FX-CLEAN")
    r = s.get("/vulnerabilities")
    j = r.json()
    sc = j["meta"]["scan"]
    note(f"{sca_stamp(s.final)} total={j['meta']['total']} checked={sc['coverage']['checked']}; note={sc['note']!r}")
    assert j["meta"]["total"] == 0 and sc["coverage"]["checked"] > 0
    assert "bukan jaminan bebas kerentanan" in sc["note"]
    assert not forbidden_words(sc["note"], sc["message"])


def test_fun_35(note):
    """FUN-35 | package.json rusak | FX-BROKEN-PKG | audit partial; sca failed/partial dengan pesan; sast completed"""
    s = scan("FX-BROKEN-PKG")
    a = s.final
    note(f"status={a['status']} sast={a['sast']['status']} sca={a['sca']['status']} pesan_sca={a['sca']['error']!r}")
    assert a["status"] == "partial" and a["sast"]["status"] == "completed"
    assert a["sca"]["status"] in ("failed", "partial") and a["sca"]["error"]
