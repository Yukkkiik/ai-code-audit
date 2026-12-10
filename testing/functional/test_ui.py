"""UI Selenium (Chrome headless, `next start` :3000 -> proxy -> backend P2). UI-01, UI-02, UI-05, UI-08 (Inti)."""
import io
import json
import re
import shutil
import time
from urllib.parse import quote
from pathlib import Path

import pytest
from pypdf import PdfReader
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

from harness import ROOT, User, req, scan

FRONT = "http://localhost:3000"
SHOTS = ROOT / "evidence" / "ui"
DL = ROOT / "evidence" / "ui" / "downloads"


def options(download_dir=None):
    o = webdriver.ChromeOptions()
    o.add_argument("--headless=new")
    o.add_argument("--window-size=1440,1000")
    if download_dir:
        o.add_experimental_option("prefs", {"download.default_directory": str(download_dir), "download.prompt_for_download": False})
    return o


@pytest.fixture(scope="module")
def drv():
    SHOTS.mkdir(parents=True, exist_ok=True)
    d = webdriver.Chrome(options=options())
    yield d
    d.quit()


def shot(d, name):
    d.save_screenshot(str(SHOTS / f"{name}.png"))
    return f"evidence/ui/{name}.png"


def wait_text(d, text, timeout=90):
    WebDriverWait(d, timeout).until(lambda x: text in x.find_element(By.TAG_NAME, "body").text)


def body(d):
    return d.find_element(By.TAG_NAME, "body").text


def test_ui_01(note, drv):
    """UI-01 | Halaman utama | buka http://localhost:3000/ | halaman tampil; input ZIP, input URL Git, tombol 'Mulai audit' ada; tidak ada error konsol SEVERE"""
    drv.get(FRONT + "/")
    WebDriverWait(drv, 20).until(EC.presence_of_element_located((By.CSS_SELECTOR, "input[type=file]")))
    url_in = drv.find_element(By.CSS_SELECTOR, "input[type=url]")
    btn = drv.find_element(By.XPATH, "//button[contains(., 'Mulai audit')]")
    all_logs = [l for l in drv.get_log("browser") if l["level"] == "SEVERE"]
    ignored = [l["message"].split(" - ")[0].replace("http://localhost:3000", "") for l in all_logs if "favicon.ico" in l["message"] or "/auth/me" in l["message"]]
    logs = [l for l in all_logs if "favicon.ico" not in l["message"] and "/auth/me" not in l["message"]]
    p = shot(drv, "UI-01-halaman-utama")
    note(f"title={drv.title!r}; input URL placeholder={url_in.get_attribute('placeholder')!r}; tombol 'Mulai audit' disabled={btn.get_attribute('disabled')}; konsol SEVERE fungsional={len(logs)}; diabaikan (bukan cacat fungsi): {ignored} (favicon.ico 404 = temuan kosmetik; /auth/me 401 = perilaku normal untuk tamu); {p}")
    assert drv.title == "AuditKode" and url_in.is_displayed() and btn.is_displayed() and not logs


def test_ui_02(note, drv):
    """UI-02 | Guest unggah ZIP -> progres -> hasil | unggah FX-COMBO.zip lewat form | pindah ke /audits/{id}; status berjalan sampai selesai; angka temuan di layar sama dengan API"""
    drv.get(FRONT + "/")
    WebDriverWait(drv, 20).until(EC.presence_of_element_located((By.CSS_SELECTOR, "input[type=file]")))
    drv.find_element(By.CSS_SELECTOR, "input[type=file]").send_keys(str(ROOT / "fixtures/zips/FX-COMBO.zip"))
    WebDriverWait(drv, 10).until(EC.element_to_be_clickable((By.XPATH, "//button[contains(., 'Mulai audit')]"))).click()
    WebDriverWait(drv, 30).until(EC.url_contains("/audits/"))
    aid = drv.current_url.rstrip("/").split("/audits/")[1].split("/")[0]
    p1 = shot(drv, "UI-02-a-progres")
    wait_text(drv, "SCA: Selesai", 120)
    time.sleep(1)
    p2 = shot(drv, "UI-02-b-ringkasan")
    text = body(drv)
    m = re.search(r"(\d+) temuan \(Semgrep (\d+), ESLint (\d+)\)", text)
    tok = drv.execute_script("return sessionStorage.getItem('auditkode:guest:' + arguments[0])", aid)
    r = req("GET", f"/audits/{aid}/findings", token=tok)
    api = r.json()["meta"]["total"] if r.status_code == 200 else None
    drv.get(f"{FRONT}/audits/{aid}/sast")
    wait_text(drv, "Temuan SAST", 20)
    time.sleep(1.5)
    p3 = shot(drv, "UI-02-c-sast")
    sast_text = body(drv)
    drv.get(f"{FRONT}/audits/{aid}/sca")
    wait_text(drv, "Dependensi", 20)
    time.sleep(2)
    p4 = shot(drv, "UI-02-d-sca")
    note(f"audit {aid}; ringkasan di layar: '{m.group(0) if m else None}'; total temuan API={api}; halaman SAST memuat 'js-eval-injection'={'js-eval-injection' in sast_text}; screenshot: {p1}, {p2}, {p3}, {p4}")
    assert m and api is not None and int(m.group(1)) == api and "js-eval-injection" in sast_text


def test_ui_05(note, drv):
    """UI-05 | Guest melihat hasil | halaman SAST dan SCA audit guest; audit FX-CLEAN (hasil kosong) | tanpa rekomendasi/versi perbaikan; ada ajakan login; hasil kosong tidak ditulis 'aman'/'bersih'"""
    s = scan("FX-COMBO")
    drv.get(FRONT + "/")
    # hasilkan audit guest lewat UI agar token guest ada di browser ini
    drv.find_element(By.CSS_SELECTOR, "input[type=file]").send_keys(str(ROOT / "fixtures/zips/FX-CLEAN.zip"))
    WebDriverWait(drv, 10).until(EC.element_to_be_clickable((By.XPATH, "//button[contains(., 'Mulai audit')]"))).click()
    WebDriverWait(drv, 30).until(EC.url_contains("/audits/"))
    aid = drv.current_url.rstrip("/").split("/audits/")[1].split("/")[0]
    wait_text(drv, "SCA: Selesai", 120)
    out = {}
    for path in ("", "/sast", "/sca"):
        drv.get(f"{FRONT}/audits/{aid}{path}")
        time.sleep(2.5)
        out[path or "/"] = body(drv)
    shot(drv, "UI-05-guest-sast")
    all_text = " ".join(out.values())
    cta = "Login untuk rekomendasi perbaikan" in out["/sast"]
    banned = [w for w in ("Versi perbaikan", "fixed_version", "Perbarui ke", "Upgrade ke") if w in all_text]
    stripped = re.sub(r"bukan (berarti|jaminan)[^.\n]*", "", all_text.lower())  # kalimat negasi ('hasil kosong bukan berarti aman') bukan klaim aman
    lowered = re.findall(r"\b(aman|bersih)\b", stripped)
    note(f"audit {aid}: ajakan login di halaman SAST={cta}; teks versi perbaikan={banned or 'tidak ada'}; klaim 'aman'/'bersih' (kalimat negasi 'bukan berarti aman' dikecualikan)={lowered or 'tidak ada'}; cuplikan hasil kosong: {[l for l in out['/sast'].splitlines() if 'jaminan' in l or 'tidak ada' in l.lower()][:2]}; screenshot evidence/ui/UI-05-guest-sast.png")
    assert cta and not banned and not lowered


def test_ui_08(note):
    """UI-08 | Ekspor PDF dan JSON | user uji (cookie sesi) membuka audit miliknya -> Ekspor -> Unduh PDF dan Unduh JSON | berkas auditkode-{id}.pdf/.json terunduh; JSON valid; PDF diawali %PDF-"""
    u = User("ui")
    s = scan("FX-COMBO", owner=u)
    shutil.rmtree(DL, ignore_errors=True)
    DL.mkdir(parents=True, exist_ok=True)
    d = webdriver.Chrome(options=options(DL))
    try:
        d.execute_cdp_cmd("Browser.setDownloadBehavior", {"behavior": "allow", "downloadPath": str(DL)})
        d.get(FRONT + "/")
        wait_text(d, "Masuk dengan Google", 20)  # /auth/me tamu sudah selesai; responsnya tidak lagi menimpa cookie uji
        time.sleep(1)
        d.add_cookie({"name": u.cookie_name, "value": quote(u.cookie, safe=""), "path": "/", "httpOnly": True})
        d.get(f"{FRONT}/audits/{s.id}")
        wait_text(d, "Ekspor", 30)
        shot(d, "UI-08-a-halaman-user")
        WebDriverWait(d, 20).until(EC.element_to_be_clickable((By.XPATH, "//button[contains(., 'Ekspor')]"))).click()
        WebDriverWait(d, 10).until(EC.element_to_be_clickable((By.XPATH, "//button[contains(., 'Unduh PDF')]")))
        shot(d, "UI-08-b-modal")
        d.find_element(By.XPATH, "//button[contains(., 'Unduh PDF')]").click()
        WebDriverWait(d, 60).until(lambda x: (DL / f"auditkode-{s.id}.pdf").exists())
        d.find_element(By.XPATH, "//button[contains(., 'Unduh JSON')]").click()
        WebDriverWait(d, 60).until(lambda x: (DL / f"auditkode-{s.id}.json").exists())
        time.sleep(1)
        shot(d, "UI-08-c-selesai")
    finally:
        d.quit()
    pdf = (DL / f"auditkode-{s.id}.pdf").read_bytes()
    js = json.loads((DL / f"auditkode-{s.id}.json").read_text())
    pages = len(PdfReader(io.BytesIO(pdf)).pages)
    note(f"audit {s.id}: PDF {len(pdf)} byte, {pages} halaman, awalan {pdf[:5]!r}; JSON kunci={sorted(js)} temuan={len(js['sast']['findings'])}; screenshot evidence/ui/UI-08-*.png")
    assert pdf.startswith(b"%PDF-") and pages >= 1 and js["report"]["format"] == "auditkode-audit-report" and len(js["sast"]["findings"]) > 0


def test_ui_03(note, drv):
    """UI-03 | Validasi sisi klien | pilih berkas bukan .zip dan ZIP 52428801 byte di form | pesan kesalahan tampil; tidak ada request audit"""
    from harness import audit_count

    before, out = audit_count(), []
    for name, msg in (("ZIP-EKSTENSI-SALAH.txt", "Berkas harus berekstensi .zip."), ("ZIP-50MB-PLUS-1.zip", "Ukuran berkas melebihi 50 MB.")):
        drv.get(FRONT + "/")
        WebDriverWait(drv, 20).until(EC.presence_of_element_located((By.CSS_SELECTOR, "input[type=file]"))).send_keys(str(ROOT / "fixtures/zips" / name))
        wait_text(drv, msg, 10)
        btn = drv.find_element(By.XPATH, "//button[contains(., 'Mulai audit')]")
        disabled = btn.get_attribute("disabled")
        if not disabled:
            btn.click()
        time.sleep(1)
        sent = drv.execute_script("return performance.getEntriesByType('resource').filter(e => e.name.includes('/api/v1/audits')).length")
        p = shot(drv, f"UI-03-{'ekstensi' if name.endswith('.txt') else 'ukuran'}")
        out.append(f"{name}: pesan '{msg}' tampil; tombol disabled={disabled}; request /api/v1/audits={sent}; {p}")
        assert sent == 0 and "/audits/" not in drv.current_url
    note(" ; ".join(out) + f" ; audit di DB {before}->{audit_count()}")
    assert audit_count() == before
