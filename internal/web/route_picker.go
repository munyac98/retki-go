package web

import (
	"fmt"
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"
	routelib "github.com/munyac98/retki-go/internal/routes"
)

// Search the whole authorized library without returning graph/geometry payloads.
func (handlers authHandlers) routePickerOptions(response http.ResponseWriter, request *http.Request) {
	response.Header().Set("Cache-Control", "no-store")
	user := handlers.currentUser(request)
	if user == nil {
		writeJSONError(response, http.StatusUnauthorized, "Sign in to choose a route.")
		return
	}
	admin := user.IsPlatformAdmin()
	ride, err := handlers.rideService.GetForUser(request.Context(), user.ID, chi.URLParam(request, "rideID"), admin)
	if err != nil {
		writeJSONError(response, http.StatusNotFound, "Ride not found.")
		return
	}
	pageNumber, _ := strconv.Atoi(request.URL.Query().Get("page"))
	page, err := handlers.routeService.ListLibrary(request.Context(), user.ID, ride.ID, admin, routelib.LibraryQuery{Search: request.URL.Query().Get("q"), Page: pageNumber, Sort: "name"})
	if err != nil {
		handlers.logError(request, "search route picker", err)
		writeJSONError(response, http.StatusServiceUnavailable, "Routes could not be loaded. Try again.")
		return
	}
	type option struct {
		ID      string `json:"id"`
		Name    string `json:"name"`
		Summary string `json:"summary"`
	}
	options := make([]option, 0, len(page.Routes))
	for _, route := range page.Routes {
		options = append(options, option{route.ID, route.Name, fmt.Sprintf("%.1f km · %d m climbing", float64(route.DistanceM)/1000, route.ElevationGainM)})
	}
	writeJSON(response, http.StatusOK, struct {
		Routes  []option `json:"routes"`
		Page    int      `json:"page"`
		HasNext bool     `json:"hasNext"`
	}{options, page.Query.Page, page.HasNext})
}
