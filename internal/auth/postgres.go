package auth

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

const maxCodeAttempts = 5

type PostgresStore struct {
	pool *pgxpool.Pool
}

func NewPostgresStore(pool *pgxpool.Pool) *PostgresStore {
	return &PostgresStore{pool: pool}
}

func (store *PostgresStore) IssueLoginCode(ctx context.Context, email string, codeHash []byte, expiresAt time.Time) (string, error) {
	tx, err := store.pool.Begin(ctx)
	if err != nil {
		return "", err
	}
	defer tx.Rollback(ctx)
	if err := cleanupStaleAuthentication(ctx, tx); err != nil {
		return "", err
	}

	if _, err := tx.Exec(ctx, `
		UPDATE login_codes
		SET consumed_at = now()
		WHERE lower(email) = lower($1) AND consumed_at IS NULL
	`, email); err != nil {
		return "", err
	}

	var id string
	if err := tx.QueryRow(ctx, `
		INSERT INTO login_codes (email, code_hash, expires_at)
		VALUES ($1, $2, $3)
		RETURNING id::text
	`, email, codeHash, expiresAt).Scan(&id); err != nil {
		return "", err
	}
	if err := tx.Commit(ctx); err != nil {
		return "", err
	}
	return id, nil
}

func cleanupStaleAuthentication(ctx context.Context, tx pgx.Tx) error {
	if _, err := tx.Exec(ctx, `
		DELETE FROM login_codes
		WHERE id IN (
			SELECT id FROM login_codes
			WHERE expires_at < now() - INTERVAL '7 days'
			   OR consumed_at < now() - INTERVAL '7 days'
			ORDER BY expires_at
			LIMIT 200
		)
	`); err != nil {
		return fmt.Errorf("clean stale login codes: %w", err)
	}
	if _, err := tx.Exec(ctx, `
		DELETE FROM sessions
		WHERE token_hash IN (
			SELECT token_hash FROM sessions
			WHERE expires_at < now() - INTERVAL '30 days'
			   OR revoked_at < now() - INTERVAL '30 days'
			ORDER BY expires_at
			LIMIT 200
		)
	`); err != nil {
		return fmt.Errorf("clean stale sessions: %w", err)
	}
	return nil
}

func (store *PostgresStore) InvalidateLoginCode(ctx context.Context, id string) error {
	_, err := store.pool.Exec(ctx, `UPDATE login_codes SET consumed_at = now() WHERE id = $1`, id)
	return err
}

func (store *PostgresStore) Authenticate(ctx context.Context, email string, codeHash, tokenHash []byte, now, expiresAt time.Time) (User, error) {
	tx, err := store.pool.Begin(ctx)
	if err != nil {
		return User{}, err
	}
	defer tx.Rollback(ctx)

	var codeID string
	var storedHash []byte
	var attempts int
	err = tx.QueryRow(ctx, `
		SELECT id::text, code_hash, attempt_count
		FROM login_codes
		WHERE lower(email) = lower($1)
		  AND consumed_at IS NULL
		  AND expires_at > $2
		ORDER BY created_at DESC
		LIMIT 1
		FOR UPDATE
	`, email, now).Scan(&codeID, &storedHash, &attempts)
	if errors.Is(err, pgx.ErrNoRows) {
		return User{}, ErrInvalidCode
	}
	if err != nil {
		return User{}, err
	}

	if attempts >= maxCodeAttempts || !secretsMatch(storedHash, codeHash) {
		_, updateErr := tx.Exec(ctx, `
			UPDATE login_codes
			SET attempt_count = attempt_count + 1,
			    consumed_at = CASE WHEN attempt_count + 1 >= $2 THEN $3 ELSE consumed_at END
			WHERE id = $1
		`, codeID, maxCodeAttempts, now)
		if updateErr != nil {
			return User{}, updateErr
		}
		if err := tx.Commit(ctx); err != nil {
			return User{}, err
		}
		return User{}, ErrInvalidCode
	}

	var user User
	if err := tx.QueryRow(ctx, `
		INSERT INTO users (email)
		VALUES ($1)
		ON CONFLICT ((lower(email))) DO UPDATE SET updated_at = now()
		RETURNING id::text, email, platform_role
	`, email).Scan(&user.ID, &user.Email, &user.PlatformRole); err != nil {
		return User{}, fmt.Errorf("create user: %w", err)
	}
	if _, err := tx.Exec(ctx, `UPDATE login_codes SET consumed_at = $2 WHERE id = $1`, codeID, now); err != nil {
		return User{}, err
	}
	if _, err := tx.Exec(ctx, `
		INSERT INTO sessions (token_hash, user_id, expires_at)
		VALUES ($1, $2, $3)
	`, tokenHash, user.ID, expiresAt); err != nil {
		return User{}, fmt.Errorf("create session: %w", err)
	}
	if err := tx.Commit(ctx); err != nil {
		return User{}, err
	}
	return user, nil
}

func (store *PostgresStore) UserForSession(ctx context.Context, tokenHash []byte, now time.Time) (User, error) {
	var user User
	err := store.pool.QueryRow(ctx, `
		SELECT users.id::text, users.email, users.platform_role
		FROM sessions
		JOIN users ON users.id = sessions.user_id
		WHERE sessions.token_hash = $1
		  AND sessions.expires_at > $2
		  AND sessions.revoked_at IS NULL
		  AND users.deleted_at IS NULL
	`, tokenHash, now).Scan(&user.ID, &user.Email, &user.PlatformRole)
	if errors.Is(err, pgx.ErrNoRows) {
		return User{}, ErrInvalidSession
	}
	return user, err
}

func (store *PostgresStore) RevokeSession(ctx context.Context, tokenHash []byte) error {
	_, err := store.pool.Exec(ctx, `
		UPDATE sessions
		SET revoked_at = now()
		WHERE token_hash = $1 AND revoked_at IS NULL
	`, tokenHash)
	return err
}
