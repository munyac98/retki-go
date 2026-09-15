package ratelimit

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"strings"
	"time"

	redisrate "github.com/go-redis/redis_rate/v10"
	"github.com/redis/go-redis/v9"
)

type Policy struct {
	Rate   int
	Burst  int
	Period time.Duration
}

type Decision struct {
	Allowed    bool
	RetryAfter time.Duration
}

type Service struct {
	client    *redis.Client
	limiter   *redisrate.Limiter
	namespace string
}

func Open(rawURL, namespace string) (*Service, error) {
	options, err := redis.ParseURL(rawURL)
	if err != nil {
		return nil, fmt.Errorf("parse Redis URL: %w", err)
	}
	client := redis.NewClient(options)
	return &Service{
		client:    client,
		limiter:   redisrate.NewLimiter(client),
		namespace: strings.TrimSpace(namespace),
	}, nil
}

func (service *Service) Ping(ctx context.Context) error {
	return service.client.Ping(ctx).Err()
}

func (service *Service) Close() error {
	return service.client.Close()
}

func (service *Service) Allow(ctx context.Context, scope, identifier string, policy Policy) (Decision, error) {
	if policy.Rate < 1 || policy.Burst < 1 || policy.Period <= 0 {
		return Decision{}, fmt.Errorf("invalid rate limit policy")
	}
	result, err := service.limiter.Allow(ctx, service.key(scope, identifier), redisrate.Limit{
		Rate: policy.Rate, Burst: policy.Burst, Period: policy.Period,
	})
	if err != nil {
		return Decision{}, fmt.Errorf("check rate limit: %w", err)
	}
	return Decision{Allowed: result.Allowed > 0, RetryAfter: result.RetryAfter}, nil
}

func (service *Service) Reset(ctx context.Context, scope, identifier string) error {
	return service.limiter.Reset(ctx, service.key(scope, identifier))
}

func (service *Service) key(scope, identifier string) string {
	digest := sha256.Sum256([]byte(strings.TrimSpace(identifier)))
	return service.namespace + ":" + strings.TrimSpace(scope) + ":" + hex.EncodeToString(digest[:])
}
