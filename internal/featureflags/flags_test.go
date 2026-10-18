package featureflags

import (
	"context"
	"errors"
	"io"
	"log/slog"
	"testing"

	"github.com/launchdarkly/go-sdk-common/v3/ldcontext"
)

type evaluatorStub struct {
	value bool
	err   error
}

func (stub evaluatorStub) BoolVariation(string, ldcontext.Context, bool) (bool, error) {
	return stub.value, stub.err
}

func TestUnconfiguredServiceUsesSafeDefaults(t *testing.T) {
	service, err := New(Config{Logger: slog.New(slog.NewTextHandler(io.Discard, nil))})
	if err != nil {
		t.Fatalf("New() error = %v", err)
	}

	if service.Configured() {
		t.Fatal("Configured() = true, want false")
	}
	if !service.Enabled(context.Background(), RouteBuilder, Subject{}) {
		t.Fatal("RouteBuilder disabled without LaunchDarkly, want true")
	}
	if service.Enabled(context.Background(), Key("unknown-flag"), Subject{}) {
		t.Fatal("unknown flag enabled without LaunchDarkly, want false")
	}
}

func TestEvaluationFailureUsesSafeDefault(t *testing.T) {
	service := &Service{
		evaluator: evaluatorStub{value: false, err: errors.New("unavailable")},
		logger:    slog.New(slog.NewTextHandler(io.Discard, nil)),
	}

	if !service.Enabled(context.Background(), RouteBuilder, Subject{Key: "user-1"}) {
		t.Fatal("RouteBuilder disabled after evaluation error, want default true")
	}
}

func TestConfiguredServiceUsesEvaluatedValue(t *testing.T) {
	service := &Service{
		evaluator: evaluatorStub{value: false},
		logger:    slog.New(slog.NewTextHandler(io.Discard, nil)),
	}

	if service.Enabled(context.Background(), RouteBuilder, Subject{Key: "user-1"}) {
		t.Fatal("RouteBuilder enabled, want evaluated false")
	}
}
