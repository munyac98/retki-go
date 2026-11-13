package strava

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strconv"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"github.com/munyac98/retki-go/internal/dbtest"
	"github.com/munyac98/retki-go/internal/routes"
)

const syncGPX = `<?xml version="1.0"?><gpx version="1.1" creator="fixture"><trk><trkseg><trkpt lat="43.25" lon="-79.87"><ele>100</ele></trkpt><trkpt lat="43.26" lon="-79.85"><ele>110</ele></trkpt></trkseg></trk></gpx>`

type syncFixture struct {
	s       *Service
	owner   string
	account int64
	server  *httptest.Server
	calls   atomic.Int32
	code    atomic.Int32
}

func setupSync(t *testing.T) *syncFixture {
	t.Helper()
	pool := dbtest.Open(t)
	owner := dbtest.User(t, pool, "sync-"+dbtest.Unique(t)+"@example.test")
	cfg := testConfig()
	cfg.ClientID = strconv.FormatInt(time.Now().UnixNano(), 10)
	cfg.OverallShort = 10000
	cfg.OverallDay = 100000
	cfg.ReadShort = 10000
	cfg.ReadDay = 100000
	cfg.Workers = 2
	s, err := NewService(pool, cfg)
	if err != nil {
		t.Fatal(err)
	}
	f := &syncFixture{s: s, owner: owner, account: time.Now().UnixNano()}
	payload, _ := json.Marshal(tokens{Access: "secret-access", Refresh: "secret-refresh", Expires: time.Now().Add(time.Hour).Unix()})
	if _, err = pool.Exec(context.Background(), `INSERT INTO strava_connections(user_id,athlete_id,encrypted_tokens,granted_scope) VALUES($1,$2,$3,'read_all')`, owner, f.account, encrypt(s.cipher, owner, payload)); err != nil {
		t.Fatal(err)
	}
	f.server = httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		f.calls.Add(1)
		if code := f.code.Load(); code != 0 {
			w.WriteHeader(int(code))
			return
		}
		if strings.Contains(r.URL.Path, "/athletes/") {
			page := r.URL.Query().Get("page")
			result := []Route{}
			if page == "1" {
				for i := int64(1); i <= 20; i++ {
					result = append(result, Route{ID: i, Name: fmt.Sprint("Route ", i), Type: 1, Distance: 1000, Gain: 10, Athlete: athlete{ID: f.account}})
				}
			} else if page == "2" {
				result = []Route{{ID: 20, Name: "Duplicate list entry", Type: 1, Athlete: athlete{ID: f.account}}, {ID: 21, Name: "Last route", Type: 1, Athlete: athlete{ID: f.account}}}
			}
			json.NewEncoder(w).Encode(result)
			return
		}
		if strings.HasSuffix(r.URL.Path, "/export_gpx") {
			fmt.Fprint(w, syncGPX)
			return
		}
		id, _ := strconv.ParseInt(strings.TrimPrefix(r.URL.Path, "/routes/"), 10, 64)
		json.NewEncoder(w).Encode(Route{ID: id, Name: fmt.Sprint("Route ", id), Type: 1, Distance: 1000, Gain: 10, Athlete: athlete{ID: f.account}})
	}))
	s.client.apiURL = f.server.URL
	t.Cleanup(func() {
		f.server.Close()
		s.pool.Exec(context.Background(), `DELETE FROM users WHERE id=$1`, owner)
		s.pool.Exec(context.Background(), `DELETE FROM provider_rate_limits WHERE application_id=$1`, s.client.budget.application)
	})
	return f
}
func (f *syncFixture) start(t *testing.T, mode string, ids ...string) Job {
	t.Helper()
	job, _, err := f.s.StartJob(context.Background(), f.owner, mode, ids)
	if err != nil {
		t.Fatal(err)
	}
	return job
}
func (f *syncFixture) step(t *testing.T) *claim {
	t.Helper()
	c, err := f.s.claimJob(context.Background())
	if err != nil {
		t.Fatal(err)
	}
	if c != nil {
		f.s.processClaim(backgroundRequest(context.Background()), *c, slog.New(slog.NewTextHandler(io.Discard, nil)))
	}
	return c
}
func (f *syncFixture) job(t *testing.T, id string) Job {
	t.Helper()
	j, err := f.s.Job(context.Background(), f.owner, id)
	if err != nil {
		t.Fatal(err)
	}
	return j
}
func TestPostgresSyncDuplicateStartsAndAtomicSource(t *testing.T) {
	f := setupSync(t)
	ctx := context.Background()
	var wg sync.WaitGroup
	ids := make(chan string, 8)
	for i := 0; i < 8; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			job, _, err := f.s.StartJob(ctx, f.owner, "selected", []string{"9007199254740993"})
			if err != nil {
				t.Error(err)
				return
			}
			ids <- job.ID
		}()
	}
	wg.Wait()
	close(ids)
	id := ""
	for value := range ids {
		if id != "" && id != value {
			t.Fatal("duplicate active batches")
		}
		id = value
	}
	if _, _, err := f.s.StartJob(ctx, f.owner, "selected", []string{"2"}); !errors.Is(err, ErrJobActive) {
		t.Fatalf("different selection silently accepted: %v", err)
	}
	f.step(t)
	job := f.job(t, id)
	if job.State != "completed" || job.Counts["imported"] != 1 {
		t.Fatalf("job=%+v", job)
	}
	var routeID, source string
	if err := f.s.pool.QueryRow(ctx, `SELECT s.route_id::text,s.source_id FROM route_sources s JOIN sync_job_items i ON i.route_id=s.route_id WHERE i.job_id=$1 AND i.state='imported'`, id).Scan(&routeID, &source); err != nil {
		t.Fatal(err)
	}
	if source != "9007199254740993" {
		t.Fatal("source ID lost integer precision")
	}
	if _, err := f.s.pool.Exec(ctx, `UPDATE routes SET name='Edited local route' WHERE id=$1`, routeID); err != nil {
		t.Fatal(err)
	}
	before := f.calls.Load()
	again := f.start(t, "selected", source)
	f.step(t)
	if got := f.job(t, again.ID); got.Counts["skipped"] != 1 {
		t.Fatalf("repeat=%+v", got)
	}
	if f.calls.Load() != before {
		t.Fatal("already imported route consumed provider quota")
	}
	var name string
	if err := f.s.pool.QueryRow(ctx, `SELECT name FROM routes WHERE id=$1`, routeID).Scan(&name); err != nil || name != "Edited local route" {
		t.Fatal("reimport replaced existing Retki edits")
	}

	// A deleted import retains source identity and must not be recreated.
	if _, err := f.s.pool.Exec(ctx, `UPDATE routes SET deleted_at=now() WHERE id=$1`, routeID); err != nil {
		t.Fatal(err)
	}
	third := f.start(t, "selected", source)
	f.step(t)
	if f.job(t, third.ID).Counts["skipped"] != 1 {
		t.Fatal("deleted source reimported")
	}
	other := dbtest.User(t, f.s.pool, "other-sync-"+dbtest.Unique(t)+"@example.test")
	defer f.s.pool.Exec(ctx, `DELETE FROM users WHERE id=$1`, other)
	if _, err := f.s.Job(ctx, other, id); !errors.Is(err, ErrJobNotFound) {
		t.Fatal("job leaked to another user")
	}
	if err := f.s.ControlJob(ctx, other, id, "cancel", nil); !errors.Is(err, ErrJobNotFound) {
		t.Fatal("other user controlled job")
	}
}
func TestPostgresSyncLeaseFencingAndAtomicRollback(t *testing.T) {
	f := setupSync(t)
	ctx := context.Background()
	job := f.start(t, "selected", "1")
	old, err := f.s.claimJob(ctx)
	if err != nil || old == nil {
		t.Fatal(err)
	}
	if another, err := f.s.claimJob(ctx); err != nil || another != nil {
		t.Fatal("concurrent worker claimed same account")
	}
	prepared, err := routes.PrepareImport("Route 1", "road", []byte(syncGPX), stableKey(f.owner, f.account, 1))
	if err != nil {
		t.Fatal(err)
	}
	if _, err = f.s.pool.Exec(ctx, `WITH slot AS (UPDATE sync_worker_slots SET lease_until=now()-interval '1 second' WHERE job_id=$1) UPDATE sync_jobs SET lease_until=now()-interval '1 second' WHERE id=$1`, job.ID); err != nil {
		t.Fatal(err)
	}
	current, err := f.s.claimJob(ctx)
	if err != nil || current == nil {
		t.Fatal(err)
	}
	if err = f.s.finishStep(ctx, *old, nil, &prepared, nil); !errors.Is(err, errLostLease) {
		t.Fatalf("stale attempt committed: %v", err)
	}
	// A source collision inside the transaction must roll route creation back too.
	rollback, err := f.s.pool.Begin(ctx)
	if err != nil {
		t.Fatal(err)
	}
	saved, _, err := routes.CreateImportedTx(ctx, rollback, f.owner, prepared)
	if err != nil {
		t.Fatal(err)
	}
	rollback.Rollback(ctx)
	var exists bool
	f.s.pool.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM routes WHERE id=$1)`, saved.ID).Scan(&exists)
	if exists {
		t.Fatal("route escaped rollback")
	}
	if err = f.s.finishStep(ctx, *current, nil, &prepared, nil); err != nil {
		t.Fatal(err)
	}
	if f.job(t, job.ID).Counts["imported"] != 1 {
		t.Fatal("recovered attempt failed")
	}
	var count int
	f.s.pool.QueryRow(ctx, `SELECT count(*) FROM routes WHERE owner_id=$1`, f.owner).Scan(&count)
	if count != 1 {
		t.Fatal("retry duplicated saved route")
	}
}
func TestPostgresSyncRetriesQuotaAndCancelResume(t *testing.T) {
	f := setupSync(t)
	ctx := context.Background()
	job := f.start(t, "selected", "1", "2")
	f.code.Store(503)
	f.step(t)
	after := f.job(t, job.ID)
	if after.Counts["retrying"] != 1 {
		t.Fatalf("temporary failure not queued: %+v", after)
	}
	// A provider outage must honor backoff before touching another route.
	if claimed := f.step(t); claimed != nil {
		t.Fatal("batch bypassed provider backoff by starting the next route")
	}
	if f.calls.Load() != 1 {
		t.Fatal("temporary provider failure caused an immediate request burst")
	}
	if _, err := f.s.pool.Exec(ctx, `WITH items AS (UPDATE sync_job_items SET next_attempt_at=now() WHERE job_id=$1 AND state='retrying') UPDATE sync_jobs SET next_attempt_at=now() WHERE id=$1`, job.ID); err != nil {
		t.Fatal(err)
	}
	f.code.Store(429)
	f.step(t)
	after = f.job(t, job.ID)
	if after.State != "waiting" || !after.NextAttempt.After(time.Now()) {
		t.Fatalf("quota wait missing: %+v", after)
	}
	if err := f.s.ControlJob(ctx, f.owner, job.ID, "cancel", nil); err != nil {
		t.Fatal(err)
	}
	after = f.job(t, job.ID)
	if after.State != "cancelled" || after.Counts["cancelled"] != 2 {
		t.Fatalf("cancel=%+v", after)
	}
	if err := f.s.ControlJob(ctx, f.owner, job.ID, "resume", nil); err != nil {
		t.Fatal(err)
	}
	f.code.Store(0)
	// Move the fake provider budget to a fresh window without waiting in real time.
	if _, err := f.s.pool.Exec(ctx, `UPDATE provider_rate_limits SET blocked_until=now()-interval '1 second',reset_at=now()-interval '1 second' WHERE application_id=$1`, f.s.client.budget.application); err != nil {
		t.Fatal(err)
	}
	f.step(t)
	f.step(t)
	after = f.job(t, job.ID)
	if after.State != "completed" || after.Counts["imported"] != 2 {
		t.Fatalf("resume=%+v", after)
	}
}
func TestPostgresSyncDisconnectAndGenerationFences(t *testing.T) {
	f := setupSync(t)
	ctx := context.Background()
	job := f.start(t, "selected", "1")
	c, err := f.s.claimJob(ctx)
	if err != nil {
		t.Fatal(err)
	}
	prepared, err := routes.PrepareImport("Route 1", "road", []byte(syncGPX), stableKey(f.owner, f.account, 1))
	if err != nil {
		t.Fatal(err)
	}
	if _, err = f.s.pool.Exec(ctx, `UPDATE strava_connections SET generation=gen_random_uuid() WHERE user_id=$1`, f.owner); err != nil {
		t.Fatal(err)
	}
	if err = f.s.finishStep(ctx, *c, nil, &prepared, nil); err != nil {
		t.Fatal(err)
	}
	if got := f.job(t, job.ID); got.State != "reconnect" || got.Counts["imported"] != 0 {
		t.Fatalf("stale connection saved route: %+v", got)
	}
	if _, err = f.s.pool.Exec(ctx, `UPDATE strava_connections SET athlete_id=athlete_id+1 WHERE user_id=$1`, f.owner); err != nil {
		t.Fatal(err)
	}
	if err = f.s.ControlJob(ctx, f.owner, job.ID, "resume", nil); !errors.Is(err, ErrReconnect) {
		t.Fatal("different account resumed old job")
	}
	if _, err = f.s.pool.Exec(ctx, `UPDATE strava_connections SET athlete_id=$2 WHERE user_id=$1`, f.owner, f.account); err != nil {
		t.Fatal(err)
	}
	if err = f.s.ControlJob(ctx, f.owner, job.ID, "resume", nil); err != nil {
		t.Fatal(err)
	}
	f.step(t)
	if f.job(t, job.ID).Counts["imported"] != 1 {
		t.Fatal("same-account reconnect did not resume")
	}
}
func TestPostgresSyncDiscoveryCheckpointAndCatalogue(t *testing.T) {
	f := setupSync(t)
	job := f.start(t, "all")
	ctx := context.Background()
	f.step(t)
	first := f.job(t, job.ID)
	if first.DiscoveryDone || first.Discovered != 20 {
		t.Fatalf("first page=%+v", first)
	}
	// A new service/worker reads the persisted page checkpoint after restart.
	restarted, err := NewService(f.s.pool, f.s.client.config)
	if err != nil {
		t.Fatal(err)
	}
	restarted.client.apiURL = f.server.URL
	f.s = restarted
	f.step(t)
	discovered := f.job(t, job.ID)
	if !discovered.DiscoveryDone || discovered.Discovered != 21 {
		t.Fatalf("discovery=%+v", discovered)
	}
	cat, err := f.s.Catalogue(ctx, f.owner, "", 2)
	if err != nil {
		t.Fatal(err)
	}
	if cat.Total != 21 || cat.Pages != 2 || len(cat.Routes) != 1 || !cat.Complete {
		t.Fatalf("catalogue=%+v", cat)
	}
	filtered, err := f.s.Catalogue(ctx, f.owner, "Last", 1)
	if err != nil || filtered.Total != 1 {
		t.Fatalf("search=%+v %v", filtered, err)
	}
	for i := 0; i < 21; i++ {
		f.step(t)
	}
	if got := f.job(t, job.ID); got.State != "completed" || got.Counts["imported"] != 21 {
		t.Fatalf("all=%+v", got)
	}
}

func TestPostgresSyncAtomicOutcomeFailureAndRetry(t *testing.T) {
	f := setupSync(t)
	ctx := context.Background()
	job := f.start(t, "selected", "1")
	c, err := f.s.claimJob(ctx)
	if err != nil {
		t.Fatal(err)
	}
	prepared, err := routes.PrepareImport("Route 1", "road", []byte(syncGPX), stableKey(f.owner, f.account, 1))
	if err != nil {
		t.Fatal(err)
	}
	name := "reject_sync_" + dbtest.Unique(t)
	// Force the final event write to fail, after route/source/item writes in the same transaction.
	sql := fmt.Sprintf(`CREATE FUNCTION %s() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.job_id='%s'::uuid THEN RAISE EXCEPTION 'test event failure'; END IF; RETURN NEW; END $$; CREATE TRIGGER %s BEFORE INSERT ON sync_events FOR EACH ROW EXECUTE FUNCTION %s()`, name, job.ID, name, name)
	if _, err = f.s.pool.Exec(ctx, sql); err != nil {
		t.Fatal(err)
	}
	cleanup := func() {
		f.s.pool.Exec(ctx, fmt.Sprintf(`DROP TRIGGER IF EXISTS %s ON sync_events; DROP FUNCTION IF EXISTS %s()`, name, name))
	}
	defer cleanup()
	if err = f.s.finishStep(ctx, *c, nil, &prepared, nil); err == nil {
		t.Fatal("expected forced event failure")
	}
	var count int
	f.s.pool.QueryRow(ctx, `SELECT count(*) FROM routes WHERE owner_id=$1`, f.owner).Scan(&count)
	if count != 0 {
		t.Fatal("route committed without outcome")
	}
	f.s.pool.QueryRow(ctx, `SELECT count(*) FROM route_sources WHERE owner_id=$1`, f.owner).Scan(&count)
	if count != 0 {
		t.Fatal("source committed without outcome")
	}
	if got := f.job(t, job.ID); got.Counts["running"] != 1 {
		t.Fatal("item outcome escaped rollback")
	}
	cleanup()
	if err = f.s.finishStep(ctx, *c, nil, &prepared, nil); err != nil {
		t.Fatal(err)
	}
	if got := f.job(t, job.ID); got.Counts["imported"] != 1 {
		t.Fatalf("recovery=%+v", got)
	}
}
func TestPostgresSyncPermanentFailureAndSelectiveRetry(t *testing.T) {
	f := setupSync(t)
	ctx := context.Background()
	job := f.start(t, "selected", "1", "2")
	f.code.Store(403)
	f.step(t)
	f.code.Store(0)
	f.step(t)
	got := f.job(t, job.ID)
	if got.Counts["failed"] != 1 || got.Counts["imported"] != 1 || got.FinishedAt == nil {
		t.Fatalf("mixed outcomes=%+v", got)
	}
	items, err := f.s.JobItems(ctx, f.owner, job.ID, 1, true)
	if err != nil {
		t.Fatal(err)
	}
	if len(items.Items) != 1 || items.Items[0].ErrorCode != "permission_denied" || items.Items[0].Attempts != 1 {
		t.Fatalf("failure reason missing: %+v", items)
	}
	if err = f.s.ControlJob(ctx, f.owner, job.ID, "retry", []string{items.Items[0].SourceID}); err != nil {
		t.Fatal(err)
	}
	f.step(t)
	got = f.job(t, job.ID)
	if got.Counts["imported"] != 2 || got.Counts["failed"] != 0 {
		t.Fatalf("selective retry=%+v", got)
	}
	var count int
	f.s.pool.QueryRow(ctx, `SELECT count(*) FROM routes WHERE owner_id=$1`, f.owner).Scan(&count)
	if count != 2 {
		t.Fatal("retry replaced or duplicated successful items")
	}
}
func TestPostgresSyncAutomaticRetryBound(t *testing.T) {
	f := setupSync(t)
	ctx := context.Background()
	f.s.client.config.MaxAttempts = 2
	job := f.start(t, "selected", "1")
	f.code.Store(503)
	f.step(t)
	if got := f.job(t, job.ID); got.Counts["retrying"] != 1 {
		t.Fatal("first failure was not retried")
	}
	if _, err := f.s.pool.Exec(ctx, `WITH items AS (UPDATE sync_job_items SET next_attempt_at=now() WHERE job_id=$1) UPDATE sync_jobs SET next_attempt_at=now() WHERE id=$1`, job.ID); err != nil {
		t.Fatal(err)
	}
	f.step(t)
	got := f.job(t, job.ID)
	if got.FinishedAt == nil || got.Counts["failed"] != 1 {
		t.Fatalf("retry bound not enforced: %+v", got)
	}
	if f.calls.Load() != 2 {
		t.Fatal("unexpected extra provider attempts")
	}
}
func TestPostgresSyncRunningWorkersAndNotifications(t *testing.T) {
	f := setupSync(t)
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	updates, unsubscribe, err := f.s.SubscribeSync(f.owner)
	if err != nil {
		t.Fatal(err)
	}
	defer unsubscribe()
	stop, err := f.s.StartSync(ctx, slog.New(slog.NewTextHandler(io.Discard, nil)))
	if err != nil {
		t.Fatal(err)
	}
	defer stop()
	job := f.start(t, "selected", "1", "2")
	deadline := time.NewTimer(5 * time.Second)
	defer deadline.Stop()
	tick := time.NewTicker(20 * time.Millisecond)
	defer tick.Stop()
	notified := false
	for {
		select {
		case <-updates:
			notified = true
		case <-tick.C:
		case <-deadline.C:
			t.Fatal("background work did not complete")
		}
		got := f.job(t, job.ID)
		if got.FinishedAt != nil {
			if got.Counts["imported"] != 2 {
				t.Fatalf("workers=%+v", got)
			}
			break
		}
	}
	if !notified {
		select {
		case <-updates:
			notified = true
		case <-time.After(time.Second):
		}
	}
	if !notified {
		t.Fatal("committed job updates did not reach subscriber")
	}
	// Durable completion still exists after stopping workers/listener and opening a new view.
	stop()
	state, err := f.s.SyncState(context.Background(), f.owner)
	if err != nil || len(state.Jobs) != 1 || state.Jobs[0].Counts["imported"] != 2 {
		t.Fatalf("persisted snapshot=%+v %v", state, err)
	}
	if err = f.s.ControlJob(context.Background(), f.owner, job.ID, "acknowledge", nil); err != nil {
		t.Fatal(err)
	}
	if f.job(t, job.ID).AcknowledgedAt == nil {
		t.Fatal("completion acknowledgement was not persisted")
	}
}

func TestPostgresSyncGlobalConcurrencyAndFairness(t *testing.T) {
	a, b, c := setupSync(t), setupSync(t), setupSync(t)
	b.s.client.budget.application = a.s.client.budget.application
	c.s.client.budget.application = a.s.client.budget.application
	ctx := context.Background()
	a.start(t, "selected", "1", "2")
	b.start(t, "selected", "3")
	c.start(t, "selected", "4")
	first, err := a.s.claimJob(ctx)
	if err != nil || first == nil {
		t.Fatal(err)
	}
	second, err := b.s.claimJob(ctx)
	if err != nil || second == nil {
		t.Fatal(err)
	}
	if extra, err := c.s.claimJob(ctx); err != nil || extra != nil {
		t.Fatal("a third server exceeded the shared two-worker bound")
	}
	if first.Owner != a.owner || second.Owner != b.owner {
		t.Fatal("oldest accounts did not get the first turns")
	}
	logger := slog.New(slog.NewTextHandler(io.Discard, nil))
	a.s.processClaim(backgroundRequest(ctx), *first, logger)
	next, err := c.s.claimJob(ctx)
	if err != nil || next == nil || next.Owner != c.owner {
		t.Fatal("a large batch occupied the next turn ahead of a waiting user")
	}
	b.s.processClaim(backgroundRequest(ctx), *second, logger)
	c.s.processClaim(backgroundRequest(ctx), *next, logger)
	a.step(t)
}
func TestPostgresSyncHistoryAndExpiry(t *testing.T) {
	f := setupSync(t)
	ctx := context.Background()
	job := f.start(t, "catalogue")
	f.step(t)
	f.step(t)
	history, err := f.s.JobHistory(ctx, f.owner, job.ID, 1)
	if err != nil {
		t.Fatal(err)
	}
	previous := int64(1)
	for _, event := range history.Events {
		if event.Version <= previous {
			t.Fatal("job events were not ordered")
		}
		previous = event.Version
	}
	if len(history.Events) == 0 || history.Job.Version != previous {
		t.Fatal("progress history omitted committed events")
	}
	if _, err = f.s.pool.Exec(ctx, `UPDATE strava_catalogue SET expires_at=now()-interval '1 second' WHERE owner_id=$1`, f.owner); err != nil {
		t.Fatal(err)
	}
	cat, err := f.s.Catalogue(ctx, f.owner, "", 1)
	if err != nil || len(cat.Routes) != 0 || !cat.Expired {
		t.Fatal("expired private metadata was served")
	}
	if len(f.job(t, job.ID).Counts) == 0 {
		t.Fatal("catalogue expiration erased durable IDs/outcomes")
	}
}

func TestPostgresSyncCancelDuringDownloadKeepsFinishedItem(t *testing.T) {
	f := setupSync(t)
	ctx := context.Background()
	job := f.start(t, "selected", "1", "2")
	c, err := f.s.claimJob(ctx)
	if err != nil {
		t.Fatal(err)
	}
	if err = f.s.ControlJob(ctx, f.owner, job.ID, "cancel", nil); err != nil {
		t.Fatal(err)
	}
	prepared, err := routes.PrepareImport("Route 1", "road", []byte(syncGPX), stableKey(f.owner, f.account, 1))
	if err != nil {
		t.Fatal(err)
	}
	if err = f.s.finishStep(ctx, *c, nil, &prepared, nil); err != nil {
		t.Fatal(err)
	}
	got := f.job(t, job.ID)
	if got.State != "cancelled" || got.Counts["imported"] != 1 || got.Counts["cancelled"] != 1 {
		t.Fatalf("in-flight cancel=%+v", got)
	}
	if err = f.s.ControlJob(ctx, f.owner, job.ID, "resume", nil); err != nil {
		t.Fatal(err)
	}
	f.step(t)
	if got = f.job(t, job.ID); got.Counts["imported"] != 2 {
		t.Fatalf("resume lost previous success: %+v", got)
	}
}
func TestSyncNotificationsAreOwnerScopedAndBounded(t *testing.T) {
	s := &Service{hub: newSyncHub()}
	a, closeA, err := s.SubscribeSync("a")
	if err != nil {
		t.Fatal(err)
	}
	defer closeA()
	b, closeB, err := s.SubscribeSync("b")
	if err != nil {
		t.Fatal(err)
	}
	defer closeB()
	s.hub.publish("a")
	select {
	case <-a:
	default:
		t.Fatal("owner did not get a wake-up")
	}
	select {
	case <-b:
		t.Fatal("unrelated account was woken by a private job")
	default:
	}
	for i := 0; i < 4; i++ {
		_, close, err := s.SubscribeSync("a")
		if err != nil {
			t.Fatal(err)
		}
		defer close()
	}
	if _, _, err := s.SubscribeSync("a"); !errors.Is(err, ErrSyncStreams) {
		t.Fatal("unbounded stream fanout")
	}
	closeA()
	_, closeAgain, err := s.SubscribeSync("a")
	if err != nil {
		t.Fatal("closed stream did not release capacity")
	}
	defer closeAgain()
}

func TestPostgresSyncDeadlineCountsButShutdownDoesNot(t *testing.T) {
	for _, deadline := range []bool{false, true} {
		t.Run(fmt.Sprint("deadline=", deadline), func(t *testing.T) {
			f := setupSync(t)
			job := f.start(t, "selected", "1")
			c, err := f.s.claimJob(context.Background())
			if err != nil {
				t.Fatal(err)
			}
			var ctx context.Context
			var cancel context.CancelFunc
			if deadline {
				ctx, cancel = context.WithDeadline(context.Background(), time.Now().Add(-time.Second))
			} else {
				ctx, cancel = context.WithCancel(context.Background())
				cancel()
			}
			defer cancel()
			f.s.processClaim(ctx, *c, slog.New(slog.NewTextHandler(io.Discard, nil)))
			items, err := f.s.JobItems(context.Background(), f.owner, job.ID, 1, true)
			if err != nil || len(items.Items) != 1 {
				t.Fatalf("outcome=%+v %v", items, err)
			}
			expected := 0
			if deadline {
				expected = 1
			}
			if items.Items[0].Attempts != expected {
				t.Fatalf("attempts=%d, want %d", items.Items[0].Attempts, expected)
			}
		})
	}
}

func TestPostgresSyncDiscoverySkipsForeignRoutesWithoutEndingPagination(t *testing.T) {
	f := setupSync(t)
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		result := []Route{}
		switch r.URL.Query().Get("page") {
		case "1":
			// An entire page can contain saved routes created by other athletes.
			for i := int64(1); i <= RoutePageSize; i++ {
				result = append(result, Route{ID: i, Name: "Foreign", Type: 1, Athlete: athlete{ID: f.account + 1}})
			}
		case "2":
			result = []Route{
				{ID: 21, Name: "Mine", Type: 1, Athlete: athlete{ID: f.account}},
				{ID: 22, Name: "Unknown owner", Type: 1},
				{ID: 23, Name: "My run", Type: 2, Athlete: athlete{ID: f.account}},
			}
		}
		json.NewEncoder(w).Encode(result)
	}))
	defer server.Close()
	f.s.client.apiURL = server.URL
	job := f.start(t, "all")
	f.step(t)
	if got := f.job(t, job.ID); got.DiscoveryDone || got.Discovered != 0 {
		t.Fatalf("foreign page ended discovery: %+v", got)
	}
	f.step(t)
	cat, err := f.s.Catalogue(context.Background(), f.owner, "", 1)
	if err != nil || cat.Total != 1 || len(cat.Routes) != 1 || cat.Routes[0].ID != "21" {
		t.Fatalf("catalogue includes unowned routes: %+v, %v", cat, err)
	}
	var queued int
	if err := f.s.pool.QueryRow(context.Background(), `SELECT count(*) FROM sync_job_items WHERE job_id=$1`, job.ID).Scan(&queued); err != nil || queued != 1 {
		t.Fatalf("import-all queued %d items: %v", queued, err)
	}
}
