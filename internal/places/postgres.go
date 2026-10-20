package places

import (
	"context"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type PostgresStore struct {
	pool *pgxpool.Pool
}

func NewPostgresStore(pool *pgxpool.Pool) *PostgresStore {
	return &PostgresStore{pool: pool}
}

func (store *PostgresStore) ListPublic(ctx context.Context, filter Filter) (Page, error) {
	categories := make([]string, len(filter.Categories))
	for index, category := range filter.Categories {
		categories[index] = string(category)
	}
	latitude, longitude := 0.0, 0.0
	hasOrigin := filter.Latitude != nil && filter.Longitude != nil
	if hasOrigin {
		latitude, longitude = *filter.Latitude, *filter.Longitude
	}

	// Optional filters need a parameter-aware plan. Cache types, not a named
	// server plan that can degrade selective searches to broad generic scans.
	var total int
	err := store.pool.QueryRow(ctx, `
		SELECT count(*)
		FROM cycling_places
		WHERE active AND deleted_at IS NULL
		  AND (cardinality($1::text[]) = 0 OR category = ANY($1::text[]))
		  AND ($2 = '' OR (name || ' ' || city || ' ' || address) ILIKE '%' || $2 || '%')
		  AND ($7 OR $3 = '' OR city ILIKE '%' || $3 || '%' OR address ILIKE '%' || $3 || '%')
		  AND (NOT $7 OR (
		    ll_to_earth(latitude, longitude) <@ earth_box(ll_to_earth($4, $5), $6 * 1000)
		    AND earth_distance(ll_to_earth(latitude, longitude), ll_to_earth($4, $5)) <= $6 * 1000
		  ))
	`, pgx.QueryExecModeCacheDescribe, categories, filter.Query, filter.Near, latitude, longitude, filter.RadiusKM, hasOrigin).Scan(&total)
	if err != nil {
		return Page{}, err
	}

	rows, err := store.pool.Query(ctx, `
		SELECT id::text, category, name, address, city, website_url, latitude, longitude,
		       CASE WHEN $7 THEN
		         earth_distance(ll_to_earth(latitude, longitude), ll_to_earth($4, $5)) / 1000.0
		       END AS distance_km
		FROM cycling_places
		WHERE active AND deleted_at IS NULL
		  AND (cardinality($1::text[]) = 0 OR category = ANY($1::text[]))
		  AND ($2 = '' OR (name || ' ' || city || ' ' || address) ILIKE '%' || $2 || '%')
		  AND ($7 OR $3 = '' OR city ILIKE '%' || $3 || '%' OR address ILIKE '%' || $3 || '%')
		  AND (NOT $7 OR (
		    ll_to_earth(latitude, longitude) <@ earth_box(ll_to_earth($4, $5), $6 * 1000)
		    AND earth_distance(ll_to_earth(latitude, longitude), ll_to_earth($4, $5)) <= $6 * 1000
		  ))
		ORDER BY distance_km NULLS LAST, lower(name), id
		LIMIT $8 OFFSET $9
	`, pgx.QueryExecModeCacheDescribe, categories, filter.Query, filter.Near, latitude, longitude, filter.RadiusKM, hasOrigin, filter.Limit, filter.Offset)
	if err != nil {
		return Page{}, err
	}
	defer rows.Close()

	page := Page{Items: make([]Place, 0), Total: total, Limit: filter.Limit, Offset: filter.Offset}
	for rows.Next() {
		var place Place
		if err := rows.Scan(&place.ID, &place.Category, &place.Name, &place.Address, &place.City,
			&place.WebsiteURL, &place.Latitude, &place.Longitude, &place.DistanceKM); err != nil {
			return Page{}, err
		}
		page.Items = append(page.Items, place)
	}
	return page, rows.Err()
}
