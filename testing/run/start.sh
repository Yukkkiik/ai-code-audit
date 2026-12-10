#!/usr/bin/env bash
# Pemakaian: start.sh <P1|P2|P3|P4> [KEY=VALUE ...]   -> menyalakan server (:8000) dan queue worker.
source "$(dirname "$0")/common.sh"
"$(dirname "$0")/stop.sh" >/dev/null 2>&1 || true
apply_profile "$@"
cd "$BACKEND_DIR"
# Server bawaan PHP dengan router Laravel (sama dengan `artisan serve`), mewarisi seluruh env profil.
(cd public && PHP_CLI_SERVER_WORKERS=4 nohup php -S 127.0.0.1:8000 ../vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php >"$LOG_DIR/server.log" 2>&1 </dev/null & echo $! >"$PID_DIR/server.pid")
nohup php artisan queue:work redis --queue=default --sleep=1 >"$LOG_DIR/worker.log" 2>&1 </dev/null &
echo $! >"$PID_DIR/worker.pid"
for i in $(seq 1 30); do curl -s http://127.0.0.1:8000/api/v1/health | grep -q '"status":"ok"' && { echo "server+worker hidup (profil $1)"; exit 0; }; sleep 1; done
echo "server tidak merespons; lihat $LOG_DIR/server.log" >&2; exit 1
