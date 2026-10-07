-include .env .env.local
export

DATABASE_URL ?= postgres://postgres:postgres@localhost:55432/retki?sslmode=disable
REDIS_URL ?= redis://localhost:56379/0

.PHONY: dev run db db-down db-logs migrate migrate-status seed generate test

dev: db migrate seed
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

seed:
	go run ./cmd/devseed

generate:
	go tool templ generate

test:
	go test -race ./...
