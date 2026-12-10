#!/usr/bin/env bash
# Pemakaian: worker.sh stop | worker.sh start <P1|P2|P3|P4> [KEY=VALUE ...]   (hanya queue worker, server tidak disentuh)
source "$(dirname "$0")/common.sh"
cmd="$1"; shift || true
if [ "$cmd" = stop ]; then
  [ -f "$PID_DIR/worker.pid" ] && kill "$(cat "$PID_DIR/worker.pid")" 2>/dev/null || true
  rm -f "$PID_DIR/worker.pid"; echo "worker dihentikan"; exit 0
fi
apply_profile "$@"; cd "$BACKEND_DIR"
nohup php artisan queue:work redis --queue=default --sleep=1 >>"$LOG_DIR/worker.log" 2>&1 </dev/null &
echo $! >"$PID_DIR/worker.pid"; echo "worker menyala"
