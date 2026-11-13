package ratelimit

import (
	"context"
	"fmt"
	"time"

	"github.com/redis/go-redis/v9"
)

type Budget struct {
	Hourly int
	Daily  int
}

// One atomic reservation covers both UTC windows across all app instances.
// Redis supplies the clock, so app clock differences cannot reset the budget.
var reserveBudget = redis.NewScript(`
local now = tonumber(redis.call('TIME')[1])
local hour = math.floor(now / 3600)
local day = math.floor(now / 86400)
local saved = redis.call('HMGET', KEYS[1], 'hour', 'hour_count', 'day', 'day_count')
local hourly = 0
local daily = 0
if tonumber(saved[1]) == hour then hourly = tonumber(saved[2]) or 0 end
if tonumber(saved[3]) == day then daily = tonumber(saved[4]) or 0 end
local wait = 0
if hourly >= tonumber(ARGV[1]) then wait = (hour + 1) * 3600 - now end
if daily >= tonumber(ARGV[2]) then wait = math.max(wait, (day + 1) * 86400 - now) end
if wait > 0 then return wait end
redis.call('HSET', KEYS[1], 'hour', hour, 'hour_count', hourly + 1, 'day', day, 'day_count', daily + 1)
redis.call('EXPIREAT', KEYS[1], (day + 1) * 86400)
return 0
`)

// AllowBudget reserves an attempt, not a confirmed delivery. Failures retain
// their reservation because an upstream service may already have accepted it.
func (service *Service) AllowBudget(ctx context.Context, scope string, budget Budget) (Decision, error) {
	if budget.Hourly < 1 || budget.Daily < 1 {
		return Decision{}, fmt.Errorf("budget limits must be positive")
	}
	seconds, err := reserveBudget.Run(ctx, service.client, []string{service.key("budget", scope)}, budget.Hourly, budget.Daily).Int64()
	if err != nil {
		return Decision{}, fmt.Errorf("reserve budget: %w", err)
	}
	return Decision{Allowed: seconds == 0, RetryAfter: time.Duration(seconds) * time.Second}, nil
}
