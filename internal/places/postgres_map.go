package places

import "context"

func (store *PostgresStore) MapPublic(ctx context.Context, filter MapFilter) (MapResult, error) {
	categories := make([]string, len(filter.Categories))
	for index, category := range filter.Categories {
		categories[index] = string(category)
	}
	rows, err := store.pool.Query(ctx, `
		SELECT id::text, category, name, address, city, website_url, latitude, longitude,
		       count(*) OVER ()
		FROM cycling_places
		WHERE active AND deleted_at IS NULL
		  AND latitude BETWEEN $2::double precision AND $4::double precision
		  AND (($1::double precision <= $3::double precision AND longitude BETWEEN $1::double precision AND $3::double precision)
		       OR ($1::double precision > $3::double precision AND (longitude >= $1::double precision OR longitude <= $3::double precision)))
		  AND (cardinality($5::text[]) = 0 OR category = ANY($5::text[]))
		  AND ($6 = '' OR (name || ' ' || city || ' ' || address) ILIKE '%' || $6 || '%')
		ORDER BY lower(name), id
		LIMIT $7
	`, filter.Bounds.West, filter.Bounds.South, filter.Bounds.East, filter.Bounds.North,
		categories, filter.Query, maxMapPlaces+1)
	if err != nil {
		return MapResult{}, err
	}
	defer rows.Close()
	result := MapResult{Items: make([]Place, 0)}
	for rows.Next() {
		var place Place
		if err := rows.Scan(&place.ID, &place.Category, &place.Name, &place.Address, &place.City,
			&place.WebsiteURL, &place.Latitude, &place.Longitude, &result.Total); err != nil {
			return MapResult{}, err
		}
		if len(result.Items) < maxMapPlaces {
			result.Items = append(result.Items, place)
		}
	}
	if err := rows.Err(); err != nil {
		return MapResult{}, err
	}
	result.Truncated = result.Total > len(result.Items)
	return result, nil
}
