package rides

import (
	"context"
	"errors"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

type PostgresStore struct {
	pool *pgxpool.Pool
}

func NewPostgresStore(pool *pgxpool.Pool) *PostgresStore {
	return &PostgresStore{pool: pool}
}

func (store *PostgresStore) ListForUser(ctx context.Context, userID string) ([]Ride, error) {
	rows, err := store.pool.Query(ctx, `
		SELECT rides.id::text, rides.name, rides.slug, rides.city, rides.description,
		       rides.visibility, rides.published_at IS NOT NULL, rides.owner_id = $1
		FROM rides
		LEFT JOIN ride_managers
		  ON ride_managers.ride_id = rides.id AND ride_managers.user_id = $1
		WHERE rides.deleted_at IS NULL
		  AND (rides.owner_id = $1 OR ride_managers.user_id IS NOT NULL)
		ORDER BY rides.updated_at DESC, rides.id
	`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	result := make([]Ride, 0)
	for rows.Next() {
		var ride Ride
		if err := rows.Scan(&ride.ID, &ride.Name, &ride.Slug, &ride.City, &ride.Description, &ride.Visibility, &ride.Published, &ride.Owner); err != nil {
			return nil, err
		}
		result = append(result, ride)
	}
	return result, rows.Err()
}

func (store *PostgresStore) Create(ctx context.Context, userID, rideSlug string, input CreateInput) (Ride, error) {
	var ride Ride
	err := store.pool.QueryRow(ctx, `
		INSERT INTO rides (owner_id, name, slug, city, description, visibility)
		VALUES ($1, $2, $3, $4, $5, $6)
		RETURNING id::text, name, slug, city, description, visibility,
		          published_at IS NOT NULL, true
	`, userID, input.Name, rideSlug, input.City, input.Description, input.Visibility).Scan(
		&ride.ID, &ride.Name, &ride.Slug, &ride.City, &ride.Description, &ride.Visibility, &ride.Published, &ride.Owner,
	)
	var pgError *pgconn.PgError
	if errors.As(err, &pgError) && pgError.Code == "23505" {
		return Ride{}, ErrSlugCollision
	}
	return ride, err
}

func (store *PostgresStore) GetForUser(ctx context.Context, userID, rideID string, platformAdmin bool) (Ride, error) {
	var ride Ride
	err := store.pool.QueryRow(ctx, `
		SELECT rides.id::text, rides.name, rides.slug, rides.city, rides.description,
		       rides.visibility, rides.published_at IS NOT NULL, rides.owner_id = $1
		FROM rides
		LEFT JOIN ride_managers
		  ON ride_managers.ride_id = rides.id AND ride_managers.user_id = $1
		WHERE rides.id = $2
		  AND rides.deleted_at IS NULL
		  AND ($3 OR rides.owner_id = $1 OR ride_managers.user_id IS NOT NULL)
	`, userID, rideID, platformAdmin).Scan(
		&ride.ID, &ride.Name, &ride.Slug, &ride.City, &ride.Description, &ride.Visibility, &ride.Published, &ride.Owner,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return Ride{}, ErrForbidden
	}
	return ride, err
}
