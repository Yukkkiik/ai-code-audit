"""Jejak perintah Redis nyata (MONITOR) saat batas guest terlampaui. Server P1 harus hidup. Tidak mengubah aplikasi.
Pemakaian: bukti_bug02_monitor.py <berkas keluaran>. Hanya baris yang memuat 'audit-submit' yang disimpan."""
import re
import subprocess
import sys
import threading
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from harness import clear_audit_limits, now_wib, post_zip  # noqa: E402

lines = []
mon = subprocess.Popen(["redis-cli", "MONITOR"], stdout=subprocess.PIPE, text=True)
threading.Thread(target=lambda: [lines.append(l.rstrip()) for l in mon.stdout if "audit-submit" in l], daemon=True).start()
time.sleep(0.5)


def trial():
    clear_audit_limits()
    time.sleep(0.2)
    del lines[:]
    out, gate = [], threading.Barrier(5)

    def go():
        gate.wait()
        out.append(post_zip("FX-NOJS.zip").status_code)

    ts = [threading.Thread(target=go) for _ in range(5)]
    [t.start() for t in ts]
    [t.join() for t in ts]
    time.sleep(0.3)
    return sorted(out)


for i in range(1, 11):
    codes = trial()
    if codes.count(202) > 2 or i == 10:
        break

short = lambda l: re.sub(r"ai-code\S*?cache-(audit-submit:guest:)[0-9a-f]{64}:[0-9-]+", r"\1<ip>", l)
body = [short(l) for l in lines if re.search(r'"(set|setex|setnx|incrby|decrby|eval|del)"', l, re.I) and ":timer" not in l]
head = f"{now_wib()} percobaan ke-{i}: kode={codes}, diterima={codes.count(202)} (batas 2)"
Path(sys.argv[1]).write_text("\n".join([head, *body]) + "\n")
mon.terminate()
clear_audit_limits()
print(head)
for l in body:
    print(re.sub(r"^\d+\.", "", l)[:170])
