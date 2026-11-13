package strava

import (
	"context"
	"errors"
	"strconv"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
)

type CatalogueRoute struct {
	ID       string  `json:"id"`
	Name     string  `json:"name"`
	Distance float64 `json:"distance"`
	Gain     float64 `json:"gain"`
	Imported bool    `json:"imported"`
	Deleted  bool    `json:"deleted"`
	RouteID  string  `json:"routeID"`
}
type Catalogue struct {
	Routes      []CatalogueRoute `json:"routes"`
	Page        int              `json:"page"`
	Pages       int              `json:"pages"`
	Total       int              `json:"total"`
	Complete    bool             `json:"complete"`
	Expired     bool             `json:"expired"`
	Discovering bool             `json:"discovering"`
}

func (s *Service) Catalogue(ctx context.Context, owner, search string, page int) (Catalogue, error) {
	result := Catalogue{Routes: []CatalogueRoute{}, Page: page, Pages: 1}
	if page < 1 || page > 500 || len(search) > 100 {
		return result, ErrJobInput
	}
	tx, err := s.pool.BeginTx(ctx, pgx.TxOptions{IsoLevel: pgx.RepeatableRead, AccessMode: pgx.ReadOnly})
	if err != nil {
		return result, err
	}
	defer tx.Rollback(ctx)
	var account int64
	if err = tx.QueryRow(ctx, `SELECT athlete_id FROM strava_connections WHERE user_id=$1 AND granted_scope='read_all'`, owner).Scan(&account); errors.Is(err, pgx.ErrNoRows) {
		return result, ErrReconnect
	} else if err != nil {
		return result, err
	}
	var done bool
	var discovered int
	var updated time.Time
	var state string
	err = tx.QueryRow(ctx, `SELECT discovery_done,discovered,updated_at,state FROM sync_jobs WHERE owner_id=$1 AND account_id=$2 AND mode IN ('all','catalogue') ORDER BY created_at DESC LIMIT 1`, owner, account).Scan(&done, &discovered, &updated, &state)
	if err != nil && !errors.Is(err, pgx.ErrNoRows) {
		return result, err
	}
	result.Discovering = err == nil && !done && state != "failed" && state != "cancelled"
	var cached int
	if err = tx.QueryRow(ctx, `SELECT count(*) FROM strava_catalogue WHERE owner_id=$1 AND account_id=$2 AND expires_at>now()`, owner, account).Scan(&cached); err != nil {
		return result, err
	}
	result.Complete = done && cached == discovered && time.Since(updated) < 5*time.Minute
	result.Expired = !result.Complete && !result.Discovering
	const where = ` FROM strava_catalogue c WHERE c.owner_id=$1 AND c.account_id=$2 AND c.expires_at>now() AND ($3='' OR strpos(lower(c.name),lower($3))>0)`
	if err = tx.QueryRow(ctx, `SELECT count(*)`+where, owner, account, strings.TrimSpace(search)).Scan(&result.Total); err != nil {
		return result, err
	}
	result.Pages = max(1, (result.Total+19)/20)
	result.Page = min(page, result.Pages)
	rows, err := tx.Query(ctx, `SELECT c.source_id,c.name,c.distance,c.gain`+where+` ORDER BY lower(c.name),c.source_id LIMIT 20 OFFSET $4`, owner, account, strings.TrimSpace(search), (result.Page-1)*20)
	if err != nil {
		return result, err
	}
	type entry struct {
		id    int64
		route CatalogueRoute
	}
	entries := []entry{}
	for rows.Next() {
		var e entry
		if err = rows.Scan(&e.id, &e.route.Name, &e.route.Distance, &e.route.Gain); err != nil {
			rows.Close()
			return result, err
		}
		entries = append(entries, e)
	}
	rows.Close()
	if err = rows.Err(); err != nil {
		return result, err
	}
	keys := make([]string, 0, len(entries))
	ids := make([]string, 0, len(entries))
	for _, e := range entries {
		keys = append(keys, stableKey(owner, account, e.id))
		ids = append(ids, strconv.FormatInt(e.id, 10))
	}
	matches := map[string]CatalogueRoute{}
	if len(entries) > 0 {
		saved, err := tx.Query(ctx, `SELECT r.id::text,r.deleted_at IS NOT NULL,COALESCE(s.source_id,''),COALESCE(r.creation_key::text,'') FROM routes r LEFT JOIN route_sources s ON s.route_id=r.id AND s.owner_id=$1 AND s.provider='strava' AND s.account_id=$4 WHERE r.owner_id=$1 AND (r.creation_key=ANY($2::uuid[]) OR s.source_id=ANY($3::text[]))`, owner, keys, ids, strconv.FormatInt(account, 10))
		if err != nil {
			return result, err
		}
		for saved.Next() {
			var r CatalogueRoute
			var source, key string
			if err = saved.Scan(&r.RouteID, &r.Deleted, &source, &key); err != nil {
				saved.Close()
				return result, err
			}
			r.Imported = true
			if source != "" {
				matches[source] = r
			}
			if key != "" {
				matches[key] = r
			}
		}
		saved.Close()
		if err = saved.Err(); err != nil {
			return result, err
		}
	}
	for _, e := range entries {
		e.route.ID = strconv.FormatInt(e.id, 10)
		existing, ok := matches[e.route.ID]
		if !ok {
			existing = matches[stableKey(owner, account, e.id)]
		}
		e.route.Imported = existing.Imported
		e.route.Deleted = existing.Deleted
		e.route.RouteID = existing.RouteID
		result.Routes = append(result.Routes, e.route)
	}

	return result, tx.Commit(ctx)
}
