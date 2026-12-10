"""Menyusun results/load.md dan grafik PNG (SVG dirender Chrome headless) dari evidence/load/summary.json."""
import json
from pathlib import Path

from selenium import webdriver
from selenium.webdriver.common.by import By

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "evidence" / "load"
D = json.loads((OUT / "summary.json").read_text())
S = {s["nama"]: s for s in D["tahap"]}
READ = ["LOAD-01", "LOAD-02", "LOAD-03", "LOAD-05-50vu", "LOAD-05-75vu"]
BLUE, ORANGE, AQUA = "#2a78d6", "#eb6834", "#1baf7a"


def row(s, name="Aggregated"):
    return next((r for r in S[s]["stats"] if r["Name"] == name), None)


def chart(file, title, subtitle, series, xlabel, bars=False):
    """series = [(nama, warna, [(x, y), ...])]"""
    W, H, L, R, T, B = 900, 460, 64, 150, 78, 56
    xs = [x for _, _, p in series for x, _ in p]
    top = max(y for _, _, p in series for _, y in p) or 1
    step = next(m * 10 ** e for e in range(-1, 6) for m in (1, 2, 5) if m * 10 ** e * 4 >= top * 1.08)
    ymax = step * 4
    x0, x1 = min(xs), max(xs)
    if bars:
        x0, x1 = 0, x1 + 8
    px = lambda x: L + (x - x0) / ((x1 - x0) or 1) * (W - L - R)
    py = lambda y: T + (1 - y / ymax) * (H - T - B)
    g = [f'<text x="{L}" y="30" font-size="18" font-weight="600">{title}</text><text x="{L}" y="52" font-size="13" fill="#52514e">{subtitle}</text>']
    for i in range(5):
        v = step * i
        g.append(f'<line x1="{L}" x2="{W - R}" y1="{py(v)}" y2="{py(v)}" stroke="#e1e0d9"/><text x="{L - 8}" y="{py(v) + 4}" font-size="12" text-anchor="end" fill="#898781">{v:g}</text>')
    ticks = sorted(set(xs)) if len(set(xs)) <= 8 else [x0 + (x1 - x0) * i / 6 for i in range(7)]
    for x in ticks:
        g.append(f'<text x="{px(x)}" y="{H - B + 20}" font-size="12" text-anchor="middle" fill="#898781">{x:.0f}</text>')
    g.append(f'<text x="{(L + W - R) / 2}" y="{H - 12}" font-size="13" text-anchor="middle" fill="#52514e">{xlabel}</text>')
    ends = []
    for name, color, pts in series:
        if bars:
            for x, y in pts:
                g.append(f'<rect x="{px(x) - 18}" y="{py(y)}" width="36" height="{py(0) - py(y)}" rx="4" fill="{color}"/><text x="{px(x)}" y="{py(y) - 6}" font-size="12" text-anchor="middle">{y:g}</text>')
            continue
        g.append(f'<polyline fill="none" stroke="{color}" stroke-width="2" points="{" ".join(f"{px(x)},{py(y)}" for x, y in pts)}"/>')
        if len(pts) <= 8:
            for x, y in pts:
                g.append(f'<circle cx="{px(x)}" cy="{py(y)}" r="4" fill="{color}"/><text x="{px(x)}" y="{py(y) - 9}" font-size="12" text-anchor="middle">{y:g}</text>')
        ends.append((name, color))
    if len(ends) > 1:
        for i, (name, color) in enumerate(ends):
            g.append(f'<rect x="{W - R + 14}" y="{T + i * 22}" width="12" height="12" rx="2" fill="{color}"/><text x="{W - R + 32}" y="{T + 10 + i * 22}" font-size="12">{name}</text>')
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" font-family="system-ui,sans-serif" fill="#0b0b0b"><rect width="100%" height="100%" fill="#fff"/>{"".join(g)}</svg>'
    page = OUT / f"{file}.html"
    page.write_text(f'<!doctype html><meta charset="utf-8"><body style="margin:0">{svg}')
    d.get(page.as_uri())
    d.find_element(By.TAG_NAME, "svg").screenshot(str(OUT / f"{file}.png"))
    page.unlink()


o = webdriver.ChromeOptions()
o.add_argument("--headless=new")
o.add_argument("--window-size=1000,700")
d = webdriver.Chrome(options=o)
try:
    chart("grafik-p95", "p95 waktu respons endpoint baca (ms)", "LOAD-01/02/03/05, profil P3. Batas lulus: 500 ms (baca), 200 ms (/health)",
          [("Semua baca", BLUE, [(S[n]["vu"], int(row(n)["95%"])) for n in READ]), ("/health", ORANGE, [(S[n]["vu"], int(row(n, "GET /health")["95%"])) for n in READ])], "Pengguna virtual")
    chart("grafik-rps", "Throughput (request per detik)", "Endpoint baca, jeda pengguna 1-3 dtk",
          [("RPS", BLUE, [(S[n]["vu"], round(float(row(n)["Requests/s"]), 1)) for n in READ])], "Pengguna virtual", bars=True)
    chart("grafik-antrean", "Panjang antrean saat unggah + baca (LOAD-04)", "Satu queue worker, ZIP FX-CLEAN; sampel Redis tiap 2 dtk",
          [(f"{S[n]['vu']} pengguna", c, S[n]["antrean_sampel"]) for n, c in (("LOAD-04-5vu", BLUE), ("LOAD-04-10vu", ORANGE), ("LOAD-04-25vu", AQUA))], "Detik sejak tahap dimulai")
finally:
    d.quit()


def table(names):
    out = ["| Tahap | VU | Request | RPS | Rata-rata | Median | p95 | p99 | 5xx/timeout | p95 /health | p95 POST /audits |", "|---|---|---|---|---|---|---|---|---|---|---|"]
    for n in names:
        a, h, p = row(n), row(n, "GET /health"), row(n, "POST /audits")
        out.append(f"| {n} | {S[n]['vu']} | {a['Request Count']} | {float(a['Requests/s']):.2f} | {float(a['Average Response Time']):.0f} | {a['Median Response Time']} | {a['95%']} | {a['99%']} | {S[n]['fail_pct']:.2f}% | {h['95%'] if h else '-'} | {p['95%'] if p else '-'} |")
    return "\n".join(out)


mix = ["LOAD-04-5vu", "LOAD-04-10vu", "LOAD-04-25vu"]
scan_rows = ["| Tahap | Audit dibuat | Selesai | Antre→selesai rata-rata / p95 / maks (dtk) | Pemrosesan rata-rata / maks (dtk) | Antrean maks | Waktu menghabiskan sisa antrean (dtk) |", "|---|---|---|---|---|---|---|"]
for n in mix:
    s, c = S[n], S[n]["scan"]
    q, p = c["antre_sampai_selesai_dtk"], c["pemrosesan_dtk"]
    scan_rows.append(f"| {n} | {c['jumlah']} | {c['status'].get('completed', 0)} | {q['rata2']} / {q['p95']} / {q['maks']} | {p['rata2']} / {p['maks']} | {s['antrean_maks']} | {s['waktu_habiskan_antrean_dtk']} |")

reads_p95 = {n: max(int(r["95%"]) for r in S[n]["stats"] if r["Name"].startswith("GET /audits")) for n in READ[:3]}
health_p95 = max(int(row(n, "GET /health")["95%"]) for n in READ[:3])
post_p95 = max(int(row(n, "POST /audits")["95%"]) for n in mix)
base = D["baseline_scan_tanpa_antrean"]
ok = lambda b: "**Tercapai**" if b else "**TIDAK tercapai**"
criteria = ["| Kriteria (dikunci, `01-test-plan.md` §6) | Hasil | Status |", "|---|---|---|",
            f"| Failure 5xx+timeout = 0% pada 5 dan 10 VU | {S['LOAD-01']['fail_pct']}% dan {S['LOAD-02']['fail_pct']}% | {ok(S['LOAD-01']['fail_pct'] == 0 and S['LOAD-02']['fail_pct'] == 0)} |",
            f"| Failure < 1% pada 25 VU | {S['LOAD-03']['fail_pct']}% | {ok(S['LOAD-03']['fail_pct'] < 1)} |",
            f"| p95 endpoint baca < 500 ms | tertinggi {max(reads_p95.values())} ms (LOAD-01–03) | {ok(max(reads_p95.values()) < 500)} |",
            f"| p95 /health < 200 ms | tertinggi {health_p95} ms | {ok(health_p95 < 200)} |",
            f"| p95 POST /audits ZIP ≤ 1 MB < 2.000 ms | tertinggi {post_p95} ms (LOAD-04) | {ok(post_p95 < 2000)} |",
            f"| Scan fixture kecil, satu worker, tanpa antrean < 60 dtk | maks {base['antre_sampai_selesai_dtk']['maks']} dtk dari {base['jumlah']} audit | {ok(base['antre_sampai_selesai_dtk']['maks'] < 60)} |"]

l7 = {r["Name"]: int(r["Request Count"]) for r in S["LOAD-07"]["stats"]}
s25 = S["LOAD-04-25vu"]
rate_in = s25["scan"]["jumlah"] / s25["detik"]
rate_out = s25["scan"]["jumlah"] / (s25["detik"] + s25["waktu_habiskan_antrean_dtk"])

L6 = json.loads((OUT / "load06.json").read_text())
w = lambda k, key: sum(r[key] for r in L6["putaran"] if r["worker"] == k) / 3
l6_rows = ["| Putaran | Worker | Waktu selesai rata-rata (dtk) | Maksimum (dtk) | Selesai |", "|---|---|---|---|---|"]
l6_rows += [f"| {r['putaran']} | {r['worker']} | {r['rata2_dtk']} | {r['maks_dtk']} | {r['completed']}/10 |" for r in L6["putaran"]]
l6_rows += [f"| **Rata-rata 3 putaran** | **{k}** | **{w(k, 'rata2_dtk'):.2f}** | **{w(k, 'maks_dtk'):.2f}** | |" for k in (1, 2)]
l6_gain = 100 * (1 - w(2, "rata2_dtk") / w(1, "rata2_dtk"))

rps75, avg75 = float(row("LOAD-05-75vu")["Requests/s"]), float(row("LOAD-05-75vu")["Average Response Time"])

md = f"""# Hasil Pengujian Kinerja Dasar (Fase 5, Locust)

Dijalankan {D['mulai']} sampai {D['selesai']}. Disusun `testing/load/make_load_report.py` dari `testing/evidence/load/summary.json`. Laporan HTML/CSV per tahap ada di `testing/evidence/load/`.

**Hasil berlaku hanya untuk skenario uji ini (satu mesin, layanan eksternal ditiru, `APP_DEBUG=true`) dan bukan kapasitas production.**

## Lingkungan dan batasan

- Mesin: Apple M4 (10 core), RAM 16 GB, macOS 15.5 (24F74). Locust, server, worker, MySQL, dan Redis berjalan di **mesin yang sama**.
- Server: `php -S` dengan 4 proses (`PHP_CLI_SERVER_WORKERS=4`), satu queue worker. `APP_DEBUG=true`. Bukan konfigurasi production.
- **Ditiru (P3):** OSV.dev (selalu 0 advisori) dan LLM (tidak dipanggil). `APP_ENV=testing`, batas rate dinaikkan, CSRF dilewati Laravel. LOAD-07 memakai P1 (batas bawaan); dua audit yang diterima memanggil OSV.dev asli.
- Fixture: `FX-CLEAN` (proyek npm kecil). Jeda tiap pengguna virtual 1–3 dtk. Tiap tahap 2 menit.
- Bobot baca: status 4, health 2, findings 2, metrics 1, dependencies 1, vulnerabilities 1. LOAD-04 menambah unggah dengan bobot 1 (±8% request).
- Angka waktu dalam milidetik. Waktu scan dihitung dari kolom DB beresolusi 1 detik.
- Hasil menggambarkan mesin ini, bukan kapasitas production.

## Kriteria lulus

{chr(10).join(criteria)}

## Endpoint baca (LOAD-01, 02, 03) dan stress ringan (LOAD-05)

{table(READ[:3] + ["LOAD-05-25vu", "LOAD-05-50vu", "LOAD-05-75vu"])}

LOAD-05 hanya memakai endpoint baca. Sampai 75 VU tidak ada 5xx maupun timeout, sehingga **titik mulai gagal tidak tercapai** dan aturan berhenti (5xx > 5%) tidak terpicu. Kapasitas maksimum tidak diketahui.

![p95](../evidence/load/grafik-p95.png)
![RPS](../evidence/load/grafik-rps.png)

## Campuran baca + unggah (LOAD-04)

{table(mix)}

{chr(10).join(scan_rows)}

![antrean](../evidence/load/grafik-antrean.png)

## Batas bawaan dari satu IP (LOAD-07)

| Jenis respons POST /audits | Jumlah |
|---|---|
| 202 diterima | {l7.get('POST /audits', 0)} |
| 429 batas harian (diharapkan) | {l7.get('POST /audits [429 batas harian, diharapkan]', 0)} |
| 429 batas per menit 120 (diharapkan) | {l7.get('POST /audits [429 batas per menit, diharapkan]', 0)} |
| 5xx / timeout (kegagalan) | {S['LOAD-07']['kegagalan'] and sum(int(f['Occurrences']) for f in S['LOAD-07']['kegagalan']) or 0} |

Batas harian guest adalah 2; **{l7.get('POST /audits', 0)} audit diterima** (sesudah perbaikan BUG-02). Sebelum perbaikan diterima 3 (`arsip-sebelum-perbaikan/results/load.md`).

## Satu worker vs dua worker (LOAD-06)

Profil P3, {L6['mulai']} sampai {L6['selesai']}. 10 audit `FX-CLEAN` dikirim berurutan tanpa menunggu yang sebelumnya selesai. Waktu dihitung di sisi klien dari kirim sampai status final (polling 0,1 dtk). Diulang 3 putaran berselang-seling.

{chr(10).join(l6_rows)}

Dua worker memangkas waktu selesai rata-rata sekitar {l6_gain:.0f}% pada skenario ini.

## Analisis

1. **Endpoint baca ringan pada beban ini.** p95 tetap puluhan milidetik dari 5 sampai 75 VU, RPS naik sebanding jumlah pengguna. Pada 75 VU: {rps75:.0f} request/detik x rata-rata {avg75:.0f} ms = rata-rata sekitar {rps75 * avg75 / 1000:.1f} proses PHP sibuk dari 4, jadi server belum jenuh.
2. p95 sedikit **turun** saat beban naik. Penyebabnya tidak diselidiki (dugaan: efek pemanasan proses/CPU), sehingga tidak diklaim sebagai peningkatan kinerja.
3. **Bottleneck: satu queue worker.** Pada 25 VU unggahan masuk ±{rate_in:.2f}/dtk, sedangkan worker hanya menyelesaikan ±{rate_out:.2f}/dtk (±{s25['scan']['pemrosesan_dtk']['rata2']} dtk per audit). Antrean mencapai {s25['antrean_maks']} dan waktu antre→selesai naik sampai {s25['scan']['antre_sampai_selesai_dtk']['maks']} dtk. Request HTTP tetap cepat karena pemindaian berjalan di latar belakang (NFR-05).
4. Semua audit akhirnya `completed`; tidak ada job hilang.

## Saran realistis

- Jalankan 2 atau lebih queue worker (mis. lewat Supervisor) bila unggahan melebihi ±1 per {s25['scan']['pemrosesan_dtk']['rata2']} detik secara terus-menerus. Pada LOAD-06 (10 audit) dua worker lebih cepat; pengaruh lebih dari dua worker tidak diukur.
- Tampilkan posisi/keterangan antrean di UI agar pengguna tahu audit sedang menunggu.
- Untuk production: web server dengan PHP-FPM dan `APP_DEBUG=false`, lalu ukur ulang.

## Tidak diuji

Lebih dari dua worker, beban dengan repositori besar, beban LLM/OSV nyata, dan durasi panjang (soak).
"""
(ROOT / "results" / "load.md").write_text(md)
print("load.md ditulis")
