"""Profil P1 (batas bawaan: guest 2 audit/hari). FR-01."""
from harness import audit_count, clear_audit_limits, post_zip, req


def test_fun_41(note):
    """FUN-41 | Batas guest | P1: 3 audit dari IP yang sama (key batas harian dibersihkan dulu) | ke-1 dan ke-2 202; ke-3 429 RATE_LIMITED + Retry-After; tidak ada audit/job baru"""
    cleared = clear_audit_limits()
    codes, before = [], audit_count()
    r3 = None
    for i in range(3):
        r = post_zip("FX-NOJS.zip")
        codes.append(r.status_code)
        r3 = r
    after = audit_count()
    j = r3.json()
    note(f"key batas dibersihkan: {cleared}; kode={codes}; ke-3: {j['error']['code']} Retry-After={r3.headers.get('Retry-After')} X-RateLimit-Limit={r3.headers.get('X-RateLimit-Limit')}; audit di DB +{after - before}")
    assert codes == [202, 202, 429] and j["error"]["code"] == "RATE_LIMITED"
    assert int(r3.headers["Retry-After"]) > 0 and after - before == 2
