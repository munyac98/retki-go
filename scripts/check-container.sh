#!/bin/sh
# Smoke-test an already built image against disposable local dependencies.
set -eu

smoke_project="retki-smoke-$$"
compose() {
    docker compose --project-name "$smoke_project" --file deploy/compose.smoke.yaml "$@"
}
cleanup() {
    smoke_status=$?
    trap - EXIT
    if [ "$smoke_status" -ne 0 ]; then
        compose logs --no-color >&2 || true
    fi
    if ! compose down --volumes --remove-orphans; then
        printf '%s\n' "Could not remove smoke-test containers; inspect project $smoke_project." >&2
        exit 1
    fi
    exit "$smoke_status"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

compose up --detach --wait --wait-timeout 90 web
smoke_user=$(compose exec -T web id -u)
if [ "$smoke_user" -eq 0 ]; then
    printf '%s\n' 'Production image must not run as root.' >&2
    exit 1
fi
smoke_address=$(compose port web 3001)
go run ./cmd/checkrelease -url "http://$smoke_address" -requests 4 -concurrency 1 -max-p95 2s

# A lost Redis connection must stop protected traffic without killing the app.
compose stop redis
compose exec -T web /bin/sh /app/healthcheck.sh
smoke_ready_status=$(curl --noproxy '*' --silent --show-error --max-time 5 --output /dev/null --write-out '%{http_code}' "http://$smoke_address/api/ready")
if [ "$smoke_ready_status" != 503 ]; then
    printf 'Redis outage readiness status was %s, expected 503.\n' "$smoke_ready_status" >&2
    exit 1
fi
compose up --detach --wait --wait-timeout 30 redis
go run ./cmd/checkrelease -url "http://$smoke_address" -requests 1 -concurrency 1 -max-p95 2s
printf '%s\n' 'Container smoke test passed: non-root startup, migrations, assets, Redis outage and recovery.'
