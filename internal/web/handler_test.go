package web

import (
	"context"
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

type readinessStub struct {
	err error
}

func TestFoundationPage(t *testing.T) {
	handler := NewHandler(Dependencies{
		Logger:    slog.New(slog.NewTextHandler(io.Discard, nil)),
		Release:   "test-release",
		Readiness: readinessStub{},
	})
	request := httptest.NewRequest(http.MethodGet, "/", nil)
	response := httptest.NewRecorder()

	handler.ServeHTTP(response, request)

	if response.Code != http.StatusOK {
		t.Fatalf("status = %d, want %d", response.Code, http.StatusOK)
	}
	if body := response.Body.String(); !strings.Contains(body, "Go service ready") || !strings.Contains(body, "test-release") {
		t.Fatalf("body does not contain foundation status: %q", body)
	}
}

func (stub readinessStub) Ping(context.Context) error {
	return stub.err
}

func TestHealthEndpoints(t *testing.T) {
	handler := NewHandler(Dependencies{
		Logger:    slog.New(slog.NewTextHandler(io.Discard, nil)),
		Release:   "test-release",
		Readiness: readinessStub{},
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
		Logger:    slog.New(slog.NewTextHandler(io.Discard, nil)),
		Release:   "test-release",
		Readiness: readinessStub{err: context.DeadlineExceeded},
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
