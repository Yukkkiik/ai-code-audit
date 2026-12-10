"""Profil P1 (batas bawaan): INT-03. Dijalankan setelah INT-09 (memakai baris kuota AI user itu)."""
import json
import re
from datetime import datetime, timedelta

from harness import ROOT, WIB, clear_audit_limits, mysql, post_zip, redis_keys, wait_final
from int_common import DATA, redis, save


def test_int_03(note):
    """INT-03 | Rate limit dan kuota tersimpan | P1: satu audit guest, lalu periksa Redis DB 6 dan ai_usage_logs | key audit-submit dengan TTL ~ sisa hari, tanpa IP mentah; kuota AI di tabel ai_usage_logs"""
    cleared = clear_audit_limits()
    r = post_zip("FX-NOJS.zip")
    assert r.status_code == 202, r.text[:200]
    wait_final(r.json()["data"]["audit"]["id"], token=r.json()["data"]["guest_token"])
    keys = redis_keys("*audit-submit*", 6)
    ttl = {k: int(redis(6, "ttl", k)) for k in keys}
    values = {k: redis(6, "get", k) for k in keys}
    now = datetime.now(WIB)
    to_midnight = int((datetime.combine(now.date() + timedelta(days=1), datetime.min.time(), WIB) - now).total_seconds())
    raw_ip = [k for k in redis_keys("*", 6) if "127.0.0.1" in k or "::1" in k]
    if (ROOT / "evidence" / "data" / "ai-report-real-2.json").exists():  # INT-09 tidak diulang: bagian kuota dari bukti tersimpan
        arsip = json.loads((ROOT / "arsip-sebelum-perbaikan/evidence/data/int/INT-03.json").read_text())
        quota, asal = arsip["ai_usage_logs_user_INT09"], " [bagian kuota: bukti tersimpan Fase 4, tidak diulang]"
    else:
        uid = json.loads((DATA / "INT-09.json").read_text())["user_id"]
        quota, asal = mysql(f"select usage_date,request_count,success_count,failed_count from ai_usage_logs where user_id={uid}"), ""
    save("INT-03", {"key_dibersihkan": cleared, "ttl": ttl, "nilai": values, "detik_ke_00_00_WIB": to_midnight, "key_memuat_ip": raw_ip, "ai_usage_logs_user_INT09": quota})
    main = [k for k in keys if not k.endswith(":timer")]
    note(f"key DB6={keys}; TTL={list(ttl.values())} dtk, sisa hari WIB={to_midnight} dtk; nilai hitungan={[values[k] for k in main]}; key memuat IP mentah={raw_ip or 'tidak ada'}; ai_usage_logs user INT-09 (tanggal,request,success,failed)={quota!r}{asal}")
    assert len(main) == 1 and re.search(r"audit-submit:guest:[0-9a-f]{64}:", main[0]) and values[main[0]] == "1"
    assert all(abs(t - to_midnight) < 120 for t in ttl.values()) and not raw_ip and quota.endswith("1\t1\t0")
