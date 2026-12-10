#!/usr/bin/env bash
# Variabel lingkungan per profil (lihat testing/01-test-plan.md §2). Menimpa backend/.env tanpa mengubah berkasnya.
# Pengaman: hanya database/Redis milik testing yang boleh dipakai.
set -euo pipefail
TESTING_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
REPO_DIR="$(cd "$TESTING_DIR/.." && pwd)"
BACKEND_DIR="$REPO_DIR/backend"
PID_DIR="$TESTING_DIR/run/pids"; LOG_DIR="$TESTING_DIR/evidence/logs"
mkdir -p "$PID_DIR" "$LOG_DIR"

apply_profile() {
  local profile="$1"; shift
  export DB_DATABASE=audit_app_testing REDIS_DB=5 REDIS_CACHE_DB=6
  case "$profile" in
    P1) ;;
    P2|P3|P4)
      export AUDIT_RATE_GUEST_PER_DAY=100000 AUDIT_RATE_USER_PER_DAY=100000
      export AUDIT_RATE_GUEST_PER_MINUTE=1000000 AUDIT_RATE_USER_PER_MINUTE=1000000 ;;
    *) echo "profil tidak dikenal: $profile" >&2; exit 2 ;;
  esac
  if [ "$profile" = P3 ]; then
    export APP_ENV=testing AUDIT_OSV_BASE_URL=http://127.0.0.1:9101 AI_BASE_URL=http://127.0.0.1:9102/v1 AI_API_KEY=stub-key AI_MODEL=stub-model
  fi
  for kv in "$@"; do export "$kv"; done   # P4: satu atau lebih KEY=VALUE
  case "$DB_DATABASE" in *_testing) ;; *) echo "DB_DATABASE bukan database testing: $DB_DATABASE" >&2; exit 3 ;; esac
}
