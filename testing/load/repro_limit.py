"""Reproduksi: batas guest harian (2) saat beberapa POST /audits datang bersamaan. Jalankan dengan server P1 hidup."""
import sys
import threading
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from harness import audit_count, clear_audit_limits, now_wib, post_zip, redis_keys, wait_final  # noqa: E402
import subprocess

for trial in range(1, 21):
    warm = trial > 10  # 11-20: key sudah ada (satu audit dikirim dulu), sehingga hanya 1 jatah tersisa
    clear_audit_limits()
    if trial == 11:
        time.sleep(61)  # lewati jendela batas umum 120/menit
    if warm:
        assert post_zip("FX-NOJS.zip").status_code == 202
    before, out, gate = audit_count(), [], threading.Barrier(5)

    def go():
        gate.wait()
        r = post_zip("FX-NOJS.zip")
        out.append(r.status_code)

    ts = [threading.Thread(target=go) for _ in range(5)]
    [t.start() for t in ts]
    [t.join() for t in ts]
    keys = [k for k in redis_keys("*audit-submit*", 6) if not k.endswith(":timer")]
    val = subprocess.run(["redis-cli", "-n", "6", "get", keys[0]], capture_output=True, text=True).stdout.strip() if keys else None
    print(f"percobaan {trial} ({'key sudah ada, sisa 1' if warm else 'key baru, sisa 2'}) {now_wib()}: kode={sorted(out)} diterima={out.count(202)} audit_baru={audit_count() - before} hitungan_redis={val}")
clear_audit_limits()
