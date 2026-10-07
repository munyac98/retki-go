package featureflags

import (
	"context"
	"fmt"
	"log/slog"
	"sync"
	"time"

	"github.com/launchdarkly/go-sdk-common/v3/ldcontext"
	ld "github.com/launchdarkly/go-server-sdk/v7"
)

type Key string

const (
	RouteBuilder     Key = "route-builder"
	NaturalSearch    Key = "natural-ride-search"
	PlacesAlongRoute Key = "places-along-route"
	AIRoutePlanner   Key = "ai-route-planner"
	InstagramStory   Key = "instagram-story-composer"
	AlternateRoutes  Key = "alternate-routes"
)

var defaults = map[Key]bool{
	RouteBuilder:     true,
	NaturalSearch:    false,
	PlacesAlongRoute: false,
	AIRoutePlanner:   false,
	InstagramStory:   false,
	AlternateRoutes:  false,
}

type Subject struct {
	Key       string
	Email     string
	Anonymous bool
}

type Config struct {
	SDKKey      string
	InitTimeout time.Duration
	Logger      *slog.Logger
}

type boolEvaluator interface {
	BoolVariation(string, ldcontext.Context, bool) (bool, error)
}

type Service struct {
	client    *ld.LDClient
	evaluator boolEvaluator
	logger    *slog.Logger
	failures  sync.Map
}

func New(config Config) (*Service, error) {
	logger := config.Logger
	if logger == nil {
		logger = slog.Default()
	}
	service := &Service{logger: logger}
	if config.SDKKey == "" {
		return service, nil
	}

	timeout := config.InitTimeout
	if timeout <= 0 {
		timeout = 5 * time.Second
	}
	client, err := ld.MakeClient(config.SDKKey, timeout)
	if err != nil {
		if client != nil {
			_ = client.Close()
		}
		return service, fmt.Errorf("initialize LaunchDarkly: %w", err)
	}

	service.client = client
	service.evaluator = client
	return service, nil
}

func (service *Service) Enabled(ctx context.Context, key Key, subject Subject) bool {
	fallback, known := defaults[key]
	if !known {
		service.logFailureOnce(key, fmt.Errorf("unknown feature flag"))
		return false
	}
	if service.evaluator == nil {
		return fallback
	}

	subjectKey := subject.Key
	if subjectKey == "" {
		subjectKey = "anonymous"
		subject.Anonymous = true
	}
	builder := ldcontext.NewBuilder(subjectKey).Anonymous(subject.Anonymous)
	if subject.Email != "" {
		builder.Name(subject.Email).SetString("email", subject.Email)
	}
	evaluationContext := builder.Build()
	value, err := service.evaluator.BoolVariation(string(key), evaluationContext, fallback)
	if err != nil {
		service.logFailureOnce(key, err)
		return fallback
	}
	return value
}

func (service *Service) Configured() bool {
	return service.evaluator != nil
}

func (service *Service) Close() error {
	if service.client == nil {
		return nil
	}
	return service.client.Close()
}

func (service *Service) logFailureOnce(key Key, err error) {
	if _, alreadyLogged := service.failures.LoadOrStore(key, struct{}{}); alreadyLogged {
		return
	}
	service.logger.Warn("feature flag evaluation failed; using default", "flag", key, "error", err)
}
