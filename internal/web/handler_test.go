package web

import (
	"context"
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"testing"
)

type readinessStub struct {
	err error
}

func (stub readinessStub) Ping(context.Context) error {
	return stub.err
}

func TestHealthEndpoints(t *testing.T) {
	handler := NewHandler(Dependencies{
		Logger:             slog.New(slog.NewTextHandler(io.Discard, nil)),
		Release:            "test-release",
		Readiness:          readinessStub{},
		RateLimitReadiness: readinessStub{},
	})

	for _, path := range []string{"/api/health", "/api/ready"} {
		t.Run(path, func(t *testing.T) {
			request := httptest.NewRequest(http.MethodGet, path, nil)
			response := httptest.NewRecorder()

			handler.ServeHTTP(response, request)

			if response.Code != http.StatusOK {
				t.Fatalf("status = %d, want %d", response.Code, http.StatusOK)
			}
			if response.Header().Get("Cache-Control") != "no-store" {
				t.Fatalf("Cache-Control = %q, want no-store", response.Header().Get("Cache-Control"))
			}
			if response.Header().Get("X-Content-Type-Options") != "nosniff" {
				t.Fatalf("X-Content-Type-Options = %q, want nosniff", response.Header().Get("X-Content-Type-Options"))
			}

			var body healthResponse
			if err := json.NewDecoder(response.Body).Decode(&body); err != nil {
				t.Fatalf("decode response: %v", err)
			}
			if !body.OK || body.Release != "test-release" {
				t.Fatalf("body = %#v, want ok response with release", body)
			}
		})
	}
}

func TestReadinessReportsUnavailableDependency(t *testing.T) {
	handler := NewHandler(Dependencies{
		Logger:             slog.New(slog.NewTextHandler(io.Discard, nil)),
		Release:            "test-release",
		Readiness:          readinessStub{err: context.DeadlineExceeded},
		RateLimitReadiness: readinessStub{},
	})
	request := httptest.NewRequest(http.MethodGet, "/api/ready", nil)
	response := httptest.NewRecorder()

	handler.ServeHTTP(response, request)

	if response.Code != http.StatusServiceUnavailable {
		t.Fatalf("status = %d, want %d", response.Code, http.StatusServiceUnavailable)
	}

	var body readinessResponse
	if err := json.NewDecoder(response.Body).Decode(&body); err != nil {
		t.Fatalf("decode response: %v", err)
	}
	if body.OK || body.Checks["database"] != "unavailable" {
		t.Fatalf("body = %#v, want unavailable database", body)
	}
}

func TestReadinessKeepsServingWhenRateLimitStoreIsUnavailable(t *testing.T) {
	handler := NewHandler(Dependencies{
		Logger:             slog.New(slog.NewTextHandler(io.Discard, nil)),
		Release:            "test-release",
		Readiness:          readinessStub{},
		RateLimitReadiness: readinessStub{err: context.DeadlineExceeded},
	})
	request := httptest.NewRequest(http.MethodGet, "/api/ready", nil)
	response := httptest.NewRecorder()

	handler.ServeHTTP(response, request)

	if response.Code != http.StatusOK {
		t.Fatalf("status = %d, want %d", response.Code, http.StatusOK)
	}
	var body readinessResponse
	if err := json.NewDecoder(response.Body).Decode(&body); err != nil {
		t.Fatalf("decode response: %v", err)
	}
	if !body.OK || body.Checks["rateLimitStore"] != "unavailable" {
		t.Fatalf("body = %#v, want available service with degraded rate-limit store", body)
	}
}

func TestSecurityHeadersAndCrossSitePostProtection(t *testing.T) {
	handler := NewHandler(Dependencies{Logger: slog.New(slog.NewTextHandler(io.Discard, nil))})
	request := httptest.NewRequest(http.MethodGet, "/api/health", nil)
	response := httptest.NewRecorder()
	handler.ServeHTTP(response, request)

	if response.Header().Get("Content-Security-Policy") == "" || response.Header().Get("X-Frame-Options") != "DENY" {
		t.Fatalf("security headers were not applied: %#v", response.Header())
	}

	request = httptest.NewRequest(http.MethodPost, "/login", nil)
	request.Header.Set("Sec-Fetch-Site", "cross-site")
	response = httptest.NewRecorder()
	handler.ServeHTTP(response, request)
	if response.Code != http.StatusForbidden {
		t.Fatalf("cross-site POST status = %d, want %d", response.Code, http.StatusForbidden)
	}
}
