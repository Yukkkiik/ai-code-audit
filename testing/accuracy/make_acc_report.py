"""Menyusun results/accuracy.md dari evidence/accuracy/*.json dan evidence/data/ai-report-real-*.json.
Alasan pola terlewat dan penilaian ACC-03 ditulis tangan di bawah, berdasarkan pembacaan aturan platform dan isi jawaban."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
EV = ROOT / "evidence"
load = lambda p: json.loads(p.read_text())
a1, a1b, a2 = (load(EV / "accuracy" / f"{n}.json") for n in ("ACC-01", "ACC-01b", "ACC-02"))

ALASAN = {
    "P04": "Tidak ada aturan SQL injection di 7 aturan Semgrep platform maupun di eslint-plugin-security.",
    "P05": "Tidak ada aturan secret/kredensial hardcoded.",
    "P08": "Tidak ada aturan untuk Math.random(); detect-pseudoRandomBytes hanya memeriksa crypto.pseudoRandomBytes.",
    "P11": "Tidak ada aturan SSRF (fetch dengan URL dari input).",
    "P12": "Tidak ada aturan open redirect.",
    "P13": "Tidak ada aturan atribut cookie.",
    "P14": "Tidak ada aturan prototype pollution; aturan terdekat (security/detect-object-injection) sengaja dimatikan di config platform karena banyak false positive (belum diuji apakah akan menangkap baris ini).",
    "P16": "Tidak ada aturan CORS.",
    "P18": "Tidak ada aturan secret JWT statis.",
    "P19": "Cacat logika otorisasi; tidak dapat ditemukan pemindai berbasis pola (sengaja ditanam sebagai contoh).",
    "P20": "detect-possible-timing-attacks aktif, tetapi hanya memeriksa perbandingan di dalam `if` dengan nama variabel tertentu (password, secret, token, hash, dst.); di sini `return given === expected`.",
}

pola = a1["pola"]
n, hit = len(pola), sum(p["terdeteksi"] for p in pola)
assert {p["id"] for p in pola if not p["terdeteksi"]} == set(ALASAN), "daftar terlewat berubah; perbarui ALASAN"

CAT = {"A01": "Broken Access Control", "A02": "Cryptographic Failures", "A03": "Injection (termasuk XSS)", "A05": "Security Misconfiguration",
       "A07": "Identification & Authentication Failures", "A08": "Software & Data Integrity", "A10": "SSRF"}
cat_rows = ["| Kategori OWASP | Ditanam | Terdeteksi | Terlewat |", "|---|---|---|---|"]
for code, name in CAT.items():
    g = [p for p in pola if p["owasp"].startswith(code)]
    cat_rows.append(f"| {code} {name} | {len(g)} | {sum(p['terdeteksi'] for p in g)} ({', '.join(p['id'] for p in g if p['terdeteksi']) or '-'}) | {', '.join(p['id'] for p in g if not p['terdeteksi']) or '-'} |")
assert sum(len([p for p in pola if p["owasp"].startswith(c)]) for c in CAT) == n

rows = ["| ID | Pola ditanam | Lokasi | Hasil | Temuan sistem / alasan terlewat |", "|---|---|---|---|---|"]
for p in pola:
    rows.append(f"| {p['id']} | {p['description']} | `{p['file']}:{p['line']}` | {'Terdeteksi' if p['terdeteksi'] else 'Terlewat'} | {', '.join('`'+t+'`' for t in p['temuan']) or ALASAN[p['id']]} |")

sca_rows = ["| Fixture | Paket@versi | ID dari sistem | ID dari OSV.dev langsung | Sama | Selisih |", "|---|---|---|---|---|---|"]
tot_ref = tot_same = tot_extra = 0
for fx, d in a2.items():
    for r in d["paket"]:
        tot_ref += len(r["osv_langsung"]); tot_same += r["sama"]; tot_extra += len(r["hanya_sistem"])
        sca_rows.append(f"| {fx} | {r['paket']} | {len(r['sistem'])} | {len(r['osv_langsung'])} | {r['sama']} | {', '.join(r['hanya_sistem'] + r['hanya_osv']) or '-'} |")
times = "; ".join(f"{fx}: audit selesai {d['audit_selesai']}, kueri langsung {d['kueri_langsung']}" for fx, d in a2.items())

# ACC-03: penilaian tangan per sampel
NILAI = {
    1: ("FX-COMBO (SAST + SCA)", "Ya", "Ya", "Tidak ditemukan"),
    2: ("FX-CODE (SAST + 1 advisori)", "Ya", "Ya", "Tidak ditemukan"),
    3: ("FX-COMBO (SAST + SCA)", "Ya", "Ya", "**Ada:** ringkasan SCA menyebut \"6 paket\", data memuat 5 paket"),
    4: ("FX-VULN-V3 (SCA saja)", "Ya", "Ya", "Tidak ditemukan; daftar SAST kosong dinyatakan bukan jaminan"),
    5: ("FX-TRAP (SAST, tanpa dependensi)", "-", "-", "Tidak ada keluaran: ditolak validator (`missing_field:sca`), HTTP 502"),
}
ai_rows = ["| Sampel | Fixture | HTTP | Latensi (dtk) | Relevan dengan temuan? | `refs` valid? | Klaim tidak didukung data |", "|---|---|---|---|---|---|---|"]
for i, (fx, rel, ref, claim) in NILAI.items():
    d = load(EV / "data" / f"ai-report-real-{i}.json")
    ai_rows.append(f"| S{i} | {fx} | {d['http']} | {d['latency_s']} | {rel} | {ref} | {claim} |")

md = f"""# Hasil Evaluasi Deteksi (Fase 6)

Disusun `testing/accuracy/make_acc_report.py`. Bukti: `testing/evidence/accuracy/`, `testing/evidence/data/ai-report-real-*.json`.
Semua angka berlaku **pada fixture uji** dan tidak menggambarkan akurasi pada proyek umum.

## ACC-01 — Tingkat deteksi SAST pada FX-CODE

**{hit} dari {n} pola terdeteksi = {100 * hit / n:.0f}%.** Target indikatif ≥ 80% **tidak tercapai**. Aturan dan target tidak diubah.
Temuan di luar pola tertanam (potensi false positive): **{len(a1['temuan_tambahan'])}** dari {len(a1['semua_temuan'])} temuan. Dijalankan {a1['waktu']}.

Pencocokan: file sama dan baris tertanam berada dalam rentang baris temuan.

### Per kategori

{chr(10).join(cat_rows)}

### Per pola

{chr(10).join(rows)}

## ACC-01b — Proyek bersih (FX-CLEAN)

Temuan: **{len(a1b['temuan'])}** (diharapkan 0), status audit `{a1b['status']}`, Semgrep dan ESLint `completed`. Dijalankan {a1b['waktu']}. Nol temuan bukan bukti bahwa kode bebas kerentanan.

## ACC-02 — Kesesuaian pipeline SCA terhadap sumber OSV.dev

Ini menguji apakah pipeline meneruskan data OSV.dev dengan utuh, **bukan** menguji kebenaran OSV. Pembanding: `POST https://api.osv.dev/v1/query` per paket (endpoint berbeda dari `querybatch` yang dipakai aplikasi).

**Kesesuaian ID: {tot_same}/{tot_ref} = {100 * tot_same / tot_ref:.0f}%**, ID tambahan di sistem: {tot_extra}. Target 100% {'**tercapai**' if tot_same == tot_ref and not tot_extra else '**tidak tercapai**'}.
Waktu kueri: {times}.

{chr(10).join(sca_rows)}

## ACC-03 — Kualitas rekomendasi AI (kualitatif, terbatas)

Model `deepseek/deepseek-v4.1-flash:free`. 5 sampel (seluruh anggaran LLM nyata), 4 menghasilkan jawaban.
**Penilai: asisten AI (Claude) yang membantu pengujian, bukan ahli manusia.** Perlu diperiksa ulang oleh penguji: [ISI MANUAL].

{chr(10).join(ai_rows)}

Catatan:
- `refs` diperiksa terhadap `scan_findings.id` dan `osv_id` audit terkait di DB; semua rujukan pada S1–S4 ditemukan.
- Saran tindakan yang dibaca masuk akal untuk temuan yang dirujuk (mis. ganti `eval` dengan pemetaan, `execFile` tanpa shell, aktifkan verifikasi TLS). Tidak diuji dengan menerapkannya.
- Keluaran tidak memuat kode patch (sesuai desain), sehingga validitas sintaks patch tidak dinilai.
- Versi perbaikan yang disebut dibatasi validator pada data yang dikirim ke prompt; kebenaran versi itu terhadap registry tidak diperiksa ulang.
- Hitungan jumlah (mis. jumlah paket) tidak diperiksa validator, sehingga kesalahan seperti S3 dapat lolos ke pengguna.
"""
(ROOT / "results" / "accuracy.md").write_text(md)
print(f"ACC-01 {hit}/{n}; ACC-02 {tot_same}/{tot_ref}")
