#!/usr/bin/env bash
# Menjalankan ulang SEMUA tes dari kondisi bersih (database dan key Redis TESTING dikosongkan).
# Tidak ada panggilan LLM nyata: tes terkait dilewati (bukti tersimpan) dan kunci AI sengaja dipalsukan.
source "$(dirname "$0")/common.sh"
cd "$REPO_DIR"
PY="$TESTING_DIR/.venv/bin/python"; OUT="$TESTING_DIR/evidence/ulang"; mkdir -p "$OUT" "$TESTING_DIR/evidence/regression"
for f in 1 2 3 4 5; do [ -f "$TESTING_DIR/evidence/data/ai-report-real-$f.json" ] || { echo "bukti LLM $f hilang" >&2; exit 4; }; done

echo "== bersihkan (hanya testing)"
(cd backend && DB_DATABASE=audit_app_testing php artisan migrate:fresh --force) >"$OUT/migrate.log" 2>&1
for db in 5 6; do redis-cli -n $db --scan --pattern 'ai-code-security-audit-platform-*' | while read -r k; do redis-cli -n $db del "$k" >/dev/null; done; done
rm -f "$TESTING_DIR"/evidence/results/*.json
"$PY" testing/fixtures/generate.py >"$OUT/fixtures.log" 2>&1

echo "== REG-01, REG-02"
(cd backend && php artisan test --log-junit "$TESTING_DIR/evidence/regression/phpunit-junit.xml") >"$TESTING_DIR/evidence/regression/reg01-backend.txt" 2>&1 || true
(cd frontend && npm test) >"$TESTING_DIR/evidence/regression/reg02-frontend.txt" 2>&1 || true
(cd backend && DB_DATABASE=audit_app_testing php artisan migrate:fresh --force) >>"$OUT/migrate.log" 2>&1   # PHPUnit meninggalkan tabel kosong/berubah

export DB_DATABASE=audit_app_testing REDIS_DB=5 REDIS_CACHE_DB=6
export AI_API_KEY=kunci-palsu-tanpa-token AI_BASE_URL=https://127.0.0.1:9/v1
t() { local tag="$1"; shift; echo "== $tag"; RUN_TAG="$tag" "$PY" -m pytest -c testing/pytest.ini --rootdir testing "$@" 2>&1 | tee "$OUT/$tag.log" | tail -2 || true; }
STUB=
trap '[ -n "$STUB" ] && kill $STUB 2>/dev/null; "$TESTING_DIR/run/frontend.sh" stop >/dev/null 2>&1; "$TESTING_DIR/run/stop.sh" >/dev/null 2>&1' EXIT

"$TESTING_DIR/run/start.sh" P1; t p1-guest testing/functional/test_p1_guest.py
"$TESTING_DIR/run/start.sh" P2; "$TESTING_DIR/run/frontend.sh" start
t p2-ingestion testing/functional/test_p2_ingestion.py testing/functional/test_p2_sast_sca.py
t p2-user testing/functional/test_p2_user.py
t p2-api testing/api/test_api_p2.py
t ui testing/functional/test_ui.py
t p4-int testing/integration/test_p4_int.py
"$PY" testing/run/stub_server.py >"$OUT/stub.log" 2>&1 & STUB=$!
"$TESTING_DIR/run/start.sh" P3 AI_TIMEOUT_SECONDS=3
t p3-stub testing/functional/test_p3_ai_stub.py
kill $STUB; STUB=
"$TESTING_DIR/run/start.sh" P1; t p4-redis testing/integration/test_p4_int_redis.py
"$TESTING_DIR/run/start.sh" P4 AUDIT_SEMGREP_TIMEOUT=1; t p4-semgrep testing/functional/test_p4_semgrep.py
"$TESTING_DIR/run/start.sh" P4 AUDIT_OSV_BASE_URL=https://127.0.0.1:9; t p4-osvdown testing/functional/test_p4_osv_down.py
"$TESTING_DIR/run/start.sh" P4 AUDIT_OSV_BASE_URL=https://10.255.255.1; t p4-osvtimeout testing/integration/test_p4_int_osv_down.py
"$TESTING_DIR/run/frontend.sh" stop >/dev/null; "$TESTING_DIR/run/stop.sh" >/dev/null

echo "== beban"; "$PY" testing/load/run_load.py >"$TESTING_DIR/evidence/load/run.txt" 2>&1; cat "$TESTING_DIR/evidence/load/run.txt"
"$PY" testing/load/run_load06.py
echo "== akurasi"; "$TESTING_DIR/run/start.sh" P2; "$PY" testing/accuracy/run_acc.py >"$OUT/acc.log" 2>&1; "$TESTING_DIR/run/stop.sh" >/dev/null
echo "== batas serentak"; sleep 62; "$TESTING_DIR/run/start.sh" P1; "$PY" testing/load/repro_limit.py >"$TESTING_DIR/evidence/load/repro-limit.txt" 2>&1; "$TESTING_DIR/run/stop.sh" >/dev/null

"$PY" testing/load/make_load_report.py; "$PY" testing/accuracy/make_acc_report.py; "$PY" testing/make_report.py
sed -i '' "s/$(hostname -s)/host-uji/g; s/$(hostname)/host-uji/g" "$TESTING_DIR"/evidence/load/*.log "$TESTING_DIR/evidence/load/run.txt"
echo "== selesai"
