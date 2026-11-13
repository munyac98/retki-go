package strava

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

// BudgetWait is scheduling information, not a failed processing attempt.
type BudgetWait struct{ Until time.Time }

func (e *BudgetWait) Error() string { return "Waiting for Strava's request allowance." }

type backgroundKey struct{}

func backgroundRequest(ctx context.Context) context.Context {
	return context.WithValue(ctx, backgroundKey{}, true)
}

type budget struct {
	pool        *pgxpool.Pool
	application string
	defaults    [4]int
	reserve     int
	now         func() time.Time
}
type quota struct {
	Name    string    `json:"name"`
	Start   time.Time `json:"-"`
	Reset   time.Time `json:"resetAt"`
	Limit   int       `json:"limit"`
	Used    int       `json:"used"`
	Pending int       `json:"-"`
	Blocked time.Time `json:"-"`
}
type reservation struct{ windows []quota }

var budgetNames = [4]string{"overall_short", "overall_day", "read_short", "read_day"}

func quotaWindow(now time.Time, daily bool) (time.Time, time.Time) {
	now = now.UTC()
	if daily {
		start := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, time.UTC)
		return start, start.Add(24 * time.Hour)
	}
	start := now.Truncate(15 * time.Minute)
	return start, start.Add(15 * time.Minute)
}
func (b *budget) load(ctx context.Context, tx pgx.Tx) ([]quota, error) {
	now := b.now()
	result := make([]quota, 0, 4)
	for i, name := range budgetNames {
		start, reset := quotaWindow(now, i%2 == 1)
		_, err := tx.Exec(ctx, `INSERT INTO provider_rate_limits(application_id,budget,window_start,reset_at,allowance) VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING`, b.application, name, start, reset.Add(2*time.Second), b.defaults[i])
		if err != nil {
			return nil, err
		}
		var q quota
		q.Name = name
		err = tx.QueryRow(ctx, `SELECT window_start,reset_at,allowance,used,in_flight,GREATEST(blocked_until,'epoch'::timestamptz) FROM provider_rate_limits WHERE application_id=$1 AND budget=$2 FOR UPDATE`, b.application, name).Scan(&q.Start, &q.Reset, &q.Limit, &q.Used, &q.Pending, &q.Blocked)
		if err != nil {
			return nil, err
		}
		// Honor the reset safety margin, rather than re-opening at the exact boundary.
		if !now.Before(q.Reset) {
			q.Start = start
			q.Reset = reset.Add(2 * time.Second)
			q.Used = 0
			q.Pending = 0
			_, err = tx.Exec(ctx, `UPDATE provider_rate_limits SET window_start=$3,reset_at=$4,used=0,in_flight=0 WHERE application_id=$1 AND budget=$2`, b.application, name, q.Start, q.Reset)
			if err != nil {
				return nil, err
			}
		}
		result = append(result, q)
	}
	return result, nil
}
func (b *budget) acquire(ctx context.Context) (reservation, error) {
	tx, err := b.pool.Begin(ctx)
	if err != nil {
		return reservation{}, err
	}
	defer tx.Rollback(ctx)
	qs, err := b.load(ctx, tx)
	if err != nil {
		return reservation{}, err
	}
	now := b.now()
	var until time.Time
	for _, q := range qs {
		margin := 0
		if ctx.Value(backgroundKey{}) == true {
			margin = min(b.reserve, max(0, q.Limit-1))
		}
		if q.Used >= q.Limit-margin && q.Reset.After(until) {
			until = q.Reset
		}
		if q.Blocked.After(now) && q.Blocked.After(until) {
			until = q.Blocked
		}
	}
	if !until.IsZero() {
		if err = tx.Commit(ctx); err != nil {
			return reservation{}, err
		}
		return reservation{}, &BudgetWait{until}
	}
	for _, q := range qs {
		if _, err = tx.Exec(ctx, `UPDATE provider_rate_limits SET used=used+1,in_flight=in_flight+1,updated_at=now() WHERE application_id=$1 AND budget=$2`, b.application, q.Name); err != nil {
			return reservation{}, err
		}
	}
	if err = tx.Commit(ctx); err != nil {
		return reservation{}, err
	}
	return reservation{qs}, nil
}
func headerPair(h http.Header, name string) ([2]int, bool) {
	var result [2]int
	parts := strings.Split(h.Get(name), ",")
	if len(parts) != 2 {
		return result, false
	}
	for i, part := range parts {
		n, err := strconv.Atoi(strings.TrimSpace(part))
		if err != nil || n < 0 {
			return result, false
		}
		result[i] = n
	}
	return result, true
}
func retryAfter(h http.Header, now time.Time) time.Time {
	raw := h.Get("Retry-After")
	if seconds, err := strconv.Atoi(raw); err == nil && seconds > 0 {
		return now.Add(time.Duration(seconds) * time.Second)
	}
	if parsed, err := http.ParseTime(raw); err == nil && parsed.After(now) {
		return parsed
	}
	return time.Time{}
}
func (b *budget) reconcile(ctx context.Context, r reservation, response *http.Response) error {
	tx, err := b.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	qs, err := b.load(ctx, tx)
	if err != nil {
		return err
	}
	var headers http.Header
	status := 0
	if response != nil {
		headers = response.Header
		status = response.StatusCode
	}
	now := b.now()
	var blocked time.Time
	if status == 429 {
		blocked = retryAfter(headers, now)
		if blocked.IsZero() {
			blocked = qs[0].Reset
		}
		for _, q := range qs {
			if q.Used >= q.Limit && q.Reset.After(blocked) {
				blocked = q.Reset
			}
		}
	}
	for i := range qs {
		q := &qs[i]
		// Old responses may cross a reset. Ignore their usage in the fresh window.
		if !q.Start.Equal(r.windows[i].Start) {
			continue
		}
		q.Pending = max(0, q.Pending-1)
		prefix := "X-RateLimit-"
		if i >= 2 {
			prefix = "X-ReadRateLimit-"
		}
		if limits, ok := headerPair(headers, prefix+"Limit"); ok && limits[i%2] > 0 {
			q.Limit = limits[i%2]
		}
		if usage, ok := headerPair(headers, prefix+"Usage"); ok {
			q.Used = max(q.Used, usage[i%2]+q.Pending)
		}
		if status == 429 && q.Used >= q.Limit && q.Reset.After(blocked) {
			blocked = q.Reset
		}
	}
	// Determine the full wait before persisting any budget (the daily header may
	// require a longer wait than the first short-window header).
	for i, q := range qs {
		if !q.Start.Equal(r.windows[i].Start) {
			continue
		}
		if blocked.After(q.Blocked) {
			q.Blocked = blocked
		}
		if _, err = tx.Exec(ctx, `UPDATE provider_rate_limits SET allowance=$3,used=$4,in_flight=$5,blocked_until=$6,updated_at=now() WHERE application_id=$1 AND budget=$2`, b.application, q.Name, q.Limit, q.Used, q.Pending, q.Blocked); err != nil {
			return err
		}
	}

	return tx.Commit(ctx)
}
func (b *budget) snapshot(ctx context.Context) ([]quota, error) {
	tx, err := b.pool.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback(ctx)
	qs, err := b.load(ctx, tx)
	if err != nil {
		return nil, err
	}
	return qs, tx.Commit(ctx)
}

// TransportError deliberately omits URLs, tokens and provider bodies from its text.
type TransportError struct{ cause error }

func (e *TransportError) Error() string { return "Strava could not be reached." }
func (e *TransportError) Unwrap() error { return e.cause }

var ErrBudgetState = errors.New("Strava request allowance could not be recorded; requests are paused")

func budgetError(err error) error { return fmt.Errorf("%w: %w", ErrBudgetState, err) }
