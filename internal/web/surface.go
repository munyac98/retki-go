package web

import (
	"errors"
	"net/http"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/munyac98/retki-go/internal/featureflags"
	"github.com/munyac98/retki-go/internal/ratelimit"
	routelib "github.com/munyac98/retki-go/internal/routes"
)

func (handlers authHandlers) analyzeSurface(response http.ResponseWriter, request *http.Request) {
	response.Header().Set("Cache-Control", "no-store")
	user := handlers.currentUser(request)
	if user == nil {
		writeJSONError(response, http.StatusUnauthorized, "Sign in to check route surfaces.")
		return
	}
	if !handlers.featureEnabled(request, featureflags.RouteBuilder) {
		writeJSONError(response, http.StatusNotFound, "Route builder is unavailable.")
		return
	}
	if _, err := handlers.rideService.GetForUser(request.Context(), user.ID, chi.URLParam(request, "rideID"), user.PlatformRole == "admin"); err != nil {
		writeJSONError(response, http.StatusNotFound, "Ride not found.")
		return
	}
	if handlers.surfaceAnalyzer == nil {
		writeJSONError(response, http.StatusServiceUnavailable, "Surface analysis is not configured yet. You can still edit and save the route.")
		return
	}
	allowed, retryAfter, err := handlers.allow(request, limitCheck{scope: "surface:user", identifier: user.ID, policy: ratelimit.Policy{Rate: 6, Burst: 2, Period: time.Minute}})
	if err != nil {
		writeJSONError(response, http.StatusServiceUnavailable, "Surface analysis is temporarily unavailable.")
		return
	}
	if !allowed {
		setRetryAfter(response, retryAfter)
		writeJSONError(response, http.StatusTooManyRequests, "Wait a moment before checking another route.")
		return
	}
	input, err := decodeJSONBody[struct {
		Points []routelib.Point `json:"points"`
	}](response, request, maxRouteJSONBytes)
	if err != nil {
		writeJSONError(response, http.StatusBadRequest, "Check the route points.")
		return
	}
	report, err := handlers.surfaceAnalyzer.Analyze(request.Context(), input.Points)
	if errors.Is(err, routelib.ErrInvalidInput) {
		writeJSONError(response, http.StatusUnprocessableEntity, "This route is too detailed for one surface check. Try a shorter route option.")
		return
	}
	if errors.Is(err, routelib.ErrNoRoute) {
		writeJSONError(response, http.StatusUnprocessableEntity, "The map data could not be matched closely enough to this route. Its surfaces remain unknown.")
		return
	}
	if err != nil {
		writeJSONError(response, http.StatusServiceUnavailable, "Surface data could not be reached. Your route is unchanged; try again later.")
		return
	}
	writeJSON(response, http.StatusOK, report)
}
