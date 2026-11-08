package routes

import (
	"context"
	"errors"
	"io"
	"net/http"
	"strings"
	"sync/atomic"
	"testing"
	"time"
)

func TestBRouterRetriesTransientResponse(t *testing.T) {
	var attempts atomic.Int32
	client := &http.Client{Timeout: time.Second, Transport: roundTripFunc(func(_ *http.Request) (*http.Response, error) {
		if attempts.Add(1) == 1 {
			return response(http.StatusServiceUnavailable, "try again", http.Header{"Retry-After": []string{"0"}}), nil
		}
		return response(http.StatusOK, `{"features":[{"geometry":{"coordinates":[[-79.87,43.25],[-79.86,43.26]]}}]}`, nil), nil
	})}

	router := NewBRouter("https://router.example/route", client)
	result, err := router.Snap(context.Background(), []Point{{Latitude: 43.25, Longitude: -79.87}}, "gravel")
	if err != nil {
		t.Fatalf("Snap() error = %v", err)
	}
	if attempts.Load() != 2 || len(result.Points) != 2 {
		t.Fatalf("attempts/points = %d/%d, want 2/2", attempts.Load(), len(result.Points))
	}
}

func TestBRouterDoesNotRetryInvalidRoute(t *testing.T) {
	var attempts atomic.Int32
	client := &http.Client{Timeout: time.Second, Transport: roundTripFunc(func(_ *http.Request) (*http.Response, error) {
		attempts.Add(1)
		return response(http.StatusBadRequest, "invalid", nil), nil
	})}

	router := NewBRouter("https://router.example/route", client)
	_, err := router.Snap(context.Background(), []Point{{Latitude: 43.25, Longitude: -79.87}}, "gravel")
	if err != ErrNoRoute {
		t.Fatalf("Snap() error = %v, want ErrNoRoute", err)
	}
	if attempts.Load() != 1 {
		t.Fatalf("attempts = %d, want 1", attempts.Load())
	}
}

type roundTripFunc func(*http.Request) (*http.Response, error)

func (roundTrip roundTripFunc) RoundTrip(request *http.Request) (*http.Response, error) {
	return roundTrip(request)
}

func response(status int, body string, headers http.Header) *http.Response {
	if headers == nil {
		headers = make(http.Header)
	}
	return &http.Response{
		StatusCode: status,
		Header:     headers,
		Body:       io.NopCloser(strings.NewReader(body)),
	}
}

func TestBRouterTransportFailureDoesNotExposeRequest(t *testing.T) {
	client := &http.Client{Transport: roundTripFunc(func(request *http.Request) (*http.Response, error) {
		return nil, errors.New("transport failed for " + request.URL.String())
	})}
	router := NewBRouter("https://router.example/route?key=private-token-fixture", client)
	_, err := router.Snap(context.Background(), []Point{{Longitude: -79.87, Latitude: 43.25}}, "gravel")
	if !errors.Is(err, ErrUnavailable) || strings.Contains(err.Error(), "private-token-fixture") || strings.Contains(err.Error(), "lonlats") {
		t.Fatal("transport failure should expose only the unavailable classification")
	}
}
