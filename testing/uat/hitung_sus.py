"""Menghitung skor SUS dari rekap.csv (satu baris per responden, nilai 1-5). Jalankan: python testing/uat/hitung_sus.py"""
import csv
from pathlib import Path


def skor(jawaban):
    assert len(jawaban) == 10 and all(1 <= v <= 5 for v in jawaban), f"perlu 10 nilai 1-5: {jawaban}"
    # butir ganjil: nilai-1; butir genap: 5-nilai; jumlah x 2,5
    return sum(v - 1 if i % 2 == 0 else 5 - v for i, v in enumerate(jawaban)) * 2.5


assert skor([5, 1] * 5) == 100 and skor([1, 5] * 5) == 0 and skor([3] * 10) == 50

if __name__ == "__main__":
    rows = list(csv.DictReader(open(Path(__file__).with_name("rekap.csv"))))
    if not rows:
        print("rekap.csv belum berisi responden; tidak ada skor yang dihitung.")
    else:
        hasil = {r["responden"]: skor([int(r[f"q{i}"]) for i in range(1, 11)]) for r in rows}
        for k, v in hasil.items():
            print(k, v)
        print(f"rata-rata {sum(hasil.values()) / len(hasil):.1f} dari {len(hasil)} responden")
