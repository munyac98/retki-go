package routes

import (
	"context"
	"encoding/json"
	"math"
)

// One bounded, authorized geometry read. No variant graphs, per-route queries or
// global popularity claims. Private route names never cross an owner boundary.
func (service *Service) PlanSources(ctx context.Context, userID string, r PlanRequest) ([]PlanSource, error) {
	store, ok := service.store.(interface {
		PlanSources(context.Context, string, PlanRequest) ([]PlanSource, error)
	})
	if !ok {
		return nil, nil
	}
	return store.PlanSources(ctx, userID, r)
}
func (store *PostgresStore) PlanSources(ctx context.Context, userID string, r PlanRequest) ([]PlanSource, error) {
	lat := r.Start.Latitude
	lon := r.Start.Longitude
	lonRadius := min(180., .003/max(.01, math.Cos(lat*math.Pi/180)))
	rows, err := store.pool.Query(ctx, `SELECT routes.name,routes.geometry FROM saved_routes routes
 JOIN rides ON rides.id=routes.ride_id
 WHERE routes.deleted_at IS NULL AND rides.deleted_at IS NULL
 AND (rides.owner_id=$1 OR (rides.visibility='public' AND rides.published_at IS NOT NULL))
 AND routes.ride_type=$2 AND routes.distance_m BETWEEN $3 AND $4
 AND (routes.geometry->0->>1)::double precision BETWEEN $5 AND $6
 AND (routes.geometry->0->>0)::double precision BETWEEN $7 AND $8
 ORDER BY abs(routes.distance_m-$9),routes.id LIMIT 8`, userID, r.RideType, int(r.DistanceKM*850), int(r.DistanceKM*1150), lat-.003, lat+.003, lon-lonRadius, lon+lonRadius, int(r.DistanceKM*1000))
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var result []PlanSource
	for rows.Next() {
		var name string
		var raw json.RawMessage
		if err := rows.Scan(&name, &raw); err != nil {
			return nil, err
		}
		var coordinates [][]float64
		if json.Unmarshal(raw, &coordinates) != nil || len(coordinates) > 10000 {
			continue
		}
		route := SnappedRoute{ElevationAvailable: true}
		for _, c := range coordinates {
			if len(c) < 2 {
				route.Points = nil
				break
			}
			point := Point{Longitude: c[0], Latitude: c[1]}
			if len(c) > 2 {
				point.Elevation = c[2]
				point.hasElevation = true
			} else {
				route.ElevationAvailable = false
			}
			route.Points = append(route.Points, point)
		}
		route.DistanceM, route.ElevationGain = routeMetrics(route.Points)
		if !validPlannedLoop(route, *r.Start) {
			continue
		}
		duplicate := false
		for _, prior := range result {
			if routeOverlap(route.Points, prior.Route.Points) > .85 {
				duplicate = true
				break
			}
		}
		if !duplicate {
			result = append(result, PlanSource{Route: route, Name: name})
		}
		if len(result) == 2 {
			break
		}
	}
	return result, rows.Err()
}
