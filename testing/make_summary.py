"""Menyusun results/summary.md (rekap + traceability FR -> TC -> status) dan results/Lampiran-4.2.md (daftar lengkap).
Status FUN/UI/API/INT dibaca dari tabel hasil; LOAD, ACC, UAT, REG dinilai di bawah dari laporan masing-masing."""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
RES = ROOT / "results"
status, table = {}, {}
for name in ("functional", "api", "integration"):
    for line in (RES / f"{name}.md").read_text().splitlines():
        c = re.split(r"(?<!\\) \| ", line.strip().strip("|").strip())
        m = re.match(r"(FUN|UI|API|INT)-([0-9a-z/]+)$", c[0])
        if m and len(c) >= 6:
            for part in m[2].split("/"):
                status[f"{m[1]}-{part}"] = c[-1].strip("* ")
            table.setdefault(m[1], []).append((c[0], c[1], c[3], c[-1].strip("* "), "Tidak diulang" in c[-2]))
manual = {"REG-01": "PASS", "REG-02": "PASS", "LOAD-01": "PASS", "LOAD-02": "PASS", "LOAD-03": "PASS", "LOAD-04": "PASS",
          "LOAD-05": "DILAPORKAN", "LOAD-06": "DILAPORKAN", "LOAD-07": "PASS", "ACC-01": "TARGET TIDAK TERCAPAI", "ACC-01b": "PASS",
          "ACC-02": "PASS", "ACC-03": "DILAPORKAN", "UAT-01": "INSTRUMEN SAJA"}
status.update(manual)

prio = (ROOT / "02-test-priorities.md").read_text()
universe = {}
for grp in ("REG", "FUN", "API", "INT", "LOAD", "UI", "ACC", "UAT"):
    sec = prio.split(f"## {grp}\n")[1].split("\n## ")[0]
    universe[grp] = [i for l in re.findall(r"- (?:Inti|Opsional) \(\d+\): (.*)", sec) if l.strip() != "-" for i in l.split(", ")]
KINDS = ["PASS", "FAIL", "TARGET TIDAK TERCAPAI", "DILAPORKAN", "INSTRUMEN SAJA", "TIDAK DIJALANKAN"]
rows = ["| Jenis | Total rencana | PASS | FAIL | Target tidak tercapai | Dilaporkan (tanpa ambang) | Instrumen saja | Tidak dijalankan |", "|---|---|---|---|---|---|---|---|"]
total = [0] * 7
for grp, ids in universe.items():
    n = [len(ids)] + [sum(status.get(i, "TIDAK DIJALANKAN") == k for i in ids) for k in KINDS]
    assert sum(n[1:]) == n[0], (grp, n)
    total = [a + b for a, b in zip(total, n)]
    rows.append(f"| {grp} | " + " | ".join(map(str, n)) + " |")
rows.append("| **Jumlah** | " + " | ".join(f"**{x}**" for x in total) + " |")
reused = sorted(i for g in table.values() for r in g if r[4] for i in [r[0]])


def expand(text):
    out = []
    for tok in re.findall(r"((?:FUN|API|INT|LOAD|UI|ACC|REG|UAT)-)(\d+[a-z]?)(?:[–/](\d+))?", text):
        pre, a, b = tok
        if not b:
            out.append(pre + a)
        elif "/" in text[text.find(pre + a):text.find(pre + a) + len(pre + a) + 1]:
            out += [pre + a, f"{pre}{b}"]
        else:
            out += [f"{pre}{i:0{len(a)}d}" for i in range(int(a), int(b) + 1)]
    return out


plan = (ROOT / "01-test-plan.md").read_text().split("## 4. Traceability matrix")[1].split("## 5.")[0]
trace = ["| Kebutuhan | Test case lulus | Gagal / target tidak tercapai | Dilaporkan | Tidak dijalankan |", "|---|---|---|---|---|"]
for line in plan.splitlines():
    c = [x.strip() for x in line.strip().strip("|").split("|")]
    if len(c) < 3 or not re.match(r"(FR|NFR)-|Regresi|UAT", c[0]):
        continue
    ids = [i for i in expand(c[2]) if any(i in v for v in universe.values())]
    pick = lambda *k: ", ".join(i for i in ids if status.get(i, "TIDAK DIJALANKAN") in k) or "-"
    trace.append(f"| {c[0]} | {pick('PASS')} | {pick('FAIL', 'TARGET TIDAK TERCAPAI')} | {pick('DILAPORKAN', 'INSTRUMEN SAJA')} | {pick('TIDAK DIJALANKAN')} |")

(RES / "summary.md").write_text(f"""# Rekap Pengujian (Fase 7, run bersih sesudah perbaikan BUG-01 dan BUG-02)

Disusun `testing/make_summary.py`. Tanggal run: 2026-12-10. Bukti sebelum perbaikan: `testing/arsip-sebelum-perbaikan/`.

## Per jenis pengujian

{chr(10).join(rows)}

Tidak diulang pada run bersih karena memanggil LLM nyata (memakai bukti tersimpan): {', '.join(reused)}; ACC-03 memakai 5 bukti tersimpan. Bagian kuota INT-03 juga memakai bukti tersimpan.

Suite bawaan (bukan test case baru): `php artisan test` 1218 tes, 1217 lulus, 1 dilewati (termasuk 1 tes baru untuk BUG-01); `npm test` 58 lulus.

## Traceability (FR/NFR -> test case -> status)

{chr(10).join(trace)}
""")

names = {"FUN": "Fungsional", "UI": "Antarmuka (Selenium)", "API": "API", "INT": "Integrasi"}
out = ["# Lampiran Subbab 4.2 — Daftar Lengkap Test Case", "", "Status dari run bersih 2026-12-10. Hasil aktual per kasus: `testing/results/{functional,api,integration}.md`. `*` = bukti tersimpan (tidak diulang)."]
for g, title in names.items():
    out += ["", f"## {title}", "", "| ID | Skenario | Hasil diharapkan | Status |", "|---|---|---|---|"]
    out += [f"| {r[0]} | {r[1]} | {r[2]} | {r[3]}{'*' if r[4] else ''} |" for r in table[g]]
out += ["", "## Regresi, kinerja, evaluasi, UAT", "", "| ID | Status | Rincian |", "|---|---|---|"]
src = {"REG": "evidence/regression/", "LOAD": "results/load.md", "ACC": "results/accuracy.md", "UAT": "uat/"}
out += [f"| {i} | {s} | `testing/{src[i.split('-')[0]]}` |" for i, s in manual.items()]
out += ["", "## Tidak dijalankan (prioritas Opsional)", "", ", ".join(i for v in universe.values() for i in v if i not in status) + "."]
(RES / "Lampiran-4.2.md").write_text("\n".join(out) + "\n")
print("\n".join(rows))
