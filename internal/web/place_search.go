package web

import (
	"context"
	"math"
	"net/http"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/munyac98/retki-go/internal/geocoding"
	"github.com/munyac98/retki-go/internal/ratelimit"
)

func (h authHandlers) searchRoutePlaces(w http.ResponseWriter, r *http.Request) {
	user := h.currentUser(r)
	if user == nil {
		writeJSONError(w, 401, "Sign in to search for places.")
		return
	}
	if _, err := h.rideService.GetForUser(r.Context(), user.ID, chi.URLParam(r, "rideID"), user.IsPlatformAdmin()); err != nil {
		writeJSONError(w, 404, "Ride not found.")
		return
	}
	input, err := decodeJSONBody[struct {
		Query     string  `json:"query"`
		Category  string  `json:"category,omitempty"`
		Longitude float64 `json:"longitude"`
		Latitude  float64 `json:"latitude"`
	}](w, r, 2048)
	if err != nil || (input.Category != "cafe" && len(strings.TrimSpace(input.Query)) < 2) || (input.Category != "" && input.Category != "cafe") || len(input.Query) > 150 || math.Abs(input.Longitude) > 180 || math.Abs(input.Latitude) > 90 {
		writeJSONError(w, 400, "Enter a place name or address.")
		return
	}
	if h.placeSearch == nil {
		writeJSONError(w, 503, "Place search is not configured.")
		return
	}
	allowed, retry, err := h.allow(r, limitCheck{scope: "place-search:user", identifier: user.ID, policy: ratelimit.Policy{Rate: 12, Burst: 3, Period: time.Minute}}, limitCheck{scope: "place-search:global", identifier: "global", policy: ratelimit.Policy{Rate: 1, Burst: 1, Period: time.Second}})
	if err != nil {
		writeJSONError(w, 503, "Place search is temporarily unavailable.")
		return
	}
	if !allowed {
		setRetryAfter(w, retry)
		writeJSONError(w, 429, "Please wait a moment before searching again.")
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()
	var places []geocoding.Place
	if input.Category == "cafe" {
		places, err = h.placeSearch.SearchCafes(ctx, input.Query, input.Longitude, input.Latitude)
	} else {
		places, err = h.placeSearch.Search(ctx, input.Query, input.Longitude, input.Latitude)
	}
	if err != nil {
		writeJSONError(w, 503, "Place search is unavailable. Try again, or use an address.")
		return
	}
	w.Header().Set("Cache-Control", "no-store")
	writeJSON(w, 200, map[string]any{"places": places})
}
