#!/usr/bin/env bash
# Pemakaian: frontend.sh start|stop  — `next start` (build produksi) di :3000, proxy ke backend uji 127.0.0.1:8000.
source "$(dirname "$0")/common.sh"
if [ "$1" = stop ]; then
  [ -f "$PID_DIR/frontend.pid" ] && kill "$(cat "$PID_DIR/frontend.pid")" 2>/dev/null || true
  lsof -ti tcp:3000 2>/dev/null | xargs -r kill 2>/dev/null || true; rm -f "$PID_DIR/frontend.pid"; echo "frontend dihentikan"; exit 0
fi
cd "$REPO_DIR/frontend"
BACKEND_URL=http://127.0.0.1:8000 nohup npx next start -p 3000 >"$LOG_DIR/frontend.log" 2>&1 </dev/null &
echo $! >"$PID_DIR/frontend.pid"
for i in $(seq 1 30); do curl -s -o /dev/null http://localhost:3000/ && { echo "frontend hidup"; exit 0; }; sleep 1; done
echo "frontend tidak merespons" >&2; exit 1
