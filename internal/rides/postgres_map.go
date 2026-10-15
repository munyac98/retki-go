package rides

import (
	"context"
	"math"
)

func (store *PostgresStore) MapPublic(ctx context.Context, filter MapFilter) (MapResult, error) {
	if err := store.refreshScheduleHorizon(ctx); err != nil {
		return MapResult{}, err
	}
	if filter.Zoom < 8 {
		return store.mapPublicClusters(ctx, filter)
	}
	rows, err := store.pool.Query(ctx, `
		SELECT dates.id::text, rides.name, rides.slug, dates.name, dates.ride_date,
		       to_char(dates.start_time, 'HH24:MI'), dates.meetup_name,
		       dates.meetup_latitude, dates.meetup_longitude, dates.ride_types,
		       dates.drop_policy, dates.pace_kmh, dates.distance_km, dates.elevation_m,
		       count(*) OVER ()
		FROM ride_dates dates
		JOIN rides ON rides.id = dates.ride_id
		WHERE dates.deleted_at IS NULL AND dates.status = 'scheduled'
		  AND dates.meetup_latitude BETWEEN $2::double precision AND $4::double precision
		  AND (($1::double precision <= $3::double precision AND dates.meetup_longitude BETWEEN $1::double precision AND $3::double precision)
		       OR ($1::double precision > $3::double precision AND (dates.meetup_longitude >= $1::double precision OR dates.meetup_longitude <= $3::double precision)))
		  AND dates.ride_date >= $5::date AND dates.ride_date <= $6::date
		  AND rides.visibility = 'public' AND rides.published_at IS NOT NULL AND rides.deleted_at IS NULL
		  AND ($7 = '' OR (rides.name || ' ' || rides.city || ' ' || rides.description || ' ' || array_to_string(rides.tags, ' ')) ILIKE '%' || $7 || '%')
		  AND (cardinality($8::text[]) = 0 OR dates.ride_types && $8::text[])
		  AND (cardinality($9::smallint[]) = 0 OR EXTRACT(DOW FROM dates.ride_date)::smallint = ANY($9::smallint[]))
		  AND (cardinality($10::text[]) = 0
		    OR ('social' = ANY($10::text[]) AND dates.pace_kmh < 22)
		    OR ('steady' = ANY($10::text[]) AND dates.pace_kmh >= 22 AND dates.pace_kmh <= 28)
		    OR ('fast' = ANY($10::text[]) AND dates.pace_kmh > 28))
		  AND (cardinality($11::text[]) = 0
		    OR ('short' = ANY($11::text[]) AND dates.distance_km <= 30)
		    OR ('medium' = ANY($11::text[]) AND dates.distance_km > 30 AND dates.distance_km <= 60)
		    OR ('long' = ANY($11::text[]) AND dates.distance_km > 60))
		  AND (cardinality($12::text[]) = 0 OR dates.drop_policy = ANY($12::text[]))
		  AND (cardinality($13::text[]) = 0
		    OR ('early_morning' = ANY($13::text[]) AND dates.start_time < '08:00'::time)
		    OR ('morning' = ANY($13::text[]) AND dates.start_time >= '08:00'::time AND dates.start_time < '12:00'::time)
		    OR ('afternoon' = ANY($13::text[]) AND dates.start_time >= '12:00'::time AND dates.start_time < '17:00'::time)
		    OR ('evening' = ANY($13::text[]) AND dates.start_time >= '17:00'::time))
		ORDER BY dates.ride_date, dates.start_time, dates.id
		LIMIT $14
	`, filter.Bounds.West, filter.Bounds.South, filter.Bounds.East, filter.Bounds.North,
		filter.From, filter.To, filter.Query, filter.RideTypes, filter.Days, filter.Paces,
		filter.Distances, filter.DropPolicies, filter.TimeWindows, filter.Limit)
	if err != nil {
		return MapResult{}, err
	}
	defer rows.Close()
	result := MapResult{Items: make([]MapPoint, 0)}
	for rows.Next() {
		var point MapPoint
		if err := rows.Scan(&point.ID, &point.RideName, &point.RideSlug, &point.Name, &point.Date,
			&point.StartTime, &point.MeetupName, &point.Latitude, &point.Longitude, &point.RideTypes,
			&point.DropPolicy, &point.PaceKMH, &point.DistanceKM, &point.ElevationM, &result.Total); err != nil {
			return MapResult{}, err
		}
		if len(result.Items) < maxMapPoints {
			result.Items = append(result.Items, point)
		}
	}
	if err := rows.Err(); err != nil {
		return MapResult{}, err
	}
	result.Truncated = result.Total > len(result.Items)
	return result, nil
}

func (store *PostgresStore) mapPublicClusters(ctx context.Context, filter MapFilter) (MapResult, error) {
	cellSize := 360 / math.Pow(2, math.Floor(filter.Zoom)+5)
	rows, err := store.pool.Query(ctx, `
		SELECT avg(dates.meetup_latitude), avg(dates.meetup_longitude), count(*)::int,
		       sum(count(*)) OVER ()::int, count(*) OVER ()::int
		FROM ride_dates dates
		JOIN rides ON rides.id = dates.ride_id
		WHERE dates.deleted_at IS NULL AND dates.status = 'scheduled'
		  AND dates.meetup_latitude BETWEEN $2::double precision AND $4::double precision
		  AND (($1::double precision <= $3::double precision AND dates.meetup_longitude BETWEEN $1::double precision AND $3::double precision)
		       OR ($1::double precision > $3::double precision AND (dates.meetup_longitude >= $1::double precision OR dates.meetup_longitude <= $3::double precision)))
		  AND dates.ride_date >= $5::date AND dates.ride_date <= $6::date
		  AND rides.visibility = 'public' AND rides.published_at IS NOT NULL AND rides.deleted_at IS NULL
		  AND ($7 = '' OR (rides.name || ' ' || rides.city || ' ' || rides.description || ' ' || array_to_string(rides.tags, ' ')) ILIKE '%' || $7 || '%')
		  AND (cardinality($8::text[]) = 0 OR dates.ride_types && $8::text[])
		  AND (cardinality($9::smallint[]) = 0 OR EXTRACT(DOW FROM dates.ride_date)::smallint = ANY($9::smallint[]))
		  AND (cardinality($10::text[]) = 0
		    OR ('social' = ANY($10::text[]) AND dates.pace_kmh < 22)
		    OR ('steady' = ANY($10::text[]) AND dates.pace_kmh >= 22 AND dates.pace_kmh <= 28)
		    OR ('fast' = ANY($10::text[]) AND dates.pace_kmh > 28))
		  AND (cardinality($11::text[]) = 0
		    OR ('short' = ANY($11::text[]) AND dates.distance_km <= 30)
		    OR ('medium' = ANY($11::text[]) AND dates.distance_km > 30 AND dates.distance_km <= 60)
		    OR ('long' = ANY($11::text[]) AND dates.distance_km > 60))
		  AND (cardinality($12::text[]) = 0 OR dates.drop_policy = ANY($12::text[]))
		  AND (cardinality($13::text[]) = 0
		    OR ('early_morning' = ANY($13::text[]) AND dates.start_time < '08:00'::time)
		    OR ('morning' = ANY($13::text[]) AND dates.start_time >= '08:00'::time AND dates.start_time < '12:00'::time)
		    OR ('afternoon' = ANY($13::text[]) AND dates.start_time >= '12:00'::time AND dates.start_time < '17:00'::time)
		    OR ('evening' = ANY($13::text[]) AND dates.start_time >= '17:00'::time))
		GROUP BY floor(dates.meetup_latitude / $14), floor(dates.meetup_longitude / $14)
		ORDER BY count(*) DESC
		LIMIT $15
	`, filter.Bounds.West, filter.Bounds.South, filter.Bounds.East, filter.Bounds.North,
		filter.From, filter.To, filter.Query, filter.RideTypes, filter.Days, filter.Paces,
		filter.Distances, filter.DropPolicies, filter.TimeWindows, cellSize, maxMapPoints+1)
	if err != nil {
		return MapResult{}, err
	}
	defer rows.Close()
	result := MapResult{Items: []MapPoint{}, Clusters: make([]MapCluster, 0)}
	groupTotal := 0
	for rows.Next() {
		var cluster MapCluster
		if err := rows.Scan(&cluster.Latitude, &cluster.Longitude, &cluster.Count, &result.Total, &groupTotal); err != nil {
			return MapResult{}, err
		}
		if len(result.Clusters) < maxMapPoints {
			result.Clusters = append(result.Clusters, cluster)
		}
	}
	if err := rows.Err(); err != nil {
		return MapResult{}, err
	}
	result.Truncated = groupTotal > len(result.Clusters)
	return result, nil
}
