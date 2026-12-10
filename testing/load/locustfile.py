"""Skenario Locust Fase 5. LOAD_MODE=read|mix|limit. Audit benih untuk dibaca diberikan run_load.py lewat env."""
import os
from pathlib import Path

from locust import HttpUser, between, task

MODE = os.environ.get("LOAD_MODE", "read")
ZIP = (Path(__file__).resolve().parents[1] / "fixtures/zips/FX-CLEAN.zip").read_bytes()
AUDIT = os.environ.get("SEED_AUDIT", "")
TOKEN = {"X-Guest-Token": os.environ.get("SEED_TOKEN", "")}


class Api(HttpUser):
    abstract = True
    wait_time = between(1, 3)

    def read(self, path, name):
        with self.client.get(f"/api/v1{path}", headers=TOKEN, name=name, timeout=30, catch_response=True) as r:
            if r.status_code != 200:
                r.failure(f"HTTP {r.status_code}")

    def upload(self):
        with self.client.post("/api/v1/audits", data={"source_type": "zip"}, files={"file": ("FX-CLEAN.zip", ZIP, "application/zip")},
                              name="POST /audits", timeout=30, catch_response=True) as r:
            if r.status_code == 202:
                r.success()
            elif r.status_code == 429 and MODE == "limit":
                # 429 diharapkan: dipisahkan menurut batas yang menolaknya, tidak dihitung gagal.
                kind = "batas harian" if r.headers.get("X-RateLimit-Limit") == "2" else "batas per menit"
                r.request_meta["name"] = f"POST /audits [429 {kind}, diharapkan]"
                r.success()
            else:
                r.failure(f"HTTP {r.status_code}")


class ReadUser(Api):
    abstract = MODE == "limit"

    @task(2)
    def health(self):
        self.read("/health", "GET /health")

    @task(4)
    def status(self):
        self.read(f"/audits/{AUDIT}", "GET /audits/{id}")

    @task(2)
    def findings(self):
        self.read(f"/audits/{AUDIT}/findings", "GET /audits/{id}/findings")

    @task(1)
    def metrics(self):
        self.read(f"/audits/{AUDIT}/metrics", "GET /audits/{id}/metrics")

    @task(1)
    def dependencies(self):
        self.read(f"/audits/{AUDIT}/dependencies", "GET /audits/{id}/dependencies")

    @task(1)
    def vulnerabilities(self):
        self.read(f"/audits/{AUDIT}/vulnerabilities", "GET /audits/{id}/vulnerabilities")

    if MODE == "mix":
        # bobot baca 11, unggah 1 (sekitar 8% request)
        tasks = {Api.upload: 1}


class LimitUser(Api):
    abstract = MODE != "limit"

    @task
    def post(self):
        self.upload()
