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

func (store *PostgresStore) AccessForUser(ctx context.Context, requesterID, rideID string, platformAdmin bool) (Access, error) {
	var access Access
	err := store.pool.QueryRow(ctx, `
		SELECT owner.email
		FROM rides
		JOIN users owner ON owner.id = rides.owner_id
		WHERE rides.id = $2 AND rides.deleted_at IS NULL
		  AND ($3 OR rides.owner_id = $1)
	`, requesterID, rideID, platformAdmin).Scan(&access.OwnerEmail)
	if errors.Is(err, pgx.ErrNoRows) {
		return Access{}, ErrForbidden
	}
	if err != nil {
		return Access{}, err
	}

	managerRows, err := store.pool.Query(ctx, `
		SELECT users.id::text, users.email
		FROM ride_managers
		JOIN users ON users.id = ride_managers.user_id
		WHERE ride_managers.ride_id = $1 AND users.deleted_at IS NULL
		ORDER BY lower(users.email)
	`, rideID)
	if err != nil {
		return Access{}, err
	}
	defer managerRows.Close()
	for managerRows.Next() {
		var manager Manager
		if err := managerRows.Scan(&manager.UserID, &manager.Email); err != nil {
			return Access{}, err
		}
		access.Managers = append(access.Managers, manager)
	}
	if err := managerRows.Err(); err != nil {
		return Access{}, err
	}

	inviteRows, err := store.pool.Query(ctx, `
		SELECT id::text, email
		FROM ride_manager_invites
		WHERE ride_id = $1 AND accepted_at IS NULL
		ORDER BY lower(email)
	`, rideID)
	if err != nil {
		return Access{}, err
	}
	defer inviteRows.Close()
	for inviteRows.Next() {
		var invite PendingInvite
		if err := inviteRows.Scan(&invite.ID, &invite.Email); err != nil {
			return Access{}, err
		}
		access.PendingInvites = append(access.PendingInvites, invite)
	}
	return access, inviteRows.Err()
}

func (store *PostgresStore) InviteManager(ctx context.Context, requesterID, rideID, email string, platformAdmin bool) error {
	tx, err := store.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)

	var ownerID string
	err = tx.QueryRow(ctx, `
		SELECT owner_id::text FROM rides
		WHERE id = $2 AND deleted_at IS NULL AND ($3 OR owner_id = $1)
	`, requesterID, rideID, platformAdmin).Scan(&ownerID)
	if errors.Is(err, pgx.ErrNoRows) {
		return ErrForbidden
	}
	if err != nil {
		return err
	}

	var userID string
	err = tx.QueryRow(ctx, `SELECT id::text FROM users WHERE lower(email) = lower($1) AND deleted_at IS NULL`, email).Scan(&userID)
	if err == nil {
		if userID == ownerID {
			return ErrInvalidInput
		}
		_, err = tx.Exec(ctx, `
			INSERT INTO ride_managers (ride_id, user_id) VALUES ($1, $2)
			ON CONFLICT DO NOTHING
		`, rideID, userID)
	} else if errors.Is(err, pgx.ErrNoRows) {
		_, err = tx.Exec(ctx, `
			INSERT INTO ride_manager_invites (ride_id, email, invited_by)
			VALUES ($1, $2, $3)
			ON CONFLICT (ride_id, lower(email)) WHERE accepted_at IS NULL DO NOTHING
		`, rideID, email, requesterID)
	}
	if err != nil {
		return err
	}
	return tx.Commit(ctx)
}

func (store *PostgresStore) RemoveManager(ctx context.Context, requesterID, rideID, managerID string, platformAdmin bool) error {
	command, err := store.pool.Exec(ctx, `
		DELETE FROM ride_managers
		USING rides
		WHERE ride_managers.ride_id = rides.id
		  AND rides.id = $2
		  AND ride_managers.user_id = $3
		  AND rides.deleted_at IS NULL
		  AND ($4 OR rides.owner_id = $1)
	`, requesterID, rideID, managerID, platformAdmin)
	if err != nil {
		return err
	}
	if command.RowsAffected() == 0 {
		return ErrForbidden
	}
	return nil
}

func (store *PostgresStore) CancelInvite(ctx context.Context, requesterID, rideID, inviteID string, platformAdmin bool) error {
	command, err := store.pool.Exec(ctx, `
		DELETE FROM ride_manager_invites
		USING rides
		WHERE ride_manager_invites.ride_id = rides.id
		  AND rides.id = $2
		  AND ride_manager_invites.id = $3
		  AND ride_manager_invites.accepted_at IS NULL
		  AND rides.deleted_at IS NULL
		  AND ($4 OR rides.owner_id = $1)
	`, requesterID, rideID, inviteID, platformAdmin)
	if err != nil {
		return err
	}
	if command.RowsAffected() == 0 {
		return ErrForbidden
	}
	return nil
}

func (store *PostgresStore) AcceptInvites(ctx context.Context, userID, email string) error {
	_, err := store.pool.Exec(ctx, `
		WITH accepted AS (
			UPDATE ride_manager_invites
			SET accepted_at = now()
			WHERE lower(email) = lower($2) AND accepted_at IS NULL
			RETURNING ride_id
		)
		INSERT INTO ride_managers (ride_id, user_id)
		SELECT ride_id, $1 FROM accepted
		ON CONFLICT DO NOTHING
	`, userID, email)
	return err
}
