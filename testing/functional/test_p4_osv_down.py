"""Profil P4: AUDIT_OSV_BASE_URL=https://127.0.0.1:9 (port mati). NFR-03/04."""
import time

from harness import post_zip, req, wait_final, wib


def test_fun_37(note):
    """FUN-37 | OSV tidak terjangkau | P4 OSV https://127.0.0.1:9 (ditolak), FX-VULN-V3 | sca failed/partial dengan pesan jelas; sast completed; audit selesai tanpa menggantung"""
    t0 = time.time()
    r = post_zip("FX-VULN-V3.zip")
    a = wait_final(r.json()["data"]["audit"]["id"], token=r.json()["data"]["guest_token"])
    dt = time.time() - t0
    h = req("GET", "/health")
    note(f"audit={a['status']} sast={a['sast']['status']} sca={a['sca']['status']} pesan_sca={a['sca']['error']!r}; selesai dalam {dt:.1f}s (selesai {wib(a['finished_at'])}); /health={h.status_code}")
    assert a["sca"]["status"] in ("failed", "partial") and a["sca"]["error"] and a["sast"]["status"] == "completed"
    assert a["status"] in ("partial", "failed") and h.status_code == 200
