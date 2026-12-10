#!/usr/bin/env bash
source "$(dirname "$0")/common.sh"
for n in server worker; do
  f="$PID_DIR/$n.pid"
  [ -f "$f" ] && { kill "$(cat "$f")" 2>/dev/null || true; rm -f "$f"; }
done
# php -S dapat meninggalkan proses anak; hentikan yang memakai port 8000
lsof -ti tcp:8000 2>/dev/null | xargs -r kill 2>/dev/null || true
echo "dihentikan"
