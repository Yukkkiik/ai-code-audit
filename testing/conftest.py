"""Plugin pelaporan: setiap tes mendokumentasikan dirinya lewat docstring `ID | Skenario | Input | Hasil diharapkan`
dan mencatat hasil aktual lewat fixture `note(...)`. Keluaran: evidence/results/<RUN_TAG>.json (diubah jadi tabel oleh make_report.py)."""
import json
import os
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent))
RESULTS = []
TAG = os.environ.get("RUN_TAG", "adhoc")


@pytest.fixture
def note(request):
    notes = []
    request.node._notes = notes
    return lambda text: notes.append(str(text))


def pytest_runtest_makereport(item, call):
    if call.when == "setup" and call.excinfo is not None and call.excinfo.errisinstance(pytest.skip.Exception):
        outcome, detail = "TIDAK DIJALANKAN", str(call.excinfo.value.msg if hasattr(call.excinfo.value, "msg") else call.excinfo.value)
    elif call.when != "call" and not (call.when == "setup" and call.excinfo):
        return
    elif call.excinfo is None:
        outcome, detail = "PASS", ""
    elif call.excinfo.errisinstance(pytest.skip.Exception):
        outcome, detail = "TIDAK DIJALANKAN", str(call.excinfo.value)
    else:
        outcome, detail = "FAIL", str(call.excinfo.value)[:1500]
    doc = (item.function.__doc__ or "").strip().splitlines()
    parts = [p.strip() for p in (doc[0] if doc else "").split("|")]
    while len(parts) < 4:
        parts.append("")
    RESULTS.append({"id": parts[0] or item.name, "skenario": parts[1], "input": parts[2], "diharapkan": parts[3],
                    "status": outcome, "aktual": " ; ".join(getattr(item, "_notes", [])), "detail": detail,
                    "durasi_s": round(call.duration, 2), "node": item.nodeid})


def pytest_sessionfinish(session):
    out = Path(__file__).resolve().parent / "evidence" / "results"
    out.mkdir(parents=True, exist_ok=True)
    (out / f"{TAG}.json").write_text(json.dumps(RESULTS, indent=2, ensure_ascii=False))
