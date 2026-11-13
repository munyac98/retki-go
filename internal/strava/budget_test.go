package strava

import (
	"context"
	"errors"
	"net/http"
	"sync"
	"testing"
	"time"

	"github.com/munyac98/retki-go/internal/dbtest"
)

func testBudget(t *testing.T, limits [4]int, now *time.Time) *budget {
	pool := dbtest.Open(t)
	application := "test:" + dbtest.Unique(t)
	t.Cleanup(func() {
		pool.Exec(context.Background(), `DELETE FROM provider_rate_limits WHERE application_id=$1`, application)
	})
	return &budget{pool: pool, application: application, defaults: limits, now: func() time.Time { return *now }}
}
func headers(limits, usage, readLimits, readUsage string, status int) *http.Response {
	h := http.Header{}
	h.Set("X-RateLimit-Limit", limits)
	h.Set("X-RateLimit-Usage", usage)
	h.Set("X-ReadRateLimit-Limit", readLimits)
	h.Set("X-ReadRateLimit-Usage", readUsage)
	return &http.Response{Header: h, StatusCode: status}
}
func TestPostgresBudgetReservationsAcrossInstances(t *testing.T) {
	now := time.Date(2026, 11, 13, 12, 1, 0, 0, time.UTC)
	b := testBudget(t, [4]int{100, 1000, 2, 1000}, &now)
	other := *b // Another application instance uses the same database budget.
	var wg sync.WaitGroup
	var mu sync.Mutex
	reservations := []reservation{}
	waits := 0
	for i := 0; i < 8; i++ {
		wg.Add(1)
		go func(i int) {
			defer wg.Done()
			client := b
			if i%2 == 1 {
				client = &other
			}
			r, err := client.acquire(context.Background())
			mu.Lock()
			defer mu.Unlock()
			if err == nil {
				reservations = append(reservations, r)
			} else {
				var wait *BudgetWait
				if !errors.As(err, &wait) {
					t.Error(err)
				}
				waits++
			}
		}(i)
	}
	wg.Wait()
	if len(reservations) != 2 || waits != 6 {
		t.Fatalf("reserved=%d waiting=%d", len(reservations), waits)
	}
	// Responses arriving out of order must not reopen a used allowance.
	for _, r := range reservations {
		if err := b.reconcile(context.Background(), r, headers("100,1000", "1,1", "2,1000", "1,1", 200)); err != nil {
			t.Fatal(err)
		}
	}
	if _, err := b.acquire(context.Background()); err == nil {
		t.Fatal("old usage reopened budget")
	}
	old := reservations[0]
	now = time.Date(2026, 11, 13, 12, 15, 1, 0, time.UTC)
	if _, err := b.acquire(context.Background()); err == nil {
		t.Fatal("reset safety margin was bypassed")
	}
	now = now.Add(2 * time.Second)
	if _, err := b.acquire(context.Background()); err != nil {
		t.Fatal(err)
	}
	if err := b.reconcile(context.Background(), old, headers("100,1000", "100,2", "2,1000", "2,2", 200)); err != nil {
		t.Fatal(err)
	}
	qs, err := b.snapshot(context.Background())
	if err != nil {
		t.Fatal(err)
	}
	if qs[0].Used != 1 {
		t.Fatalf("old-window response poisoned fresh usage: %+v", qs)
	}
}
func TestPostgresBudgetReconcilesPendingAndDaily429(t *testing.T) {
	now := time.Date(2026, 11, 13, 12, 1, 0, 0, time.UTC)
	b := testBudget(t, [4]int{200, 2000, 100, 1000}, &now)
	r, err := b.acquire(context.Background())
	if err != nil {
		t.Fatal(err)
	}
	_, err = b.acquire(context.Background())
	if err != nil {
		t.Fatal(err)
	}
	if err = b.reconcile(context.Background(), r, headers("200,2000", "100,2000", "100,1000", "99,999", 429)); err != nil {
		t.Fatal(err)
	}
	_, err = b.acquire(context.Background())
	var wait *BudgetWait
	if !errors.As(err, &wait) {
		t.Fatalf("expected quota wait, got %v", err)
	}
	if wait.Until.Before(time.Date(2026, 11, 14, 0, 0, 0, 0, time.UTC)) {
		t.Fatalf("daily exhaustion should wait for midnight: %v", wait.Until)
	}
	qs, err := b.snapshot(context.Background())
	if err != nil {
		t.Fatal(err)
	}
	if qs[2].Used != 100 {
		t.Fatalf("outstanding request was not accounted for: %+v", qs)
	}
}
func TestPostgresBudgetMissingHeadersAndInteractiveReserve(t *testing.T) {
	now := time.Date(2026, 11, 13, 12, 1, 0, 0, time.UTC)
	b := testBudget(t, [4]int{4, 40, 4, 40}, &now)
	b.reserve = 2
	for i := 0; i < 2; i++ {
		r, err := b.acquire(backgroundRequest(context.Background()))
		if err != nil {
			t.Fatal(err)
		}
		if err = b.reconcile(context.Background(), r, nil); err != nil {
			t.Fatal(err)
		}
	}
	if _, err := b.acquire(backgroundRequest(context.Background())); err == nil {
		t.Fatal("background work used interactive reserve")
	}
	for i := 0; i < 2; i++ {
		r, err := b.acquire(context.Background())
		if err != nil {
			t.Fatal(err)
		}
		if err = b.reconcile(context.Background(), r, &http.Response{Header: http.Header{}, StatusCode: 200}); err != nil {
			t.Fatal(err)
		}
	}
	if _, err := b.acquire(context.Background()); err == nil {
		t.Fatal("missing headers created unlimited capacity")
	}
}
func TestRetryClassification(t *testing.T) {
	now := time.Date(2026, 11, 13, 12, 1, 0, 0, time.UTC)
	for _, test := range []struct {
		err                     error
		code                    string
		retry, reconnect, quota bool
	}{
		{&BudgetWait{now.Add(time.Hour)}, "rate_limited", false, false, true},
		{&APIError{Status: 429}, "rate_limited", false, false, true},
		{&APIError{Status: 503}, "temporary_failure", true, false, false},
		{&TransportError{errors.New("secret URL")}, "temporary_failure", true, false, false},
		{ErrReconnect, "reconnect_required", false, true, false},
		{&APIError{Status: 403}, "permission_denied", false, false, false},
		{&APIError{Status: 404}, "route_unavailable", false, false, false},
		{&invalidImport{errors.New("bad GPX")}, "invalid_gpx", false, false, false},
		{errors.New("database failure"), "service_unavailable", true, false, false},
	} {
		f := classifyFailure(test.err, now, 1)
		if f.code != test.code || f.retry != test.retry || f.reconnect != test.reconnect || f.quota != test.quota {
			t.Errorf("%T -> %+v", test.err, f)
		}
	}
	if retryTime(now, 1, 0).Sub(now) != 1500*time.Millisecond || retryTime(now, 10, 1).Sub(now) > 75*time.Second {
		t.Fatal("backoff cap/jitter changed")
	}
}
