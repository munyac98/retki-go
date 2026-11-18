-include .env .env.local
export

DATABASE_URL ?= postgres://postgres:postgres@localhost:55432/retki?sslmode=disable
REDIS_URL ?= redis://localhost:56379/0
TEST_DATABASE_URL ?= postgres://postgres:postgres@localhost:55432/retki_test?sslmode=disable
TEST_REDIS_URL ?= redis://localhost:56379/15

.PHONY: dev run db db-down db-logs migrate migrate-status generate test test-db test-container

dev: db migrate
	go run ./cmd/retki

run:
	go run ./cmd/retki

db:
	docker compose up -d --wait postgres redis

db-down:
	docker compose down

db-logs:
	docker compose logs -f postgres

migrate:
	go run ./cmd/migrate up

migrate-status:
	go run ./cmd/migrate status

generate:
	go tool templ generate

test:
	go test -race ./...

# Store tests use retki_test; Redis tests use isolated keys in database 15.
test-db: db
	docker compose exec -T postgres sh -c "psql -U postgres -tAc \"SELECT 1 FROM pg_database WHERE datname = 'retki_test'\" | grep -q 1 || createdb -U postgres retki_test"
	DATABASE_URL=$(TEST_DATABASE_URL) go run ./cmd/migrate up
	TEST_DATABASE_URL=$(TEST_DATABASE_URL) TEST_REDIS_URL=$(TEST_REDIS_URL) go test -race -run 'Postgres|Redis' ./...

# Separate disposable PostgreSQL/Redis containers; never uses .env credentials.
test-container:
	docker build --tag retki:smoke .
	RETKI_SMOKE_IMAGE=retki:smoke ./scripts/check-container.sh
