package routes

import (
	"context"
	"errors"
	"testing"
)

type engineFunc func(context.Context, []Point, string) (SnappedRoute, error)

func (function engineFunc) Snap(ctx context.Context, points []Point, rideType string) (SnappedRoute, error) {
	return function(ctx, points, rideType)
}

func TestFallbackEnginePreservesNoRoute(t *testing.T) {
	fallbackCalled := false
	engine := NewFallbackEngine(
		engineFunc(func(context.Context, []Point, string) (SnappedRoute, error) {
			return SnappedRoute{}, ErrNoRoute
		}),
		engineFunc(func(context.Context, []Point, string) (SnappedRoute, error) {
			fallbackCalled = true
			return SnappedRoute{}, nil
		}),
	)

	_, err := engine.Snap(context.Background(), []Point{{}, {}}, "road")
	if !errors.Is(err, ErrNoRoute) {
		t.Fatalf("Snap() error = %v, want ErrNoRoute", err)
	}
	if fallbackCalled {
		t.Fatal("Snap() called fallback after a definitive no-route response")
	}
}

func TestFallbackEngineUsesFallbackForUnavailableProvider(t *testing.T) {
	want := SnappedRoute{DistanceM: 1200}
	engine := NewFallbackEngine(
		engineFunc(func(context.Context, []Point, string) (SnappedRoute, error) {
			return SnappedRoute{}, ErrUnavailable
		}),
		engineFunc(func(context.Context, []Point, string) (SnappedRoute, error) {
			return want, nil
		}),
	)

	got, err := engine.Snap(context.Background(), []Point{{}, {}}, "road")
	if err != nil {
		t.Fatalf("Snap() error = %v", err)
	}
	if got.DistanceM != want.DistanceM {
		t.Fatalf("Snap() distance = %d, want %d", got.DistanceM, want.DistanceM)
	}
}
