package rides

import (
	"context"
	"errors"

	"github.com/jackc/pgx/v5"
)

func (store *PostgresStore) ListLinks(ctx context.Context, userID, rideID string, platformAdmin bool) ([]RideLink, error) {
	rows, err := store.pool.Query(ctx, `
		SELECT links.id::text, links.ride_id::text, links.label, links.url, links.link_type,
		       links.required, links.sort_order
		FROM ride_links links
		JOIN rides ON rides.id = links.ride_id
		LEFT JOIN ride_managers ON ride_managers.ride_id = rides.id AND ride_managers.user_id = $1
		WHERE rides.id = $2 AND rides.deleted_at IS NULL
		  AND ($3 OR rides.owner_id = $1 OR ride_managers.user_id IS NOT NULL)
		ORDER BY links.sort_order, links.id
		LIMIT 200
	`, userID, rideID, platformAdmin)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	links := make([]RideLink, 0)
	for rows.Next() {
		var link RideLink
		if err := scanRideLink(rows, &link); err != nil {
			return nil, err
		}
		links = append(links, link)
	}
	return links, rows.Err()
}

func (store *PostgresStore) CreateLink(ctx context.Context, userID, rideID string, input RideLinkInput, platformAdmin bool) (RideLink, error) {
	var link RideLink
	err := scanRideLink(store.pool.QueryRow(ctx, `
		INSERT INTO ride_links (ride_id, label, url, link_type, required, sort_order)
		SELECT rides.id, $4, $5, $6, $7, $8
		FROM rides
		LEFT JOIN ride_managers ON ride_managers.ride_id = rides.id AND ride_managers.user_id = $1
		WHERE rides.id = $2 AND rides.deleted_at IS NULL
		  AND ($3 OR rides.owner_id = $1 OR ride_managers.user_id IS NOT NULL)
		RETURNING id::text, ride_id::text, label, url, link_type, required, sort_order
	`, userID, rideID, platformAdmin, input.Label, input.URL, input.Type, input.Required, input.SortOrder), &link)
	if errors.Is(err, pgx.ErrNoRows) {
		return RideLink{}, ErrForbidden
	}
	return link, err
}

func (store *PostgresStore) UpdateLink(ctx context.Context, userID, rideID, linkID string, input RideLinkInput, platformAdmin bool) (RideLink, error) {
	var link RideLink
	err := scanRideLink(store.pool.QueryRow(ctx, `
		UPDATE ride_links links
		SET label = $5, url = $6, link_type = $7, required = $8, sort_order = $9, updated_at = now()
		FROM rides
		WHERE links.id = $3 AND links.ride_id = $2 AND rides.id = $2 AND rides.deleted_at IS NULL
		  AND ($4 OR rides.owner_id = $1 OR EXISTS (
		      SELECT 1 FROM ride_managers WHERE ride_id = rides.id AND user_id = $1
		  ))
		RETURNING links.id::text, links.ride_id::text, links.label, links.url, links.link_type,
		          links.required, links.sort_order
	`, userID, rideID, linkID, platformAdmin, input.Label, input.URL, input.Type, input.Required, input.SortOrder), &link)
	if errors.Is(err, pgx.ErrNoRows) {
		return RideLink{}, ErrForbidden
	}
	return link, err
}

func (store *PostgresStore) DeleteLink(ctx context.Context, userID, rideID, linkID string, platformAdmin bool) error {
	command, err := store.pool.Exec(ctx, `
		DELETE FROM ride_links links
		USING rides
		WHERE links.id = $3 AND links.ride_id = $2 AND rides.id = $2 AND rides.deleted_at IS NULL
		  AND ($4 OR rides.owner_id = $1 OR EXISTS (
		      SELECT 1 FROM ride_managers WHERE ride_id = rides.id AND user_id = $1
		  ))
	`, userID, rideID, linkID, platformAdmin)
	if err != nil {
		return err
	}
	if command.RowsAffected() == 0 {
		return ErrForbidden
	}
	return nil
}

type rideLinkScanner interface {
	Scan(...any) error
}

func scanRideLink(row rideLinkScanner, link *RideLink) error {
	return row.Scan(&link.ID, &link.RideID, &link.Label, &link.URL, &link.Type, &link.Required, &link.SortOrder)
}

func (store *PostgresStore) listPublicLinks(ctx context.Context, rideID string) ([]RideLink, error) {
	rows, err := store.pool.Query(ctx, `
		SELECT id::text, ride_id::text, label, url, link_type, required, sort_order
		FROM ride_links WHERE ride_id = $1 ORDER BY sort_order, id LIMIT 200
	`, rideID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	links := make([]RideLink, 0)
	for rows.Next() {
		var link RideLink
		if err := scanRideLink(rows, &link); err != nil {
			return nil, err
		}
		links = append(links, link)
	}
	return links, rows.Err()
}
