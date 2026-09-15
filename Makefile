DATABASE_URL ?= postgres://postgres:postgres@localhost:55432/retki?sslmode=disable

export DATABASE_URL

.PHONY: dev run db db-down db-logs migrate migrate-status generate test

dev: db migrate
	go run ./cmd/retki

run:
	go run ./cmd/retki

db:
	docker compose up -d --wait postgres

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
