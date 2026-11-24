package routes

import (
	"context"
	"crypto/sha256"
	"encoding/json"
	"errors"
	"fmt"
	"strings"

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

// routeColumns is the full projection shared by every single-route read so
// scanRoute stays the one place that maps rows to SavedRoute.
const routeColumns = `routes.id::text, routes.name, routes.ride_type, routes.revision, routes.geometry,
		       COALESCE(routes.waypoints, '[]'::jsonb), COALESCE(routes.annotations, 'null'::jsonb),
		       COALESCE(routes.alternatives, 'null'::jsonb), routes.distance_m, routes.elevation_gain_m,
		       COALESCE(routes.slug, ''), routes.published_at, routes.variant_count`

func scanRoute(row pgx.Row) (SavedRoute, error) {
	var route SavedRoute
	err := row.Scan(&route.ID, &route.Name, &route.RideType, &route.Revision, &route.Geometry,
		&route.Waypoints, &route.Annotations, &route.Variants, &route.DistanceM, &route.ElevationGainM,
		&route.Slug, &route.PublishedAt, &route.OptionCount)
	if errors.Is(err, pgx.ErrNoRows) {
		return SavedRoute{}, ErrForbidden
	}
	if err != nil {
		return SavedRoute{}, err
	}
	route.PublicURL = publicURL(route.Slug, route.PublishedAt)
	return route, nil
}

func (store *PostgresStore) ListLibrary(ctx context.Context, owner Owner, q LibraryQuery) (LibraryPage, error) {
	q = q.Normalize()
	// ORDER BY is selected from fixed SQL, never interpolated from user input.
	order := "routes.created_at DESC, routes.id DESC"
	switch q.Sort {
	case "name":
		order = "lower(routes.name), routes.id"
	case "distance":
		order = "routes.distance_m, routes.id"
	case "climbing":
		order = "routes.elevation_gain_m, routes.id"
	}
	// Count and results use the same snapshot, including when routes are imported
	// or deleted while the library is loading.
	tx, err := store.pool.BeginTx(ctx, pgx.TxOptions{IsoLevel: pgx.RepeatableRead, AccessMode: pgx.ReadOnly})
	if err != nil {
		return LibraryPage{}, err
	}
	defer tx.Rollback(ctx)
	where := ` FROM routes
  WHERE ` + owner.column() + ` = $1 AND routes.deleted_at IS NULL
   AND ($2='' OR strpos(lower(routes.name),lower($2))>0)
   AND ($3='' OR routes.ride_type=$3)
   AND ($4=0 OR routes.distance_m >= $4::bigint*1000)
   AND ($5=0 OR routes.distance_m <= $5::bigint*1000)`
	var total int
	if err = tx.QueryRow(ctx, "SELECT count(*)"+where, owner.value(), q.Search, q.Activity, q.MinKM, q.MaxKM).Scan(&total); err != nil {
		return LibraryPage{}, err
	}
	page := LibraryPage{Total: total}
	q.Page = min(q.Page, page.TotalPages())
	page.Query = q
	page.HasNext = q.Page < page.TotalPages()
	rows, err := tx.Query(ctx, `
  SELECT routes.id::text, routes.name, routes.ride_type, routes.distance_m, routes.elevation_gain_m,
         COALESCE(routes.slug, ''), routes.published_at, routes.variant_count
 `+where+` ORDER BY `+order+` LIMIT $6 OFFSET $7`,
		owner.value(), q.Search, q.Activity, q.MinKM, q.MaxKM, LibraryPageSize, (q.Page-1)*LibraryPageSize)
	if err != nil {
		return LibraryPage{}, err
	}
	defer rows.Close()
	result := make([]SavedRoute, 0)
	for rows.Next() {
		var route SavedRoute
		if err := rows.Scan(&route.ID, &route.Name, &route.RideType, &route.DistanceM, &route.ElevationGainM, &route.Slug, &route.PublishedAt, &route.OptionCount); err != nil {
			return LibraryPage{}, err
		}
		route.PublicURL = publicURL(route.Slug, route.PublishedAt)
		result = append(result, route)
	}
	if err := rows.Err(); err != nil {
		return LibraryPage{}, err
	}
	page.Routes = result
	if err = tx.Commit(ctx); err != nil {
		return LibraryPage{}, err
	}
	return page, nil
}

func (store *PostgresStore) Get(ctx context.Context, owner Owner, routeID string) (SavedRoute, error) {
	return scanRoute(store.pool.QueryRow(ctx, `
		SELECT `+routeColumns+`
		FROM routes
		WHERE routes.id = $2 AND `+owner.column()+` = $1 AND routes.deleted_at IS NULL
	`, owner.value(), routeID))
}

func (store *PostgresStore) GetPublicBySlug(ctx context.Context, slug string) (SavedRoute, error) {
	return scanRoute(store.pool.QueryRow(ctx, `
		SELECT `+routeColumns+`
		FROM routes
		WHERE lower(routes.slug) = lower($1) AND routes.published_at IS NOT NULL AND routes.deleted_at IS NULL
	`, slug))
}

func (store *PostgresStore) PreviewGeometry(ctx context.Context, owner Owner, routeID string) (RoutePreview, error) {
	var preview RoutePreview
	err := store.pool.QueryRow(ctx, `
		SELECT routes.geometry, COALESCE(routes.annotations->'appearance'->>'color', '') FROM routes
		WHERE routes.id = $2 AND `+owner.column()+` = $1 AND routes.deleted_at IS NULL
	`, owner.value(), routeID).Scan(&preview.Geometry, &preview.Color)
	if errors.Is(err, pgx.ErrNoRows) {
		return RoutePreview{}, ErrForbidden
	}
	return preview, err
}

// CreateImportedTx lets background jobs commit the route and their outcome together.
// The caller owns the transaction; no network operations belong inside it.
// Exact owner/name/type/geometry matches may adopt an old random-key import,
// preserving its existing edits, variants and public link.
func CreateImportedTx(ctx context.Context, tx pgx.Tx, userID string, route SavedRoute) (SavedRoute, bool, error) {
	// Serialize source imports for this owner, including simultaneous sync tabs.
	if _, err := tx.Exec(ctx, "SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", "strava-import:"+userID); err != nil {
		return SavedRoute{}, false, err
	}
	var id string
	err := tx.QueryRow(ctx, `SELECT id::text FROM routes
  WHERE owner_id=$1 AND deleted_at IS NULL AND (creation_key=$2::uuid OR
   (name=$3 AND ride_type=$4 AND geometry=$5::jsonb AND substring(creation_key::text,15,1)='4'))
  ORDER BY (creation_key=$2::uuid) DESC, created_at, id LIMIT 1 FOR UPDATE`, userID, route.CreationKey, route.Name, route.RideType, route.Geometry).Scan(&id)
	existing := err == nil
	var saved SavedRoute
	if err == nil {
		saved, err = scanRoute(tx.QueryRow(ctx, `UPDATE routes SET creation_key=$3::uuid WHERE owner_id=$1 AND id=$2 RETURNING `+routeColumns, userID, id, route.CreationKey))
	} else if errors.Is(err, pgx.ErrNoRows) {
		saved, err = createRoute(ctx, tx, Owner{UserID: userID}, route)
	}
	if err != nil {
		return SavedRoute{}, false, err
	}
	return saved, existing, nil
}

type routeWriter interface {
	QueryRow(context.Context, string, ...any) pgx.Row
}

func (store *PostgresStore) Create(ctx context.Context, owner Owner, route SavedRoute) (SavedRoute, error) {
	if owner.UserID != "" || len(owner.GuestHash) != 32 {
		return createRoute(ctx, store.pool, owner, route)
	}
	tx, err := store.pool.Begin(ctx)
	if err != nil {
		return SavedRoute{}, err
	}
	defer tx.Rollback(ctx)
	if owner, err = claimedGuestOwner(ctx, tx, owner); err != nil {
		return SavedRoute{}, err
	}
	created, err := createRoute(ctx, tx, owner, route)
	if err != nil {
		return SavedRoute{}, err
	}
	return created, tx.Commit(ctx)
}

// guestClaimWindow covers guest requests already in flight when their browser
// signs in; later guest cookies are new owners again.
const guestClaimWindow = "5 minutes"

// claimedGuestOwner serializes a guest write with ClaimGuestRoutes and redirects
// it to the account when the guest was claimed moments ago. Without this, a save
// committing just after the claim would belong to a cookie the browser deleted.
func claimedGuestOwner(ctx context.Context, tx pgx.Tx, owner Owner) (Owner, error) {
	if err := lockGuestOwner(ctx, tx, owner.GuestHash); err != nil {
		return Owner{}, err
	}
	var userID string
	err := tx.QueryRow(ctx, `SELECT user_id::text FROM guest_claims
		WHERE guest_owner_hash=$1 AND claimed_at > now() - $2::interval`, owner.GuestHash, guestClaimWindow).Scan(&userID)
	if errors.Is(err, pgx.ErrNoRows) {
		return owner, nil
	}
	if err != nil {
		return Owner{}, err
	}
	return Owner{UserID: userID}, nil
}

func lockGuestOwner(ctx context.Context, tx pgx.Tx, hash []byte) error {
	_, err := tx.Exec(ctx, "SELECT pg_advisory_xact_lock(hashtextextended('retki-guest:' || encode($1::bytea, 'hex'), 0))", hash)
	return err
}

func createRoute(ctx context.Context, writer routeWriter, owner Owner, route SavedRoute) (SavedRoute, error) {
	created, err := scanRoute(writer.QueryRow(ctx, `
		INSERT INTO routes AS routes
		    (`+strings.TrimPrefix(owner.column(), "routes.")+`, name, ride_type, geometry, waypoints, annotations, distance_m, elevation_gain_m, alternatives, creation_key, creation_digest)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, COALESCE($9::jsonb, '[]'::jsonb), NULLIF($10,'')::uuid, $11)
		ON CONFLICT (`+strings.TrimPrefix(owner.column(), "routes.")+`, creation_key) DO NOTHING
		RETURNING `+routeColumns,
		owner.value(), route.Name, route.RideType, route.Geometry, route.Waypoints, route.Annotations,
		route.DistanceM, route.ElevationGainM, route.Variants, route.CreationKey, creationDigest(route)))
	if errors.Is(err, ErrForbidden) && route.CreationKey != "" {
		// A retried first save with the same key and content is idempotent;
		// a different payload under a used key is a conflict.
		var existingID string
		lookupErr := writer.QueryRow(ctx, `SELECT id::text FROM routes WHERE `+owner.column()+`=$1 AND creation_key=$2::uuid AND deleted_at IS NULL AND revision=1 AND creation_digest=$3`, owner.value(), route.CreationKey, creationDigest(route)).Scan(&existingID)
		if lookupErr == nil {
			return scanRoute(writer.QueryRow(ctx, `SELECT `+routeColumns+` FROM routes WHERE `+owner.column()+`=$1 AND id=$2 AND deleted_at IS NULL`, owner.value(), existingID))
		}
		return SavedRoute{}, ErrConflict
	}
	return created, err
}

func (store *PostgresStore) UpdateDrawn(ctx context.Context, owner Owner, routeID string, route SavedRoute) (SavedRoute, error) {
	updated, err := scanRoute(store.pool.QueryRow(ctx, `
		UPDATE routes AS routes
		SET name = $3, ride_type = $4, geometry = $5, waypoints = $6, annotations = $7,
		    distance_m = $8, elevation_gain_m = $9, alternatives = COALESCE($10::jsonb, routes.alternatives), updated_at = now()
		WHERE routes.id = $2 AND `+owner.column()+` = $1 AND routes.revision = $11 AND routes.deleted_at IS NULL
		RETURNING `+routeColumns,
		owner.value(), routeID, route.Name, route.RideType, route.Geometry, route.Waypoints, route.Annotations,
		route.DistanceM, route.ElevationGainM, route.Variants, route.Revision))
	if errors.Is(err, ErrForbidden) {
		if _, accessErr := store.Get(ctx, owner, routeID); accessErr == nil {
			return SavedRoute{}, ErrConflict
		}
	}
	return updated, err
}

func (store *PostgresStore) Archive(ctx context.Context, owner Owner, routeID string) error {
	return affectedOrForbidden(store.pool.Exec(ctx, `
		UPDATE routes SET deleted_at = now(), updated_at = now()
		WHERE routes.id = $2 AND `+owner.column()+` = $1 AND routes.deleted_at IS NULL
	`, owner.value(), routeID))
}

// SetPublished toggles the public page. A non-empty slug is only assigned when
// the route has none yet, so re-publishing restores the original link.
func (store *PostgresStore) SetPublished(ctx context.Context, owner Owner, routeID string, published bool, slug string) (SavedRoute, error) {
	route, err := scanRoute(store.pool.QueryRow(ctx, `
		UPDATE routes AS routes
		SET published_at = CASE WHEN $3 THEN COALESCE(routes.published_at, now()) ELSE NULL END,
		    slug = COALESCE(routes.slug, NULLIF($4, '')),
		    updated_at = now()
		WHERE routes.id = $2 AND `+owner.column()+` = $1 AND routes.deleted_at IS NULL
		RETURNING `+routeColumns,
		owner.value(), routeID, published, slug))
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) && pgErr.Code == "23505" {
		return SavedRoute{}, ErrSlugTaken
	}
	return route, err
}

// affectedOrForbidden reports ErrForbidden when a permission-scoped write matched no rows.
func affectedOrForbidden(command pgconn.CommandTag, err error) error {
	if err != nil {
		return err
	}
	if command.RowsAffected() == 0 {
		return ErrForbidden
	}
	return nil
}

func creationDigest(route SavedRoute) string {
	payload, _ := json.Marshal(struct {
		Name, RideType                             string
		Geometry, Waypoints, Annotations, Variants json.RawMessage
	}{route.Name, route.RideType, route.Geometry, route.Waypoints, route.Annotations, route.Variants})
	return fmt.Sprintf("%x", sha256.Sum256(payload))
}

// ClaimGuestRoutes moves guest routes into an account. Browser drafts keep their
// creation key across sign-in and sign-out, so an account may already hold the
// same key. The key only makes a retried first save idempotent; the moved route
// drops a colliding key instead of failing sign-in on a unique violation.
// The claim is recorded so guest saves still in flight follow it (see claimedGuestOwner).
func (store *PostgresStore) ClaimGuestRoutes(ctx context.Context, hash []byte, userID string) error {
	tx, err := store.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	if err := lockGuestOwner(ctx, tx, hash); err != nil {
		return err
	}
	if _, err := tx.Exec(ctx, `DELETE FROM guest_claims WHERE claimed_at < now() - $1::interval`, guestClaimWindow); err != nil {
		return err
	}
	if _, err := tx.Exec(ctx, `INSERT INTO guest_claims (guest_owner_hash, user_id) VALUES ($1, $2)
		ON CONFLICT (guest_owner_hash) DO UPDATE SET user_id=EXCLUDED.user_id, claimed_at=now()`, hash, userID); err != nil {
		return err
	}
	if _, err := tx.Exec(ctx, `UPDATE routes AS guest SET owner_id=$2, guest_owner_hash=NULL, updated_at=now(),
		creation_key = CASE WHEN EXISTS (SELECT 1 FROM routes AS account WHERE account.owner_id=$2 AND account.creation_key=guest.creation_key) THEN NULL ELSE guest.creation_key END
		WHERE guest.guest_owner_hash=$1 AND guest.owner_id IS NULL`, hash, userID); err != nil {
		return err
	}
	return tx.Commit(ctx)
}
