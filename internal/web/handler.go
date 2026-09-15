package web

import (
	"context"
	"encoding/json"
	"log/slog"
	"net/http"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/munyac98/retki-go/internal/auth"
	"github.com/munyac98/retki-go/internal/feedback"
	"github.com/munyac98/retki-go/internal/observability"
	"github.com/munyac98/retki-go/internal/ratelimit"
	"github.com/munyac98/retki-go/internal/rides"
	routelib "github.com/munyac98/retki-go/internal/routes"
)

type Dependencies struct {
	Logger                    *slog.Logger
	Release                   string
	Readiness                 ReadinessChecker
	RateLimitReadiness        ReadinessChecker
	ReadinessTimeout          time.Duration
	RateLimitReadinessTimeout time.Duration
	Auth                      *auth.Service
	Rides                     *rides.Service
	Routes                    *routelib.Service
	Feedback                  *feedback.Service
	RateLimits                *ratelimit.Service
	Metrics                   observability.Metrics
	MapboxPublicToken         string
	SecureCookies             bool
	SessionTTL                time.Duration
	TrustProxyHeaders         bool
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
	router.Use(observability.HTTPOutcomes(dependencies.Logger, 2*time.Second))
	router.Use(middleware.Recoverer)
	router.Use(noSniff)
	router.Use(sameOrigin)

	if dependencies.Auth != nil && dependencies.Rides != nil && dependencies.Routes != nil && dependencies.Feedback != nil {
		authRoutes := authHandlers{
			service:       dependencies.Auth,
			rideService:   dependencies.Rides,
			routeService:  dependencies.Routes,
			feedback:      dependencies.Feedback,
			rateLimits:    dependencies.RateLimits,
			metrics:       dependencies.Metrics,
			mapboxToken:   dependencies.MapboxPublicToken,
			logger:        dependencies.Logger,
			secureCookies: dependencies.SecureCookies,
			sessionTTL:    dependencies.SessionTTL,
			trustProxy:    dependencies.TrustProxyHeaders,
		}
		router.Use(authRoutes.loadUser)
		router.Get("/login", authRoutes.loginPage)
		router.Post("/login", authRoutes.requestCode)
		router.Post("/login/verify", authRoutes.verifyCode)
		router.Get("/manage", authRoutes.managePage)
		router.Get("/discover", authRoutes.discoverPage)
		router.Get("/calendar", authRoutes.calendarPage)
		router.Get("/feedback", authRoutes.feedbackPage)
		router.Post("/feedback", authRoutes.submitFeedback)
		router.Get("/manage/feedback", authRoutes.feedbackInbox)
		router.Get("/group-rides/{slug}", authRoutes.publicRidePage)
		router.Get("/group-rides/{slug}/routes/{routeID}.gpx", authRoutes.downloadRoute)
		router.Post("/manage/rides", authRoutes.createRide)
		router.Get("/manage/rides/{rideID}", authRoutes.managedRidePage)
		router.Post("/manage/rides/{rideID}/dates", authRoutes.createRideDate)
		router.Get("/manage/rides/{rideID}/dates/{dateID}", authRoutes.editRideDatePage)
		router.Post("/manage/rides/{rideID}/dates/{dateID}", authRoutes.updateRideDate)
		router.Post("/manage/rides/{rideID}/routes", authRoutes.uploadRoute)
		router.Get("/manage/rides/{rideID}/routes/new", authRoutes.routeBuilderPage)
		router.Post("/manage/rides/{rideID}/routes/drawn", authRoutes.saveDrawnRoute)
		router.Post("/api/manage/rides/{rideID}/routes/snap", authRoutes.snapRoute)
		router.Post("/manage/rides/{rideID}/dates/{dateID}/route", authRoutes.attachRoute)
		router.Post("/manage/rides/{rideID}/managers", authRoutes.inviteRideManager)
		router.Post("/manage/rides/{rideID}/managers/{managerID}/remove", authRoutes.removeRideManager)
		router.Post("/manage/rides/{rideID}/invites/{inviteID}/cancel", authRoutes.cancelRideInvite)
		router.Post("/logout", authRoutes.logout)
	}
	router.Handle("/assets/*", http.FileServer(http.FS(assetFiles)))

	router.Get("/", func(response http.ResponseWriter, request *http.Request) {
		http.Redirect(response, request, "/discover", http.StatusTemporaryRedirect)
	})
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
			Checks:  map[string]string{"database": "ok", "rateLimitStore": "ok"},
			Release: dependencies.Release,
		}
		if dependencies.RateLimitReadiness == nil {
			status = http.StatusServiceUnavailable
			result.OK = false
			result.Checks["rateLimitStore"] = "not configured"
		} else {
			timeout := dependencies.RateLimitReadinessTimeout
			if timeout <= 0 {
				timeout = time.Second
			}
			ctx, cancel := context.WithTimeout(request.Context(), timeout)
			defer cancel()
			if err := dependencies.RateLimitReadiness.Ping(ctx); err != nil {
				status = http.StatusServiceUnavailable
				result.OK = false
				result.Checks["rateLimitStore"] = "unavailable"
			}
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

func sameOrigin(next http.Handler) http.Handler {
	return http.HandlerFunc(func(response http.ResponseWriter, request *http.Request) {
		if request.Method != http.MethodGet && request.Method != http.MethodHead && request.Method != http.MethodOptions {
			origin := request.Header.Get("Origin")
			if origin != "" && origin != "http://"+request.Host && origin != "https://"+request.Host {
				http.Error(response, http.StatusText(http.StatusForbidden), http.StatusForbidden)
				return
			}
		}
		next.ServeHTTP(response, request)
	})
}
