package web

import (
	"context"
	"encoding/json"
	"log/slog"
	"net/http"
	"time"

	"github.com/a-h/templ"
	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/munyac98/retki-go/internal/web/pages"
)

type Dependencies struct {
	Logger           *slog.Logger
	Release          string
	Readiness        ReadinessChecker
	ReadinessTimeout time.Duration
}

type ReadinessChecker interface {
	Ping(context.Context) error
}

type healthResponse struct {
	OK      bool   `json:"ok"`
	Release string `json:"release"`
}

type readinessResponse struct {
	OK      bool              `json:"ok"`
	Checks  map[string]string `json:"checks"`
	Release string            `json:"release"`
}

func NewHandler(dependencies Dependencies) http.Handler {
	if dependencies.Logger == nil {
		dependencies.Logger = slog.Default()
	}

	router := chi.NewRouter()
	router.Use(middleware.RequestID)
	router.Use(middleware.Recoverer)
	router.Use(noSniff)

	router.Get("/", templ.Handler(pages.Foundation(dependencies.Release)).ServeHTTP)
	router.Get("/api/health", healthHandler(dependencies.Release))
	router.Get("/api/ready", readinessHandler(dependencies))

	return router
}

func readinessHandler(dependencies Dependencies) http.HandlerFunc {
	return func(response http.ResponseWriter, request *http.Request) {
		response.Header().Set("Cache-Control", "no-store")
		response.Header().Set("Content-Type", "application/json; charset=utf-8")

		status := http.StatusOK
		result := readinessResponse{
			OK:      true,
			Checks:  map[string]string{"database": "ok"},
			Release: dependencies.Release,
		}

		if dependencies.Readiness == nil {
			status = http.StatusServiceUnavailable
			result.OK = false
			result.Checks["database"] = "not configured"
		} else {
			timeout := dependencies.ReadinessTimeout
			if timeout <= 0 {
				timeout = 2 * time.Second
			}
			ctx, cancel := context.WithTimeout(request.Context(), timeout)
			defer cancel()
			if err := dependencies.Readiness.Ping(ctx); err != nil {
				status = http.StatusServiceUnavailable
				result.OK = false
				result.Checks["database"] = "unavailable"
			}
		}

		response.WriteHeader(status)
		if err := json.NewEncoder(response).Encode(result); err != nil {
			dependencies.Logger.Error("encode readiness response", "error", err)
		}
	}
}

func healthHandler(release string) http.HandlerFunc {
	return func(response http.ResponseWriter, _ *http.Request) {
		response.Header().Set("Cache-Control", "no-store")
		response.Header().Set("Content-Type", "application/json; charset=utf-8")
		if err := json.NewEncoder(response).Encode(healthResponse{OK: true, Release: release}); err != nil {
			http.Error(response, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
		}
	}
}

func noSniff(next http.Handler) http.Handler {
	return http.HandlerFunc(func(response http.ResponseWriter, request *http.Request) {
		response.Header().Set("X-Content-Type-Options", "nosniff")
		next.ServeHTTP(response, request)
	})
}
