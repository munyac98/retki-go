package places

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

func (store *PostgresStore) ListPublic(ctx context.Context, filter Filter) (Page, error) {
	categories := make([]string, len(filter.Categories))
	for index, category := range filter.Categories {
		categories[index] = string(category)
	}

	var total int
	err := store.pool.QueryRow(ctx, `
		SELECT count(*)
		FROM cycling_places
		WHERE active AND deleted_at IS NULL
		  AND (cardinality($1::text[]) = 0 OR category = ANY($1::text[]))
		  AND ($2 = '' OR name ILIKE '%' || $2 || '%' OR city ILIKE '%' || $2 || '%' OR address ILIKE '%' || $2 || '%')
		  AND ($3 = '' OR city ILIKE '%' || $3 || '%' OR address ILIKE '%' || $3 || '%')
	`, categories, filter.Query, filter.Near).Scan(&total)
	if err != nil {
		return Page{}, err
	}

	rows, err := store.pool.Query(ctx, `
		SELECT id::text, category, name, address, city, website_url, latitude, longitude
		FROM cycling_places
		WHERE active AND deleted_at IS NULL
		  AND (cardinality($1::text[]) = 0 OR category = ANY($1::text[]))
		  AND ($2 = '' OR name ILIKE '%' || $2 || '%' OR city ILIKE '%' || $2 || '%' OR address ILIKE '%' || $2 || '%')
		  AND ($3 = '' OR city ILIKE '%' || $3 || '%' OR address ILIKE '%' || $3 || '%')
		ORDER BY lower(name), id
		LIMIT $4 OFFSET $5
	`, categories, filter.Query, filter.Near, filter.Limit, filter.Offset)
	if err != nil {
		return Page{}, err
	}
	defer rows.Close()

	page := Page{Items: make([]Place, 0), Total: total, Limit: filter.Limit, Offset: filter.Offset}
	for rows.Next() {
		var place Place
		if err := rows.Scan(&place.ID, &place.Category, &place.Name, &place.Address, &place.City,
			&place.WebsiteURL, &place.Latitude, &place.Longitude); err != nil {
			return Page{}, err
		}
		page.Items = append(page.Items, place)
	}
	return page, rows.Err()
}
