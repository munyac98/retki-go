package strava

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"math/rand/v2"
	"strconv"
	"sync"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/munyac98/retki-go/internal/routes"
	"go.opentelemetry.io/otel"
	"go.opentelemetry.io/otel/attribute"
	"go.opentelemetry.io/otel/metric"
)

const leaseDuration = 90 * time.Second
const stepTimeout = 40 * time.Second // Always shorter than the lease; late attempts cannot commit.
type claim struct {
	ID, Owner, Generation, Token, Mode string
	Account                            int64
	Page, DiscoveryAttempts            int
	DiscoveryDone, Cancel              bool
	Source                             int64
	Attempts                           int
}
type failure struct {
	code, message           string
	retry, reconnect, quota bool
	at                      time.Time
}

// StartSync starts bounded workers and one listener. Stop cancels downloads and waits
// before the application closes its pool. Queued work remains in PostgreSQL.
func (s *Service) StartSync(parent context.Context, logger *slog.Logger) (func(), error) {
	ctx, cancel := context.WithCancel(parent)
	s.syncDone = ctx.Done()
	meter := otel.Meter("github.com/munyac98/retki-go/strava")
	attempts, err := meter.Int64Counter("retki.sync.attempts")
	if err != nil {
		cancel()
		return nil, err
	}
	duration, err := meter.Float64Histogram("retki.sync.duration", metric.WithUnit("s"))
	if err != nil {
		cancel()
		return nil, err
	}
	queued, err := meter.Float64Gauge("retki.sync.oldest_queued_seconds", metric.WithUnit("s"))
	if err != nil {
		cancel()
		return nil, err
	}
	states, err := meter.Int64Gauge("retki.sync.items", metric.WithUnit("{item}"))
	if err != nil {
		cancel()
		return nil, err
	}
	quotas, err := meter.Int64Gauge("retki.strava.quota_remaining", metric.WithUnit("{request}"))
	if err != nil {
		cancel()
		return nil, err
	}
	var wg sync.WaitGroup
	wg.Add(1)
	go func() { defer wg.Done(); s.listenSync(ctx, logger) }()
	for i := 0; i < positive(s.client.config.Workers, 2); i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			timer := time.NewTicker(time.Second)
			defer timer.Stop()
			for ctx.Err() == nil {
				started := time.Now()
				c, err := s.claimJob(ctx)
				if err != nil && ctx.Err() == nil {
					logger.Error("sync work claim failed", "error_type", safeErrorType(err))
				}
				if err == nil && c != nil {
					stepCtx, stop := context.WithTimeout(backgroundRequest(ctx), stepTimeout)
					outcome := s.processClaim(stepCtx, *c, logger)
					stop()
					attempts.Add(ctx, 1, metric.WithAttributes(attribute.String("outcome", outcome)))
					duration.Record(ctx, time.Since(started).Seconds())
					continue
				}
				select {
				case <-ctx.Done():
					return
				case <-s.hub.work:
				case <-timer.C:
				}
			}
		}()
	}
	wg.Add(1)
	go func() {
		defer wg.Done()
		ticker := time.NewTicker(time.Minute)
		defer ticker.Stop()
		for {
			maintenance, cancelStep := context.WithTimeout(ctx, 10*time.Second)
			if err := s.maintainSync(maintenance, queued, states, quotas); err != nil && ctx.Err() == nil {
				logger.Error("sync maintenance failed", "error_type", safeErrorType(err))
			}
			cancelStep()
			select {
			case <-ctx.Done():
				return
			case <-ticker.C:
			}
		}
	}()
	return func() { cancel(); wg.Wait() }, nil
}
func safeErrorType(err error) string {
	var pg *pgconn.PgError
	if errors.As(err, &pg) {
		return "postgres_" + pg.Code
	}
	return fmt.Sprintf("%T", err)
}
func (s *Service) maintainSync(ctx context.Context, queued metric.Float64Gauge, states, quotas metric.Int64Gauge) error {
	if _, err := s.pool.Exec(ctx, `DELETE FROM strava_catalogue WHERE expires_at<now(); DELETE FROM sync_events WHERE created_at<now()-interval '7 days'; DELETE FROM sync_jobs WHERE finished_at<now()-interval '30 days'`); err != nil {
		return err
	}
	var age float64
	if err := s.pool.QueryRow(ctx, `SELECT COALESCE(EXTRACT(EPOCH FROM now()-min(created_at)),0)::float8 FROM sync_jobs WHERE finished_at IS NULL`).Scan(&age); err != nil {
		return err
	}
	queued.Record(ctx, age)
	rows, err := s.pool.Query(ctx, `SELECT i.state,count(*) FROM sync_job_items i JOIN sync_jobs j ON j.id=i.job_id WHERE j.finished_at IS NULL GROUP BY i.state`)
	if err != nil {
		return err
	}
	values := map[string]int64{}
	for rows.Next() {
		var state string
		var count int64
		if err = rows.Scan(&state, &count); err != nil {
			rows.Close()
			return err
		}
		values[state] = count
	}
	rows.Close()
	if err = rows.Err(); err != nil {
		return err
	}
	for _, state := range []string{"queued", "running", "retrying", "failed", "imported", "skipped", "cancelled"} {
		states.Record(ctx, values[state], metric.WithAttributes(attribute.String("state", state)))
	}
	qs, err := s.client.budget.snapshot(ctx)
	if err != nil {
		return err
	}
	for _, q := range qs {
		quotas.Record(ctx, int64(max(0, q.Limit-q.Used)), metric.WithAttributes(attribute.String("budget", q.Name)))
	}
	return nil
}
func (s *Service) claimJob(ctx context.Context) (*claim, error) {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback(ctx)

	var c claim
	err = tx.QueryRow(ctx, `SELECT id::text,owner_id::text,account_id,connection_generation::text,mode,discovery_page,discovery_done,discovery_attempts,cancel_requested FROM sync_jobs WHERE application_id=$1 AND finished_at IS NULL AND (state<>'reconnect' OR cancel_requested) AND next_attempt_at<=now() AND (lease_until IS NULL OR lease_until<now()) ORDER BY last_worked_at,created_at FOR UPDATE SKIP LOCKED LIMIT 1`, s.client.budget.application).Scan(&c.ID, &c.Owner, &c.Account, &c.Generation, &c.Mode, &c.Page, &c.DiscoveryDone, &c.DiscoveryAttempts, &c.Cancel)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	var slot int
	err = tx.QueryRow(ctx, `SELECT id FROM sync_worker_slots WHERE id<=$1 AND (job_id IS NULL OR lease_until<now()) ORDER BY id FOR UPDATE SKIP LOCKED LIMIT 1`, positive(s.client.config.Workers, 2)).Scan(&slot)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}

	c.Token = uuid.NewString()
	if c.DiscoveryDone && !c.Cancel {
		err = tx.QueryRow(ctx, `SELECT source_id,attempts FROM sync_job_items WHERE job_id=$1 AND state IN ('queued','retrying','running') AND next_attempt_at<=now() ORDER BY (state='retrying') DESC,next_attempt_at,source_id LIMIT 1 FOR UPDATE`, c.ID).Scan(&c.Source, &c.Attempts)
		if err != nil && !errors.Is(err, pgx.ErrNoRows) {
			return nil, err
		}
		if c.Source != 0 {
			if _, err = tx.Exec(ctx, `UPDATE sync_job_items SET state='running',updated_at=now() WHERE job_id=$1 AND source_id=$2`, c.ID, c.Source); err != nil {
				return nil, err
			}
		}
	}
	_, err = tx.Exec(ctx, `UPDATE sync_jobs SET state='running',lease_token=$2,lease_until=now()+interval '90 seconds',last_worked_at=now() WHERE id=$1`, c.ID, c.Token)
	if err != nil {
		return nil, err
	}
	if _, err = tx.Exec(ctx, `UPDATE sync_worker_slots SET job_id=$2,lease_token=$3,lease_until=now()+interval '90 seconds' WHERE id=$1`, slot, c.ID, c.Token); err != nil {
		return nil, err
	}

	if err = emitSync(ctx, tx, c.ID, "running"); err != nil {
		return nil, err
	}
	if err = tx.Commit(ctx); err != nil {
		return nil, err
	}
	return &c, nil
}
func (s *Service) processClaim(ctx context.Context, c claim, logger *slog.Logger) string {
	started := time.Now()
	stage := "check_source"
	var err error
	if c.Cancel {
		err = s.finishStep(ctx, c, nil, nil, nil)
	} else if !c.DiscoveryDone && c.Page > 500 {
		err = ErrCatalogueLimit
	} else if !c.DiscoveryDone {
		stage = "discover_routes"
		var page RoutePage
		page, err = s.listRoutes(ctx, c.Owner, c.Page, false)
		if err == nil {
			err = s.finishStep(ctx, c, &page, nil, nil)
		}
	} else if c.Source == 0 {
		err = s.finishStep(ctx, c, nil, nil, nil)
	} else {
		var exists bool
		exists, err = s.sourceExists(ctx, c)
		if err == nil && exists {
			err = s.finishStep(ctx, c, nil, nil, nil)
		} else if err == nil {
			stage = "download_gpx"
			var remote Route
			var bytes []byte
			remote, bytes, err = s.RouteGPX(ctx, c.Owner, c.Source)
			if err == nil {
				stage = "validate_gpx"
				var prepared routes.SavedRoute
				prepared, err = routes.PrepareImport(remote.Name, remote.RideType(), bytes, stableKey(c.Owner, c.Account, c.Source))
				if err != nil {
					err = &invalidImport{err}
				} else {
					stage = "save_route"
					err = s.finishStep(ctx, c, nil, &prepared, nil)
				}
			}
		}
	}
	if err == nil {
		return "completed"
	}
	if errors.Is(err, errLostLease) {
		return "superseded"
	}
	f := classifyFailure(err, time.Now(), c.Attempts+1)
	if stage == "discover_routes" {
		f = classifyFailure(err, time.Now(), c.DiscoveryAttempts+1)
	}
	if errors.Is(ctx.Err(), context.Canceled) {
		f = failure{code: "interrupted", message: "Processing was interrupted; scheduled to resume.", retry: true, at: time.Now().Add(time.Second)}
	}
	logger.Warn("Strava sync attempt did not complete", "operation", "strava_route_import", "job_id", c.ID, "source_id", strconv.FormatInt(c.Source, 10), "stage", stage, "attempt", c.Attempts+1, "http_status", providerStatus(err), "duration_ms", time.Since(started).Milliseconds(), "error_code", f.code, "error_type", safeErrorType(err), "next_attempt_at", f.at)
	// Record even when shutdown cancelled the network context. A failed write leaves
	// the lease to expire; no successful route can escape the atomic commit.
	recordCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	if saveErr := s.finishStep(recordCtx, c, nil, nil, &f); saveErr != nil && !errors.Is(saveErr, errLostLease) {
		logger.Error("sync outcome persistence failed", "job_id", c.ID, "error_type", safeErrorType(saveErr))
	}
	return f.code
}

type invalidImport struct{ cause error }

func (e *invalidImport) Error() string { return "The GPX cannot be imported." }
func classifyFailure(err error, now time.Time, attempt int) failure {
	var wait *BudgetWait
	if errors.As(err, &wait) {
		return failure{code: "rate_limited", message: "Waiting for Strava's request allowance.", quota: true, at: wait.Until}
	}
	if errors.Is(err, ErrReconnect) || errors.Is(err, ErrNotConnected) || errors.Is(err, ErrRoutePermission) {
		return failure{code: "reconnect_required", message: "Reconnect the same Strava account and allow private route access to resume.", reconnect: true}
	}
	var invalid *invalidImport
	if errors.As(err, &invalid) {
		message := invalid.cause.Error()
		if errors.Is(invalid.cause, routes.ErrInvalidGPX) {
			message = "The downloaded file is not valid GPX, or contains invalid coordinates or elevation."
		}
		if errors.Is(invalid.cause, routes.ErrInvalidInput) {
			message = "The route details or geometry are invalid and cannot be saved."
		}
		return failure{code: "invalid_gpx", message: message}
	}
	if errors.Is(err, ErrCatalogueLimit) {
		return failure{code: "catalogue_limit", message: "The scan reached the 10,000-route limit. Import a selection or contact support."}
	}
	if errors.Is(err, ErrRouteUnavailable) {
		return failure{code: "route_unavailable", message: "Only cycling routes owned by your connected Strava account can be imported."}
	}
	if errors.Is(err, ErrRouteTooLarge) {
		return failure{code: "file_too_large", message: "This route exceeds the 8 MiB GPX limit."}
	}
	var api *APIError
	if errors.As(err, &api) {
		switch api.Status {
		case 429:
			at := api.RetryAt
			if !at.After(now) {
				_, at = quotaWindow(now, false)
				at = at.Add(2 * time.Second)
			}
			return failure{code: "rate_limited", message: "Waiting for Strava's request allowance.", quota: true, at: at}
		case 403:
			return failure{code: "permission_denied", message: "Strava denied access to this route. Check its permissions before retrying."}
		case 404, 410:
			return failure{code: "route_unavailable", message: "This route was removed or is no longer available on Strava."}
		}
		if api.Status < 500 {
			return failure{code: "provider_rejected", message: "Strava rejected this route request. Check the route on Strava before retrying."}
		}
	}
	code := "temporary_failure"
	message := "Strava is temporarily unavailable; retry scheduled."
	var network *TransportError
	if !errors.As(err, &network) && !errors.As(err, &api) {
		code = "service_unavailable"
		message = "Retki could not complete this operation; retry scheduled."
	}
	return failure{code: code, message: message, retry: true, at: retryTime(now, attempt, rand.Float64())}
}
func retryTime(now time.Time, attempt int, jitter float64) time.Time {
	base := min(60, 2<<min(max(0, attempt-1), 5))
	return now.Add(time.Duration(float64(base) * (0.75 + jitter*.5) * float64(time.Second)))
}
func (s *Service) sourceExists(ctx context.Context, c claim) (bool, error) {
	var exists bool
	err := s.pool.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM route_sources WHERE owner_id=$1 AND provider='strava' AND account_id=$2 AND source_id=$3) OR EXISTS(SELECT 1 FROM routes WHERE owner_id=$1 AND creation_key=$4::uuid)`, c.Owner, strconv.FormatInt(c.Account, 10), strconv.FormatInt(c.Source, 10), stableKey(c.Owner, c.Account, c.Source)).Scan(&exists)
	return exists, err
}
func (s *Service) finishStep(ctx context.Context, c claim, page *RoutePage, prepared *routes.SavedRoute, f *failure) error {
	// Coordinate with reconnect/disconnect before locking the job or saving a route.
	tx, err := s.lock(ctx, c.Owner)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	var cancel bool
	err = tx.QueryRow(ctx, `SELECT cancel_requested FROM sync_jobs WHERE id=$1 AND lease_token=$2 AND lease_until>now() FOR UPDATE`, c.ID, c.Token).Scan(&cancel)
	if errors.Is(err, pgx.ErrNoRows) {
		return errLostLease
	}
	if err != nil {
		return err
	}
	var valid bool
	if err = tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM strava_connections WHERE user_id=$1 AND athlete_id=$2 AND generation=$3::uuid AND granted_scope='read_all')`, c.Owner, c.Account, c.Generation).Scan(&valid); err != nil {
		return err
	}
	if !valid {
		f = &failure{code: "reconnect_required", message: "Reconnect the same Strava account to resume.", reconnect: true}
		page = nil
		prepared = nil
	}
	if cancel && c.Source == 0 {
		if err = finishCancelled(ctx, tx, c.ID); err != nil {
			return err
		}
	} else {
		if f != nil {
			if err = s.recordFailure(ctx, tx, c, *f); err != nil {
				return err
			}
		} else if page != nil {
			if err = s.recordDiscovery(ctx, tx, c, *page); err != nil {
				return err
			}
		} else if c.Source != 0 {
			if err = s.saveItem(ctx, tx, c, prepared); err != nil {
				return err
			}
		}
		if cancel {
			if err = finishCancelled(ctx, tx, c.ID); err != nil {
				return err
			}
		} else if err = s.scheduleNext(ctx, tx, c.ID); err != nil {
			return err
		}
	}
	if _, err = tx.Exec(ctx, `UPDATE sync_worker_slots SET job_id=NULL,lease_token=NULL,lease_until=NULL WHERE job_id=$1 AND lease_token=$2`, c.ID, c.Token); err != nil {
		return err
	}

	if err = emitSync(ctx, tx, c.ID, "progress"); err != nil {
		return err
	}
	return tx.Commit(ctx)
}
func (s *Service) recordFailure(ctx context.Context, tx pgx.Tx, c claim, f failure) error {
	if f.reconnect {
		if _, err := tx.Exec(ctx, `DELETE FROM strava_catalogue WHERE owner_id=$1`, c.Owner); err != nil {
			return err
		}
	}
	if f.code == "route_unavailable" || f.code == "permission_denied" {
		if _, err := tx.Exec(ctx, `DELETE FROM strava_catalogue WHERE owner_id=$1 AND source_id=$2`, c.Owner, c.Source); err != nil {
			return err
		}
	}
	state := "failed"
	next := time.Now()
	if !f.at.IsZero() {
		next = f.at
	}
	attempts := c.Attempts
	if c.Source == 0 {
		attempts = c.DiscoveryAttempts
	}
	if !f.quota && !f.reconnect && f.code != "interrupted" {
		attempts++
	}
	if f.retry && attempts < positive(s.client.config.MaxAttempts, 5) {
		state = "retrying"
	}
	if f.quota {
		state = "waiting"
	}
	if f.reconnect {
		state = "reconnect"
	}
	if state == "failed" && f.retry {
		f.message = "Repeated temporary failures exhausted automatic retries. Retry failed items when the service is available."
	}
	if c.Source != 0 {
		itemState := state
		if state == "waiting" || state == "reconnect" {
			itemState = "queued"
		}
		if _, err := tx.Exec(ctx, `UPDATE sync_job_items SET state=$3,attempts=$4,next_attempt_at=$5,error_code=$6,error_message=$7,updated_at=now() WHERE job_id=$1 AND source_id=$2`, c.ID, c.Source, itemState, attempts, next, f.code, f.message); err != nil {
			return err
		}
	} else {
		if _, err := tx.Exec(ctx, `UPDATE sync_jobs SET discovery_attempts=$2 WHERE id=$1`, c.ID, attempts); err != nil {
			return err
		}
	}
	_, err := tx.Exec(ctx, `UPDATE sync_jobs SET state=$2,next_attempt_at=$3,error_code=$4,error_message=$5,finished_at=CASE WHEN $2='failed' AND $6 THEN now() ELSE finished_at END WHERE id=$1`, c.ID, state, next, f.code, f.message, c.Source == 0)
	return err
}
func (s *Service) recordDiscovery(ctx context.Context, tx pgx.Tx, c claim, page RoutePage) error {
	for _, route := range page.Routes {
		if _, err := tx.Exec(ctx, `INSERT INTO strava_catalogue(owner_id,account_id,source_id,name,distance,gain,expires_at) VALUES($1,$2,$3,$4,$5,$6,now()+interval '5 minutes') ON CONFLICT(owner_id,account_id,source_id) DO UPDATE SET name=EXCLUDED.name,distance=EXCLUDED.distance,gain=EXCLUDED.gain,expires_at=EXCLUDED.expires_at`, c.Owner, c.Account, route.ID, route.Name, route.Distance, route.Gain); err != nil {
			return err
		}
		itemState := "queued"
		if c.Mode == "catalogue" {
			itemState = "skipped"
		}
		if _, err := tx.Exec(ctx, `INSERT INTO sync_job_items(job_id,source_id,state) VALUES($1,$2,$3) ON CONFLICT DO NOTHING`, c.ID, route.ID, itemState); err != nil {
			return err
		}
	}
	if _, err := tx.Exec(ctx, `UPDATE strava_catalogue SET expires_at=now()+interval '5 minutes' WHERE owner_id=$1 AND account_id=$2`, c.Owner, c.Account); err != nil {
		return err
	}
	_, err := tx.Exec(ctx, `UPDATE sync_jobs SET discovery_page=discovery_page+1,discovery_done=$2,discovery_attempts=0,discovered=(SELECT count(*) FROM sync_job_items WHERE job_id=$1),state='queued',error_code='',error_message='',next_attempt_at=now() WHERE id=$1`, c.ID, !page.HasNext)
	return err
}
func (s *Service) saveItem(ctx context.Context, tx pgx.Tx, c claim, prepared *routes.SavedRoute) error {
	source := strconv.FormatInt(c.Source, 10)
	account := strconv.FormatInt(c.Account, 10)
	var routeID string
	err := tx.QueryRow(ctx, `SELECT route_id::text FROM route_sources WHERE owner_id=$1 AND provider='strava' AND account_id=$2 AND source_id=$3`, c.Owner, account, source).Scan(&routeID)
	if errors.Is(err, pgx.ErrNoRows) {
		err = tx.QueryRow(ctx, `SELECT id::text FROM routes WHERE owner_id=$1 AND creation_key=$2::uuid`, c.Owner, stableKey(c.Owner, c.Account, c.Source)).Scan(&routeID)
	}
	existing := err == nil
	if err != nil && !errors.Is(err, pgx.ErrNoRows) {
		return err
	}
	if !existing {
		if prepared == nil {
			return errors.New("existing Strava import no longer exists")
		}
		saved, reused, err := routes.CreateImportedTx(ctx, tx, c.Owner, *prepared)
		if err != nil {
			return err
		}
		routeID = saved.ID
		existing = reused
	}
	if _, err = tx.Exec(ctx, `INSERT INTO route_sources(owner_id,provider,account_id,source_id,route_id) VALUES($1,'strava',$2,$3,$4) ON CONFLICT(owner_id,provider,account_id,source_id) DO UPDATE SET checked_at=now()`, c.Owner, account, source, routeID); err != nil {
		return err
	}
	state := "imported"
	if existing {
		state = "skipped"
	}
	attempts := c.Attempts
	if prepared != nil {
		attempts++
	}
	_, err = tx.Exec(ctx, `UPDATE sync_job_items SET state=$3,route_id=$4,error_code='',error_message='',attempts=$5,updated_at=now() WHERE job_id=$1 AND source_id=$2`, c.ID, c.Source, state, routeID, attempts)
	return err
}
func (s *Service) scheduleNext(ctx context.Context, tx pgx.Tx, id string) error {
	var discovery, cancel bool
	var state string
	var next time.Time
	var finished *time.Time
	if err := tx.QueryRow(ctx, `SELECT discovery_done,cancel_requested,state,next_attempt_at,finished_at FROM sync_jobs WHERE id=$1`, id).Scan(&discovery, &cancel, &state, &next, &finished); err != nil {
		return err
	}
	if state == "reconnect" || finished != nil {
		_, err := tx.Exec(ctx, `UPDATE sync_jobs SET lease_token=NULL,lease_until=NULL WHERE id=$1`, id)
		return err
	}
	if discovery {
		var remaining, failed int
		var due *time.Time
		if err := tx.QueryRow(ctx, `SELECT count(*) FILTER(WHERE state IN ('queued','running','retrying')),count(*) FILTER(WHERE state='failed'),min(next_attempt_at) FILTER(WHERE state IN ('queued','running','retrying')) FROM sync_job_items WHERE job_id=$1`, id).Scan(&remaining, &failed, &due); err != nil {
			return err
		}
		if remaining == 0 {
			terminal := "completed"
			if failed > 0 {
				terminal = "failed"
			}
			_, err := tx.Exec(ctx, `UPDATE sync_jobs SET state=$2,finished_at=now(),error_code='',error_message='',lease_token=NULL,lease_until=NULL WHERE id=$1`, id, terminal)
			return err
		}
		if state != "waiting" && state != "retrying" {
			state = "queued"
			next = *due
			if next.After(time.Now()) {
				state = "retrying"
			}
		}
	}
	_, err := tx.Exec(ctx, `UPDATE sync_jobs SET state=$2,next_attempt_at=$3,lease_token=NULL,lease_until=NULL WHERE id=$1`, id, state, next)
	return err
}

func providerStatus(err error) int {
	var api *APIError
	if errors.As(err, &api) {
		return api.Status
	}
	return 0
}
