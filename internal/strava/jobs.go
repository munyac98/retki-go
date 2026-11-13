package strava

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"sort"
	"strconv"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

var ErrJobNotFound = errors.New("import batch not found")
var ErrCatalogueLimit = errors.New("Strava route scan reached its configured bound")
var ErrJobInput = errors.New("invalid import request")
var ErrJobActive = errors.New("another import batch is already running; finish or cancel it before starting a different selection")
var errLostLease = errors.New("import attempt no longer owns its lease")

const maxSyncRoutes = 10000

type Job struct {
	AccountID       string         `json:"accountID"`
	ID              string         `json:"id"`
	Mode            string         `json:"mode"`
	State           string         `json:"state"`
	Version         int64          `json:"version"`
	DiscoveryDone   bool           `json:"discoveryDone"`
	Discovered      int            `json:"discovered"`
	CancelRequested bool           `json:"cancelRequested"`
	NextAttempt     time.Time      `json:"nextAttemptAt"`
	ErrorCode       string         `json:"errorCode"`
	ErrorMessage    string         `json:"errorMessage"`
	FinishedAt      *time.Time     `json:"finishedAt"`
	AcknowledgedAt  *time.Time     `json:"acknowledgedAt"`
	Counts          map[string]int `json:"counts"`
}
type JobItem struct {
	SourceID     string    `json:"sourceID"`
	Name         string    `json:"name"`
	State        string    `json:"state"`
	Attempts     int       `json:"attempts"`
	NextAttempt  time.Time `json:"nextAttemptAt"`
	ErrorCode    string    `json:"errorCode"`
	ErrorMessage string    `json:"errorMessage"`
	RouteID      string    `json:"routeID"`
}
type JobItems struct {
	Items []JobItem `json:"items"`
	Total int       `json:"total"`
	Page  int       `json:"page"`
	Pages int       `json:"pages"`
}
type SyncState struct {
	AccountID string  `json:"accountID"`
	Jobs      []Job   `json:"jobs"`
	Quotas    []quota `json:"quotas"`
}

func sourceIDs(ids []string) ([]int64, error) {
	if len(ids) > maxSyncRoutes {
		return nil, ErrJobInput
	}
	unique := make(map[int64]bool)
	values := make([]int64, 0, len(ids))
	for _, id := range ids {
		n, err := strconv.ParseInt(id, 10, 64)
		if err != nil || n <= 0 {
			return nil, ErrJobInput
		}
		if !unique[n] {
			unique[n] = true
			values = append(values, n)
		}
	}
	sort.Slice(values, func(i, j int) bool { return values[i] < values[j] })
	return values, nil
}
func (s *Service) StartJob(ctx context.Context, owner, mode string, ids []string) (Job, bool, error) {
	values, err := sourceIDs(ids)
	if err != nil {
		return Job{}, false, err
	}
	if mode != "all" && mode != "selected" && mode != "catalogue" || mode == "selected" && len(values) == 0 || mode != "selected" && len(values) > 0 {
		return Job{}, false, ErrJobInput
	}
	digest := sha256.Sum256([]byte(fmt.Sprint(s.client.budget.application, mode, values)))
	signature := hex.EncodeToString(digest[:])
	tx, err := s.lock(ctx, owner)
	if err != nil {
		return Job{}, false, err
	}
	defer tx.Rollback(ctx)
	var account int64
	var generation, scope string
	err = tx.QueryRow(ctx, `SELECT athlete_id,generation::text,granted_scope FROM strava_connections WHERE user_id=$1`, owner).Scan(&account, &generation, &scope)
	if errors.Is(err, pgx.ErrNoRows) {
		return Job{}, false, ErrNotConnected
	}
	if err != nil {
		return Job{}, false, err
	}
	if scope != "read_all" {
		return Job{}, false, ErrRoutePermission
	}
	var id, existingDigest string
	err = tx.QueryRow(ctx, `SELECT id::text,selection_digest FROM sync_jobs WHERE owner_id=$1 AND account_id=$2 AND finished_at IS NULL FOR UPDATE`, owner, account).Scan(&id, &existingDigest)
	if err == nil {
		if err = tx.Commit(ctx); err != nil {
			return Job{}, false, err
		}
		job, err := s.Job(ctx, owner, id)
		if err != nil {
			return Job{}, false, err
		}
		if signature != existingDigest {
			return job, true, ErrJobActive
		}
		return job, true, nil
	}
	if !errors.Is(err, pgx.ErrNoRows) {
		return Job{}, false, err
	}
	err = tx.QueryRow(ctx, `INSERT INTO sync_jobs(owner_id,account_id,connection_generation,mode,selection_digest,discovery_done,application_id) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id::text`, owner, account, generation, mode, signature, mode == "selected", s.client.budget.application).Scan(&id)
	if err != nil {
		return Job{}, false, err
	}
	if len(values) > 0 {
		if _, err = tx.Exec(ctx, `INSERT INTO sync_job_items(job_id,source_id) SELECT $1,unnest($2::bigint[])`, id, values); err != nil {
			return Job{}, false, err
		}
	}

	if mode != "selected" {
		if _, err = tx.Exec(ctx, `DELETE FROM strava_catalogue WHERE owner_id=$1 AND account_id=$2`, owner, account); err != nil {
			return Job{}, false, err
		}
	}
	if err = emitSync(ctx, tx, id, "queued"); err != nil {
		return Job{}, false, err
	}
	if err = tx.Commit(ctx); err != nil {
		return Job{}, false, err
	}
	s.hub.wake()
	job, err := s.Job(ctx, owner, id)
	return job, false, err
}
func emitSync(ctx context.Context, tx pgx.Tx, id, event string) error {
	var version int64
	if err := tx.QueryRow(ctx, `UPDATE sync_jobs SET version=version+1,updated_at=now() WHERE id=$1 RETURNING version`, id).Scan(&version); err != nil {
		return err
	}
	if _, err := tx.Exec(ctx, `INSERT INTO sync_events(job_id,version,event_type) VALUES($1,$2,$3)`, id, version, event); err != nil {
		return err
	}
	_, err := tx.Exec(ctx, `SELECT pg_notify('retki_sync',$1)`, id)
	return err
}

const jobColumns = `id::text,account_id::text,mode,state,version,discovery_done,discovered,cancel_requested,next_attempt_at,error_code,error_message,finished_at,acknowledged_at`

func readJob(row pgx.Row) (Job, error) {
	var job Job
	err := row.Scan(&job.ID, &job.AccountID, &job.Mode, &job.State, &job.Version, &job.DiscoveryDone, &job.Discovered, &job.CancelRequested, &job.NextAttempt, &job.ErrorCode, &job.ErrorMessage, &job.FinishedAt, &job.AcknowledgedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return Job{}, ErrJobNotFound
	}
	return job, err
}
func (s *Service) Job(ctx context.Context, owner, id string) (Job, error) {
	if _, err := uuid.Parse(id); err != nil {
		return Job{}, ErrJobNotFound
	}
	// One snapshot prevents counts and state from contradicting each other during a commit.
	tx, err := s.pool.BeginTx(ctx, pgx.TxOptions{IsoLevel: pgx.RepeatableRead, AccessMode: pgx.ReadOnly})
	if err != nil {
		return Job{}, err
	}
	defer tx.Rollback(ctx)
	job, err := readJob(tx.QueryRow(ctx, `SELECT `+jobColumns+` FROM sync_jobs WHERE owner_id=$1 AND id=$2`, owner, id))
	if err != nil {
		return Job{}, err
	}
	rows, err := tx.Query(ctx, `SELECT state,count(*) FROM sync_job_items WHERE job_id=$1 GROUP BY state`, id)
	if err != nil {
		return Job{}, err
	}
	job.Counts = map[string]int{}
	for rows.Next() {
		var state string
		var n int
		if err = rows.Scan(&state, &n); err != nil {
			rows.Close()
			return Job{}, err
		}
		job.Counts[state] = n
	}
	rows.Close()
	if err = rows.Err(); err != nil {
		return Job{}, err
	}
	return job, tx.Commit(ctx)
}
func (s *Service) SyncState(ctx context.Context, owner string) (SyncState, error) {
	result := SyncState{Jobs: []Job{}}
	tx, err := s.pool.BeginTx(ctx, pgx.TxOptions{IsoLevel: pgx.RepeatableRead, AccessMode: pgx.ReadOnly})
	if err != nil {
		return result, err
	}
	defer tx.Rollback(ctx)
	err = tx.QueryRow(ctx, `SELECT athlete_id::text FROM strava_connections WHERE user_id=$1`, owner).Scan(&result.AccountID)
	if err != nil && !errors.Is(err, pgx.ErrNoRows) {
		return result, err
	}
	rows, err := tx.Query(ctx, `SELECT `+jobColumns+`,COALESCE((SELECT jsonb_object_agg(c.state,c.n) FROM (SELECT i.state,count(*) n FROM sync_job_items i WHERE i.job_id=j.id GROUP BY i.state)c),'{}'::jsonb) FROM sync_jobs j WHERE owner_id=$1 AND (finished_at IS NULL OR acknowledged_at IS NULL OR created_at>now()-interval '7 days') ORDER BY created_at DESC LIMIT 30`, owner)
	if err != nil {
		return result, err
	}
	for rows.Next() {
		var job Job
		if err = rows.Scan(&job.ID, &job.AccountID, &job.Mode, &job.State, &job.Version, &job.DiscoveryDone, &job.Discovered, &job.CancelRequested, &job.NextAttempt, &job.ErrorCode, &job.ErrorMessage, &job.FinishedAt, &job.AcknowledgedAt, &job.Counts); err != nil {
			rows.Close()
			return result, err
		}
		result.Jobs = append(result.Jobs, job)
	}
	rows.Close()
	if err = rows.Err(); err != nil {
		return result, err
	}
	if err = tx.Commit(ctx); err != nil {
		return result, err
	}
	result.Quotas, err = s.client.budget.snapshot(ctx)
	return result, err
}
func (s *Service) JobItems(ctx context.Context, owner, id string, page int, failures bool) (JobItems, error) {
	if _, err := s.Job(ctx, owner, id); err != nil {
		return JobItems{}, err
	}
	if page < 1 || page > 500 {
		return JobItems{}, ErrJobInput
	}
	const where = ` FROM sync_job_items i WHERE i.job_id=$1 AND (NOT $2 OR i.state IN ('failed','retrying'))`
	result := JobItems{Items: []JobItem{}, Page: page}
	if err := s.pool.QueryRow(ctx, `SELECT count(*)`+where, id, failures).Scan(&result.Total); err != nil {
		return result, err
	}
	result.Pages = max(1, (result.Total+19)/20)
	result.Page = min(page, result.Pages)
	rows, err := s.pool.Query(ctx, `SELECT i.source_id::text,COALESCE((SELECT c.name FROM strava_catalogue c JOIN sync_jobs j ON j.owner_id=c.owner_id AND j.account_id=c.account_id WHERE j.id=i.job_id AND c.source_id=i.source_id AND c.expires_at>now()),''),i.state,i.attempts,i.next_attempt_at,i.error_code,i.error_message,COALESCE(i.route_id::text,'')`+where+` ORDER BY i.source_id LIMIT 20 OFFSET $3`, id, failures, (result.Page-1)*20)
	if err != nil {
		return result, err
	}
	defer rows.Close()
	for rows.Next() {
		var item JobItem
		if err = rows.Scan(&item.SourceID, &item.Name, &item.State, &item.Attempts, &item.NextAttempt, &item.ErrorCode, &item.ErrorMessage, &item.RouteID); err != nil {
			return result, err
		}
		result.Items = append(result.Items, item)
	}
	return result, rows.Err()
}
func (s *Service) ControlJob(ctx context.Context, owner, id, action string, ids []string) error {
	if _, err := uuid.Parse(id); err != nil {
		return ErrJobNotFound
	}
	values, err := sourceIDs(ids)
	if err != nil {
		return err
	}
	tx, err := s.lock(ctx, owner)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	var state string
	var account int64
	var leased bool
	err = tx.QueryRow(ctx, `SELECT state,account_id,COALESCE(lease_until>now(),false) FROM sync_jobs WHERE owner_id=$1 AND id=$2 FOR UPDATE`, owner, id).Scan(&state, &account, &leased)
	if errors.Is(err, pgx.ErrNoRows) {
		return ErrJobNotFound
	}
	if err != nil {
		return err
	}
	switch action {
	case "acknowledge":
		_, err = tx.Exec(ctx, `UPDATE sync_jobs SET acknowledged_at=now() WHERE id=$1 AND finished_at IS NOT NULL`, id)
	case "cancel":
		_, err = tx.Exec(ctx, `UPDATE sync_jobs SET cancel_requested=true,next_attempt_at=now() WHERE id=$1 AND finished_at IS NULL`, id)
		if err == nil && !leased {
			err = finishCancelled(ctx, tx, id)
		}
	case "resume", "retry":
		if leased {
			return ErrJobActive
		}
		var generation, scope string
		err = tx.QueryRow(ctx, `SELECT generation::text,granted_scope FROM strava_connections WHERE user_id=$1 AND athlete_id=$2`, owner, account).Scan(&generation, &scope)
		if errors.Is(err, pgx.ErrNoRows) {
			return ErrReconnect
		}
		if err != nil {
			return err
		}
		if scope != "read_all" {
			return ErrRoutePermission
		}
		var other bool
		if err = tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM sync_jobs WHERE owner_id=$1 AND account_id=$2 AND finished_at IS NULL AND id<>$3)`, owner, account, id).Scan(&other); err != nil {
			return err
		}
		if other {
			return ErrJobActive
		}
		if action == "retry" {
			_, err = tx.Exec(ctx, `UPDATE sync_job_items SET state='queued',attempts=0,error_code='',error_message='',next_attempt_at=now() WHERE job_id=$1 AND state='failed' AND (cardinality($2::bigint[])=0 OR source_id=ANY($2))`, id, values)
		} else {
			_, err = tx.Exec(ctx, `UPDATE sync_job_items SET state='queued',error_code='',error_message='',next_attempt_at=now() WHERE job_id=$1 AND state IN ('cancelled','running')`, id)
		}
		if err == nil {
			_, err = tx.Exec(ctx, `UPDATE sync_jobs SET state='queued',connection_generation=$2,application_id=$3,cancel_requested=false,finished_at=NULL,acknowledged_at=NULL,error_code='',error_message='',discovery_attempts=0,next_attempt_at=now(),lease_token=NULL,lease_until=NULL WHERE id=$1`, id, generation, s.client.budget.application)
		}
	default:
		return ErrJobInput
	}
	if err != nil {
		return err
	}
	if err = emitSync(ctx, tx, id, action); err != nil {
		return err
	}
	if err = tx.Commit(ctx); err == nil {
		s.hub.wake()
	}
	return err
}
func finishCancelled(ctx context.Context, tx pgx.Tx, id string) error {
	if _, err := tx.Exec(ctx, `UPDATE sync_job_items SET state='cancelled',updated_at=now() WHERE job_id=$1 AND state IN ('queued','running','retrying')`, id); err != nil {
		return err
	}
	_, err := tx.Exec(ctx, `UPDATE sync_jobs SET state='cancelled',finished_at=now(),lease_token=NULL,lease_until=NULL WHERE id=$1`, id)
	return err
}
func stableKey(owner string, account, source int64) string {
	return uuid.NewSHA1(uuid.NameSpaceURL, []byte(fmt.Sprintf("retki:strava:%s:%d:%d", owner, account, source))).String()
}

type SyncEvent struct {
	Version   int64     `json:"version"`
	Type      string    `json:"type"`
	CreatedAt time.Time `json:"createdAt"`
}
type JobHistory struct {
	Job    Job         `json:"job"`
	Events []SyncEvent `json:"events"`
	More   bool        `json:"more"`
}

func (s *Service) JobHistory(ctx context.Context, owner, id string, after int64) (JobHistory, error) {
	job, err := s.Job(ctx, owner, id)
	if err != nil {
		return JobHistory{}, err
	}
	if after < 0 {
		return JobHistory{}, ErrJobInput
	}
	result := JobHistory{Job: job, Events: []SyncEvent{}}
	rows, err := s.pool.Query(ctx, `SELECT version,event_type,created_at FROM sync_events WHERE job_id=$1 AND version>$2 AND version<=$3 ORDER BY version LIMIT 101`, id, after, job.Version)
	if err != nil {
		return result, err
	}
	defer rows.Close()
	for rows.Next() {
		var event SyncEvent
		if err = rows.Scan(&event.Version, &event.Type, &event.CreatedAt); err != nil {
			return result, err
		}
		result.Events = append(result.Events, event)
	}
	if len(result.Events) > 100 {
		result.More = true
		result.Events = result.Events[:100]
	}
	return result, rows.Err()
}
