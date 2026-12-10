#!/usr/bin/env bash
# Worker kedua (LOAD-06), di latar depan; dimatikan oleh pemanggil. Pemakaian: worker2.sh <profil>
source "$(dirname "$0")/common.sh"
apply_profile "$@"; cd "$BACKEND_DIR"
exec php artisan queue:work redis --queue=default --sleep=1
