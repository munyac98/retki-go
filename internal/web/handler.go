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
	"github.com/munyac98/retki-go/internal/featureflags"
	"github.com/munyac98/retki-go/internal/geocoding"
	"github.com/munyac98/retki-go/internal/mapsettings"
	"github.com/munyac98/retki-go/internal/observability"
	"github.com/munyac98/retki-go/internal/places"
	"github.com/munyac98/retki-go/internal/ratelimit"
	"github.com/munyac98/retki-go/internal/rides"
	routelib "github.com/munyac98/retki-go/internal/routes"
	"github.com/unrolled/secure"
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
	Places                    *places.Service
	MapSettings               *mapsettings.Service
	Flags                     *featureflags.Service
	RateLimits                *ratelimit.Service
	Metrics                   observability.Metrics
	MapboxPublicToken         string
	GeocodingPermanent        bool
	Geocoder                  CoordinateGeocoder
	SurfaceAnalyzer           *routelib.SurfaceAnalyzer
	SecureCookies             bool
	SessionTTL                time.Duration
	TrustProxyHeaders         bool
	Environment               string
	DevAuthBypass             bool
}

type CoordinateGeocoder interface {
	Lookup(context.Context, string) (geocoding.Coordinates, error)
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
			"form-action 'self'; script-src 'self' https://api.mapbox.com; " +
			"style-src 'self' 'unsafe-inline' https://api.mapbox.com; " +
			"img-src 'self' data: blob: https://*.mapbox.com; font-src 'self' data:; " +
			"connect-src 'self' https://api.mapbox.com https://events.mapbox.com; worker-src blob:",
	})
	router.Use(security.Handler)
	router.Use(sameOrigin)

	if dependencies.Auth != nil && dependencies.Rides != nil && dependencies.Routes != nil && dependencies.Places != nil {
		authRoutes := authHandlers{
			service:            dependencies.Auth,
			rideService:        dependencies.Rides,
			routeService:       dependencies.Routes,
			places:             dependencies.Places,
			mapSettings:        dependencies.MapSettings,
			flags:              dependencies.Flags,
			rateLimits:         dependencies.RateLimits,
			metrics:            dependencies.Metrics,
			mapboxToken:        dependencies.MapboxPublicToken,
			geocodingPermanent: dependencies.GeocodingPermanent,
			geocoder:           dependencies.Geocoder,
			surfaceAnalyzer:    dependencies.SurfaceAnalyzer,
			logger:             dependencies.Logger,
			secureCookies:      dependencies.SecureCookies,
			sessionTTL:         dependencies.SessionTTL,
			trustProxy:         dependencies.TrustProxyHeaders,
			devAuthBypass:      dependencies.DevAuthBypass,
		}
		router.Use(authRoutes.loadUser)
		router.Get("/login", authRoutes.loginPage)
		router.Post("/login", authRoutes.requestCode)
		router.Post("/login/verify", authRoutes.verifyCode)
		router.Get("/manage", authRoutes.managePage)
		router.Get("/", authRoutes.discoverPage)
		router.Get("/discover", func(response http.ResponseWriter, request *http.Request) {
			target := "/"
			if request.URL.RawQuery != "" {
				target += "?" + request.URL.RawQuery
			}
			http.Redirect(response, request, target, http.StatusMovedPermanently)
		})
		router.Get("/places", authRoutes.discoverPage)
		router.Get("/api/public/rides/map", authRoutes.publicRidesMap)
		router.Get("/api/public/places/map", authRoutes.publicPlacesMap)
		router.Get("/organizers", authRoutes.organizersPage)
		if dependencies.MapSettings != nil {
			router.Get("/api/map-defaults", authRoutes.getMapDefaults)
			router.Put("/api/admin/map-defaults", authRoutes.updateMapDefaults)
		}
		router.Get("/calendar", func(response http.ResponseWriter, request *http.Request) {
			http.Redirect(response, request, "/", http.StatusMovedPermanently)
		})
		router.Get("/group-rides/{slug}", authRoutes.publicRidePage)
		router.Get("/group-rides/{slug}/calendar.ics", authRoutes.rideCalendar)
		router.Get("/group-rides/{slug}/dates/{dateID}.ics", authRoutes.rideDateCalendar)
		router.Get("/group-rides/{slug}/routes/{routeID}.gpx", authRoutes.downloadRoute)
		router.Post("/manage/rides", authRoutes.createRide)
		router.Get("/manage/rides/{rideID}", authRoutes.consoleTab("overview"))
		router.Get("/manage/rides/{rideID}/schedule", authRoutes.consoleTab("schedule"))
		router.Get("/manage/rides/{rideID}/routes", authRoutes.consoleTab("routes"))
		router.Get("/manage/rides/{rideID}/organizers", authRoutes.consoleTab("organizers"))
		router.Post("/manage/rides/{rideID}/schedules", authRoutes.createScheduleForm)
		router.Post("/manage/rides/{rideID}/schedules/{scheduleID}", authRoutes.createScheduleForm)
		router.Post("/manage/rides/{rideID}/schedules/{scheduleID}/archive", authRoutes.archiveScheduleForm)
		router.Post("/manage/rides/{rideID}/dates/{dateID}/cancel", authRoutes.setDateStatus("cancelled"))
		router.Post("/manage/rides/{rideID}/dates/{dateID}/restore", authRoutes.setDateStatus("scheduled"))
		router.Get("/manage/rides/{rideID}/edit", authRoutes.consoleTab("settings"))
		router.Post("/manage/rides/{rideID}/edit", authRoutes.updateRide)
		router.Get("/manage/rides/{rideID}/archive", authRoutes.archiveRidePage)
		router.Post("/manage/rides/{rideID}/archive", authRoutes.archiveRide)
		router.Post("/manage/rides/{rideID}/dates", authRoutes.createRideDate)
		router.Get("/manage/rides/{rideID}/dates/{dateID}", authRoutes.editRideDatePage)
		router.Post("/manage/rides/{rideID}/dates/{dateID}", authRoutes.updateRideDate)
		router.Get("/manage/rides/{rideID}/dates/{dateID}/archive", authRoutes.archiveRideDatePage)
		router.Post("/manage/rides/{rideID}/dates/{dateID}/archive", authRoutes.archiveRideDate)
		router.Get("/api/manage/rides/{rideID}/route-options", authRoutes.routePickerOptions)
		router.Get("/api/manage/rides/{rideID}/schedules", authRoutes.listSchedules)
		router.Post("/api/manage/rides/{rideID}/schedules", authRoutes.createSchedule)
		router.Put("/api/manage/rides/{rideID}/schedules/{scheduleID}", authRoutes.updateSchedule)
		router.Delete("/api/manage/rides/{rideID}/schedules/{scheduleID}", authRoutes.archiveSchedule)
		router.Get("/api/manage/rides/{rideID}/links", authRoutes.listRideLinks)
		router.Post("/api/manage/rides/{rideID}/links", authRoutes.createRideLink)
		router.Put("/api/manage/rides/{rideID}/links/{linkID}", authRoutes.updateRideLink)
		router.Delete("/api/manage/rides/{rideID}/links/{linkID}", authRoutes.deleteRideLink)
		router.Post("/manage/rides/{rideID}/routes", authRoutes.uploadRoute)
		router.Get("/manage/rides/{rideID}/routes/new", authRoutes.routeBuilderPage)
		router.Post("/manage/rides/{rideID}/routes/drawn", authRoutes.saveDrawnRoute)
		router.Get("/manage/rides/{rideID}/routes/{routeID}/archive", authRoutes.archiveRoutePage)
		router.Post("/manage/rides/{rideID}/routes/{routeID}/archive", authRoutes.archiveRoute)
		router.Get("/manage/rides/{rideID}/routes/{routeID}/edit", authRoutes.editRoutePage)
		router.Post("/manage/rides/{rideID}/routes/{routeID}/edit", authRoutes.updateRoute)
		router.Get("/manage/rides/{rideID}/routes/{routeID}/preview.svg", authRoutes.routePreview)
		router.Get("/manage/rides/{rideID}/routes/{routeID}/draw", authRoutes.editDrawnRoutePage)
		router.Post("/manage/rides/{rideID}/routes/{routeID}/draw", authRoutes.updateDrawnRoute)
		router.Post("/api/manage/rides/{rideID}/routes/snap", authRoutes.snapRoute)
		router.Post("/api/manage/rides/{rideID}/routes/surface", authRoutes.analyzeSurface)
		router.Get("/api/manage/rides/{rideID}/routes", authRoutes.builderRoutes)
		router.Get("/api/manage/rides/{rideID}/routes/{routeID}", authRoutes.builderRoutes)
		router.Post("/api/manage/rides/{rideID}/routes", authRoutes.builderRoutes)
		router.Put("/api/manage/rides/{rideID}/routes/{routeID}", authRoutes.builderRoutes)
		router.Post("/manage/rides/{rideID}/dates/{dateID}/route", authRoutes.attachRoute)
		router.Post("/manage/rides/{rideID}/managers", authRoutes.inviteRideManager)
		router.Post("/manage/rides/{rideID}/managers/{managerID}/remove", authRoutes.removeRideManager)
		router.Post("/manage/rides/{rideID}/invites/{inviteID}/cancel", authRoutes.cancelRideInvite)
		router.Post("/logout", authRoutes.logout)
		router.NotFound(authRoutes.notFound)
	}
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

		status := http.StatusOK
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
