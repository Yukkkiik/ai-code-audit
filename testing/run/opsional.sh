#!/usr/bin/env bash
# Opsional: FUN-03a, FUN-64, FUN-65, UI-03.
source "$(dirname "$0")/common.sh"
cd "$REPO_DIR"
export DB_DATABASE=audit_app_testing REDIS_DB=5 REDIS_CACHE_DB=6
PY="$TESTING_DIR/.venv/bin/python"
t() { local tag="$1"; shift; echo "== $tag"; RUN_TAG="$tag" "$PY" -m pytest -c testing/pytest.ini --rootdir testing "$@" 2>&1 | tee "$LOG_DIR/$tag.log" || true; }
trap 'kill "${STUB:-0}" 2>/dev/null; "$TESTING_DIR/run/frontend.sh" stop >/dev/null 2>&1; "$TESTING_DIR/run/stop.sh" >/dev/null 2>&1' EXIT
"$TESTING_DIR/run/start.sh" P2; "$TESTING_DIR/run/frontend.sh" start
t opt-fun03a testing/functional/test_p2_ingestion.py::test_fun_03a
t opt-ui03 testing/functional/test_ui.py::test_ui_03
"$PY" "$TESTING_DIR/run/stub_server.py" >"$LOG_DIR/stub.log" 2>&1 & STUB=$!
"$TESTING_DIR/run/start.sh" P3 AI_TIMEOUT_SECONDS=3
t opt-ai testing/functional/test_p3_ai_stub.py::test_fun_64 testing/functional/test_p3_ai_stub.py::test_fun_65
