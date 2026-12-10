"""ACC-03: dua rekomendasi AI tambahan (LLM nyata #4 dan #5) pada fixture lain. Tidak ada ulang otomatis."""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT), str(ROOT / "integration")]
from harness import User, scan  # noqa: E402
from int_common import llm_call  # noqa: E402  (melewati bila bukti ai-report-real-N.json sudah ada)

for n, fixture in ((4, "FX-VULN-V3"), (5, "FX-TRAP")):
    u = User(f"acc{n}")
    s = scan(fixture, owner=u)
    try:
        r, dt = llm_call("ACC-03", n, s.final, u)
        print(n, fixture, r.status_code, dt, r.json().get("error"))
    except BaseException as e:  # pytest.skip / kegagalan jaringan: catat, jangan hentikan sampel berikutnya
        print(n, fixture, "tidak ada hasil:", type(e).__name__, e)
