// Package dbtest connects store tests to a migrated PostgreSQL database.
//
// Tests skip unless TEST_DATABASE_URL names a disposable database that has
// already been migrated with `go run ./cmd/migrate up`.
package dbtest

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"os"
	"testing"

	"github.com/jackc/pgx/v5/pgxpool"
)

func Open(t *testing.T) *pgxpool.Pool {
	t.Helper()
	url := os.Getenv("TEST_DATABASE_URL")
	if url == "" {
		t.Skip("TEST_DATABASE_URL is not set")
	}
	pool, err := pgxpool.New(context.Background(), url)
	if err != nil {
		t.Fatalf("connect to test database: %v", err)
	}
	t.Cleanup(pool.Close)
	return pool
}

// Unique returns a random suffix, so tests never collide with earlier runs.
func Unique(t *testing.T) string {
	t.Helper()
	var value [6]byte
	if _, err := rand.Read(value[:]); err != nil {
		t.Fatal(err)
	}
	return hex.EncodeToString(value[:])
}

// User inserts a user and returns its ID.
func User(t *testing.T, pool *pgxpool.Pool, email string, admin bool) string {
	t.Helper()
	role := "user"
	if admin {
		role = "admin"
	}
	var id string
	if err := pool.QueryRow(context.Background(),
		`INSERT INTO users (email, platform_role) VALUES ($1, $2) RETURNING id::text`, email, role,
	).Scan(&id); err != nil {
		t.Fatalf("create user: %v", err)
	}
	return id
}
