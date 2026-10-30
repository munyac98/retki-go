package web

import (
	"context"
	"errors"
	"net/http"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/munyac98/retki-go/internal/ratelimit"
	"github.com/munyac98/retki-go/internal/routes"
)

func (h authHandlers) planRoute(w http.ResponseWriter, r *http.Request) {
	user := h.currentUser(r)
	if user == nil {
		writeJSONError(w, 401, "Sign in to plan a ride.")
		return
	}
	if _, err := h.rideService.GetForUser(r.Context(), user.ID, chi.URLParam(r, "rideID"), user.IsPlatformAdmin()); err != nil {
		writeJSONError(w, 404, "Ride not found.")
		return
	}
	input, err := decodeJSONBody[routes.PlanRequest](w, r, maxRouteJSONBytes)
	if err != nil || !routes.ValidPlanRequest(input) {
		writeJSONError(w, 400, "Choose a start, 5–150 km, and road or mixed-surface riding.")
		return
	}
	if h.routePlanner == nil {
		writeJSONError(w, 503, "Ride planning is not configured.")
		return
	}
	allowed, retry, err := h.allow(r, limitCheck{scope: "route-plan:user", identifier: user.ID, policy: ratelimit.Policy{Rate: 4, Burst: 3, Period: time.Minute}}, limitCheck{scope: "route-plan:global", identifier: "global", policy: ratelimit.Policy{Rate: 6, Burst: 3, Period: time.Minute}})
	if err != nil {
		writeJSONError(w, 503, "Ride planning is temporarily unavailable.")
		return
	}
	if !allowed {
		setRetryAfter(w, retry)
		writeJSONError(w, 429, "Please wait "+assistantRetryLabel(retry)+" before generating more rides.")
		return
	}
	var sources []routes.PlanSource
	if input.UseExisting && len(input.Base) == 0 && h.routeService != nil {
		ctx, cancel := context.WithTimeout(r.Context(), 2*time.Second)
		sources, err = h.routeService.PlanSources(ctx, user.ID, input)
		cancel()
		if err != nil {
			h.logError(r, "load planning route seeds", err)
			sources = nil
		}
	}
	candidates, err := h.routePlanner.PlanWithSources(r.Context(), input, sources)
	if errors.Is(err, routes.ErrNoRoute) {
		writeJSONError(w, 422, "No suitable route matched the distance and stops. Try a longer distance or a different stop. For parks, choose a cycling entrance rather than the park centre.")
		return
	}
	if err != nil {
		writeJSONError(w, 503, "Ride planning is busy or unavailable. Please try again shortly.")
		return
	}
	w.Header().Set("Cache-Control", "no-store")
	writeJSON(w, 200, map[string]any{"routes": candidates})
}
