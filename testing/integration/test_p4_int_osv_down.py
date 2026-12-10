"""Profil P4: AUDIT_OSV_BASE_URL=https://10.255.255.1 (alamat tanpa jawaban -> connect timeout)."""
import time

from harness import BACKEND, mysql, post_zip, req, wait_final, wib
from int_common import save


def test_int_08(note):
    """INT-08 | OSV timeout | P4 OSV https://10.255.255.1 (tidak menjawab), FX-VULN-V3 | selesai dalam budget AUDIT_OSV_MAX_TOTAL_SECONDS (180 dtk); sca failed, sast completed; tidak menggantung"""
    log = BACKEND / "storage/logs/laravel.log"
    offset = log.stat().st_size
    t0 = time.time()
    r = post_zip("FX-VULN-V3.zip")
    a = wait_final(r.json()["data"]["audit"]["id"], token=r.json()["data"]["guest_token"])
    dt = time.time() - t0
    with open(log, "rb") as f:
        f.seek(offset)
        lines = [l[:300] for l in f.read().decode(errors="replace").splitlines() if "OSV" in l.upper() and "WARNING" in l]
    deps = mysql(f"select osv_status,count(*) from dependencies where audit_scan_id=(select id from audit_scans where public_id='{a['id']}') group by osv_status")
    health = req("GET", "/health").status_code
    save("INT-08", {"audit": a, "detik": round(dt, 1), "log": lines[:10], "dependencies_osv_status": deps, "health": health})
    note(f"audit={a['status']} sast={a['sast']['status']} sca={a['sca']['status']} pesan={a['sca']['error']!r}; {dt:.1f} dtk (selesai {wib(a['finished_at'])}); osv_status dependensi={deps!r}; /health={health}; log: {lines[0][:200] if lines else 'tidak ada'}")
    assert a["status"] == "partial" and a["sca"]["status"] == "failed" and a["sast"]["status"] == "completed"
    assert 5 <= dt < 180 and health == 200
