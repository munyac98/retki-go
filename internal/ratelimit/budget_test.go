package ratelimit

import (
	"context"
	"fmt"
	"os"
	"sync"
	"sync/atomic"
	"testing"
	"time"
)

func testRedis(t *testing.T) *Service {
	t.Helper()
	endpoint := os.Getenv("TEST_REDIS_URL")
	if endpoint == "" {
		t.Skip("TEST_REDIS_URL is not set")
	}
	s, err := Open(endpoint, fmt.Sprintf("retki-test:%s:%d", t.Name(), time.Now().UnixNano()))
	if err != nil {
		t.Fatal(err)
	}
	if err = s.Ping(context.Background()); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		if err := s.client.Del(context.Background(), s.key("budget", "email")).Err(); err != nil {
			t.Error(err)
		}
		s.Close()
	})
	return s
}

func TestRedisBudgetIsAtomicAcrossInstances(t *testing.T) {
	first := testRedis(t)
	second, err := Open(os.Getenv("TEST_REDIS_URL"), first.namespace)
	if err != nil {
		t.Fatal(err)
	}
	defer second.Close()
	var allowed atomic.Int32
	var wg sync.WaitGroup
	for i := 0; i < 100; i++ {
		wg.Add(1)
		go func(i int) {
			defer wg.Done()
			s := first
			if i%2 == 0 {
				s = second
			}
			result, err := s.AllowBudget(context.Background(), "email", Budget{Hourly: 7, Daily: 20})
			if err != nil {
				t.Error(err)
				return
			}
			if result.Allowed {
				allowed.Add(1)
			} else if result.RetryAfter <= 0 || result.RetryAfter > time.Hour {
				t.Errorf("retry=%s", result.RetryAfter)
			}
		}(i)
	}
	wg.Wait()
	if allowed.Load() != 7 {
		t.Fatalf("allowed=%d, want exactly 7", allowed.Load())
	}
}

func TestRedisBudgetResetsWindowsWithoutSpendingDeniedAttempts(t *testing.T) {
	s := testRedis(t)
	ctx := context.Background()
	now, err := s.client.Time(ctx).Result()
	if err != nil {
		t.Fatal(err)
	}
	hour, day := now.Unix()/3600, now.Unix()/86400
	key := s.key("budget", "email")
	for _, tc := range []struct {
		name                           string
		hour, day, hourCount, dayCount int64
		allowed                        bool
		wantHour, wantDay              int64
	}{
		{"new hour retains daily usage", hour - 1, day, 100, 2, true, 1, 3},
		{"daily cap despite new hour", hour - 1, day, 100, 3, false, 100, 3},
		{"new day resets both", hour - 24, day - 1, 100, 100, true, 1, 1},
	} {
		t.Run(tc.name, func(t *testing.T) {
			if err := s.client.HSet(ctx, key, "hour", tc.hour, "day", tc.day, "hour_count", tc.hourCount, "day_count", tc.dayCount).Err(); err != nil {
				t.Fatal(err)
			}
			decision, err := s.AllowBudget(ctx, "email", Budget{Hourly: 2, Daily: 3})
			if err != nil || decision.Allowed != tc.allowed {
				t.Fatalf("decision=%+v err=%v", decision, err)
			}
			counts, err := s.client.HMGet(ctx, key, "hour_count", "day_count").Result()
			if err != nil || fmt.Sprint(counts) != fmt.Sprint([]int64{tc.wantHour, tc.wantDay}) {
				t.Fatalf("counts=%v err=%v", counts, err)
			}
			if tc.allowed {
				ttl, err := s.client.TTL(ctx, key).Result()
				if err != nil || ttl <= 0 || ttl > 24*time.Hour {
					t.Fatalf("TTL=%s err=%v", ttl, err)
				}
			}
		})
	}
}
