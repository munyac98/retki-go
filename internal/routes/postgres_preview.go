package routes

import (
	"context"
	"encoding/json"
)

func (store *PostgresStore) PreviewGeometryForRide(ctx context.Context, userID, rideID, routeID string, admin bool) (json.RawMessage, error) {
	var geometry json.RawMessage
	err := store.pool.QueryRow(ctx, `
		SELECT routes.geometry FROM saved_routes routes
		JOIN rides ON rides.id = routes.ride_id
		WHERE routes.ride_id = $2 AND routes.id = $3
		  AND routes.deleted_at IS NULL AND rides.deleted_at IS NULL
		  AND ($4 OR rides.owner_id = $1 OR EXISTS (
		      SELECT 1 FROM ride_managers WHERE ride_id = rides.id AND user_id = $1
		  ))
	`, userID, rideID, routeID, admin).Scan(&geometry)
	return geometry, err
}
