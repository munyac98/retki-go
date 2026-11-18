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
	"github.com/munyac98/retki-go/internal/features"
	"github.com/munyac98/retki-go/internal/observability"
	"github.com/munyac98/retki-go/internal/ratelimit"
	routelib "github.com/munyac98/retki-go/internal/routes"
	"github.com/munyac98/retki-go/internal/strava"
	"github.com/munyac98/retki-go/internal/web/pages"
	"github.com/unrolled/secure"
)

type Dependencies struct {
	PublicBaseURL             string
	Features                  features.Flags
	Strava                    *strava.Service
	Logger                    *slog.Logger
	Release                   string
	Readiness                 ReadinessChecker
	RateLimitReadiness        ReadinessChecker
	ReadinessTimeout          time.Duration
	RateLimitReadinessTimeout time.Duration
	Auth                      *auth.Service
	Routes                    *routelib.Service
	Route3DPreviewEnabled     bool
	RateLimits                RateLimiter
	LoginEmailBudget          ratelimit.Budget
	Metrics                   observability.Metrics
	MapboxPublicToken         string
	GeocodingPermanent        bool
	SurfaceAnalyzer           *routelib.SurfaceAnalyzer
	AmenityFinder             *routelib.AmenityFinder
	Weather                   *routelib.WeatherClient
	SecureCookies             bool
	SessionTTL                time.Duration
	TrustProxyHeaders         bool
	Environment               string
	DevAuthBypass             bool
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
	formAction := "form-action 'self'; "
	if dependencies.Strava != nil {
		formAction = "form-action 'self' https://www.strava.com; "
	}
	security := secure.New(secure.Options{
		IsDevelopment:                 dependencies.Environment != "production",
		ContentTypeNosniff:            true,
		FrameDeny:                     true,
		STSSeconds:                    31536000,
		STSIncludeSubdomains:          true,
		ForceSTSHeader:                dependencies.Environment == "production",
		ReferrerPolicy:                "strict-origin-when-cross-origin",
		PermissionsPolicy:             "camera=(), microphone=(), payment=(), geolocation=(self)",
		CrossOriginOpenerPolicy:       "same-origin",
		XPermittedCrossDomainPolicies: "none",
		ContentSecurityPolicy: "default-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; " +
			formAction + "script-src 'self' https://api.mapbox.com https://www.youtube.com https://s.ytimg.com; " +
			"frame-src https://www.youtube-nocookie.com; " +
			"style-src 'self' 'unsafe-inline' https://api.mapbox.com; " +
			"img-src 'self' data: blob: https://*.mapbox.com; font-src 'self' data:; " +
			"connect-src 'self' https://api.mapbox.com https://events.mapbox.com; worker-src blob:",
	})
	router.Use(security.Handler)
	router.Use(sameOrigin)
	router.Use(searchIndexing(dependencies.Environment == "production"))

	if dependencies.Auth != nil && dependencies.Routes != nil {
		h := authHandlers{
			publicBaseURL:         dependencies.PublicBaseURL,
			strava:                dependencies.Strava,
			development:           dependencies.Environment == "development",
			service:               dependencies.Auth,
			routeService:          dependencies.Routes,
			route3DPreviewEnabled: dependencies.Route3DPreviewEnabled,
			features:              dependencies.Features,
			rateLimits:            dependencies.RateLimits,
			loginEmailBudget:      dependencies.LoginEmailBudget,
			metrics:               dependencies.Metrics,
			mapboxToken:           dependencies.MapboxPublicToken,
			geocodingPermanent:    dependencies.GeocodingPermanent,
			surfaceAnalyzer:       dependencies.SurfaceAnalyzer,
			amenityFinder:         dependencies.AmenityFinder,
			weather:               dependencies.Weather,
			logger:                dependencies.Logger,
			secureCookies:         dependencies.SecureCookies,
			sessionTTL:            dependencies.SessionTTL,
			trustProxy:            dependencies.TrustProxyHeaders,
			devAuthBypass:         dependencies.DevAuthBypass,
		}
		router.Use(h.loadUser)
		router.Get("/login", h.loginPage)
		router.Post("/login", h.requestCode)
		router.Post("/login/verify", h.verifyCode)
		router.Post("/logout", h.logout)
		router.Get("/manage", http.RedirectHandler("/routes", http.StatusMovedPermanently).ServeHTTP)

		router.Get("/", h.builderPage)
		router.Get("/routes/new", http.RedirectHandler("/", http.StatusFound).ServeHTTP)
		router.Get("/routes", h.libraryPage)
		router.Get("/settings/connections", h.connectionsPage)
		router.Post("/settings/strava/connect", h.stravaConnect)
		router.Get("/settings/strava/callback", h.stravaCallback)
		router.Post("/settings/strava/refresh", h.stravaRefresh)
		router.Post("/settings/strava/disconnect", h.stravaDisconnect)
		router.Get("/settings/strava/routes", h.stravaRoutes)
		router.Get("/api/strava/sync", h.syncState)
		router.Get("/api/strava/catalogue", h.syncCatalogue)
		router.Get("/api/strava/events", h.syncEvents)
		router.Post("/api/strava/jobs", h.syncStart)
		router.Get("/api/strava/jobs/{jobID}/items", h.syncItems)
		router.Get("/api/strava/jobs/{jobID}/events", h.syncHistory)
		router.Post("/api/strava/jobs/{jobID}/{action}", h.syncControl)
		router.Post("/settings/strava/routes/{stravaID}/import", h.stravaImport)
		// {routeID} also matches "{uuid}.gpx"; routePage dispatches on the suffix.
		router.Get("/routes/{routeID}", h.routePage)
		router.Get("/routes/{routeID}/preview.svg", h.routePreview)
		router.Get("/routes/{routeID}/delete", h.deleteRoutePage)
		router.Post("/routes/{routeID}/delete", h.deleteRoute)
		router.Post("/routes/{routeID}/publish", h.publishRouteForm)
		router.Get("/r/{slug}", h.publicRoute)

		router.Post("/api/routes/snap", h.snapRoute)
		router.Post("/api/routes/surface", h.analyzeSurface)
		router.Post("/api/routes/amenities", h.findAmenities)
		router.Post("/api/routes/weather", h.forecastWeather)
		router.Post("/api/routes", h.saveRoute)
		router.Put("/api/routes/{routeID}", h.saveRoute)
		router.Post("/api/routes/{routeID}/publish", h.publishRouteAPI)
		router.NotFound(h.notFound)
	}
	if dependencies.Environment == "development" {
		router.Get("/experiments/durand", func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("Cache-Control", "no-store")
			w.Header().Set("Content-Type", "text/html; charset=utf-8")
			if err := pages.DurandExperiment(dependencies.MapboxPublicToken).Render(r.Context(), w); err != nil {
				dependencies.Logger.Error("render Durand experiment", "error", err)
			}
		})
	}

	registerSearchEndpoints(router, dependencies.PublicBaseURL, dependencies.Environment == "production")
	assetHandler := http.FileServer(http.FS(assetFiles))
	router.Handle("/assets/*", http.HandlerFunc(func(response http.ResponseWriter, request *http.Request) {
		if request.URL.Query().Has("v") {
			response.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
		} else {
			response.Header().Set("Cache-Control", "public, max-age=300, stale-while-revalidate=3600")
		}
		if serveGzipAsset(response, request) {
			return
		}
		assetHandler.ServeHTTP(response, request)
	}))

	router.Get("/api/health", healthHandler(dependencies.Release))
	router.Get("/api/ready", readinessHandler(dependencies))

	return router
}

func readinessHandler(dependencies Dependencies) http.HandlerFunc {
	return func(response http.ResponseWriter, request *http.Request) {
		response.Header().Set("Cache-Control", "no-store")
		response.Header().Set("Content-Type", "application/json; charset=utf-8")

		result := readinessResponse{
			OK:      true,
			Checks:  map[string]string{"database": "ok", "rateLimitStore": "ok"},
			Release: dependencies.Release,
		}
		if dependencies.RateLimitReadiness == nil {
			result.Checks["rateLimitStore"] = "not configured"
		} else {
			timeout := dependencies.RateLimitReadinessTimeout
			if timeout <= 0 {
				timeout = time.Second
			}
			ctx, cancel := context.WithTimeout(request.Context(), timeout)
			defer cancel()
			if err := dependencies.RateLimitReadiness.Ping(ctx); err != nil {
				result.Checks["rateLimitStore"] = "unavailable"
			}
		}

		if dependencies.Readiness == nil {
			result.Checks["database"] = "not configured"
		} else {
			timeout := dependencies.ReadinessTimeout
			if timeout <= 0 {
				timeout = 2 * time.Second
			}
			ctx, cancel := context.WithTimeout(request.Context(), timeout)
			defer cancel()
			if err := dependencies.Readiness.Ping(ctx); err != nil {
				result.Checks["database"] = "unavailable"
			}
		}

		status := http.StatusOK
		for _, check := range result.Checks {
			if check != "ok" {
				result.OK = false
				status = http.StatusServiceUnavailable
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

func sameOrigin(next http.Handler) http.Handler {
	return http.HandlerFunc(func(response http.ResponseWriter, request *http.Request) {
		if request.Method != http.MethodGet && request.Method != http.MethodHead && request.Method != http.MethodOptions {
			if request.Header.Get("Sec-Fetch-Site") == "cross-site" {
				http.Error(response, http.StatusText(http.StatusForbidden), http.StatusForbidden)
				return
			}
			origin := request.Header.Get("Origin")
			if origin != "" && origin != "http://"+request.Host && origin != "https://"+request.Host {
				http.Error(response, http.StatusText(http.StatusForbidden), http.StatusForbidden)
				return
			}
		}
		next.ServeHTTP(response, request)
	})
}
