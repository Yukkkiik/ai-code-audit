#!/usr/bin/env bash
# Fase 4 (integrasi). Panggilan LLM nyata hanya terjadi bila bukti ai-report-real-2/3.json belum ada.
source "$(dirname "$0")/common.sh"
cd "$REPO_DIR"
export DB_DATABASE=audit_app_testing REDIS_DB=5 REDIS_CACHE_DB=6
OUT="$TESTING_DIR/evidence/integration"; mkdir -p "$OUT"
PY="$TESTING_DIR/.venv/bin/python"
t() { local tag="$1"; shift; echo "== $tag"; RUN_TAG="$tag" "$PY" -m pytest -c testing/pytest.ini --rootdir testing "$@" 2>&1 | tee "$OUT/$tag.log" || true; cp "$LOG_DIR/worker.log" "$OUT/$tag-worker.log" 2>/dev/null || true; }
trap '"$TESTING_DIR/run/frontend.sh" stop >/dev/null 2>&1; "$TESTING_DIR/run/stop.sh" >/dev/null 2>&1' EXIT
"$TESTING_DIR/run/start.sh" P2; "$TESTING_DIR/run/frontend.sh" start
t p4-int testing/integration/test_p4_int.py
t p4-fun11 testing/functional/test_p2_ingestion.py::test_fun_11
"$TESTING_DIR/run/start.sh" P1
t p4-redis testing/integration/test_p4_int_redis.py
"$TESTING_DIR/run/start.sh" P4 AUDIT_OSV_BASE_URL=https://10.255.255.1
t p4-osvdown testing/integration/test_p4_int_osv_down.py
