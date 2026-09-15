package feedback

import (
	"context"

	"github.com/jackc/pgx/v5/pgxpool"
)

type PostgresStore struct {
	pool *pgxpool.Pool
}

func NewPostgresStore(pool *pgxpool.Pool) *PostgresStore {
	return &PostgresStore{pool: pool}
}

func (store *PostgresStore) Create(ctx context.Context, input Input) error {
	var userID any
	if input.UserID != "" {
		userID = input.UserID
	}
	var email any
	if input.Email != "" {
		email = input.Email
	}
	_, err := store.pool.Exec(ctx, `
		INSERT INTO feedback_messages (user_id, email, category, message, page_path)
		VALUES ($1, $2, $3, $4, $5)
	`, userID, email, input.Category, input.Body, input.PagePath)
	return err
}

func (store *PostgresStore) List(ctx context.Context, limit int) ([]Message, error) {
	rows, err := store.pool.Query(ctx, `
		SELECT id::text, COALESCE(email, ''), category, message, page_path, created_at
		FROM feedback_messages
		ORDER BY created_at DESC, id DESC
		LIMIT $1
	`, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	result := make([]Message, 0)
	for rows.Next() {
		var message Message
		if err := rows.Scan(&message.ID, &message.Email, &message.Category, &message.Body, &message.PagePath, &message.CreatedAt); err != nil {
			return nil, err
		}
		result = append(result, message)
	}
	return result, rows.Err()
}
