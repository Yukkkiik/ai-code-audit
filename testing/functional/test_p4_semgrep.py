"""Profil P4: AUDIT_SEMGREP_TIMEOUT=1. NFR-03/04."""
from harness import req, scan


def test_fun_25(note):
    """FUN-25 | Timeout Semgrep | P4 AUDIT_SEMGREP_TIMEOUT=1, FX-BANYAK (±600 berkas JS) | sast partial/failed dengan pesan; sca tetap completed; audit selesai; server sehat"""
    s = scan("FX-BANYAK")
    a = s.final
    tools = s.get("/findings").json()["meta"]["scan"]["tools"]
    h = req("GET", "/health")
    note(f"audit={a['status']} sast={a['sast']['status']} ({a['sast']['error']!r}) sca={a['sca']['status']}; tools={[(t['tool'], t['status']) for t in tools]}; /health={h.status_code}")
    assert a["sast"]["status"] in ("partial", "failed") and a["sast"]["error"]
    assert a["sca"]["status"] == "completed" and a["status"] in ("partial", "completed", "failed") and h.status_code == 200
