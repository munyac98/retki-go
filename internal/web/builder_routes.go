package web

import (
	"encoding/json"
	"errors"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/munyac98/retki-go/internal/featureflags"
	routelib "github.com/munyac98/retki-go/internal/routes"
)

// builderRoutes saves route documents with their variants atomically. Every
// request authorizes the parent ride before accessing its route library.
func (handlers authHandlers) builderRoutes(response http.ResponseWriter, request *http.Request) {
	response.Header().Set("Cache-Control", "no-store")
	user := handlers.currentUser(request)
	if user == nil {
		writeJSONError(response, http.StatusUnauthorized, "Sign in to edit route options.")
		return
	}
	if !handlers.featureEnabled(request, featureflags.RouteBuilder) {
		writeJSONError(response, http.StatusNotFound, "Route builder is unavailable.")
		return
	}
	admin := user.IsPlatformAdmin()
	ride, err := handlers.rideService.GetForUser(request.Context(), user.ID, chi.URLParam(request, "rideID"), admin)
	if err != nil {
		writeJSONError(response, http.StatusNotFound, "Ride not found.")
		return
	}
	routeRef := chi.URLParam(request, "routeID")
	if request.Method == http.MethodGet {
		if routeRef == "" {
			routes, err := handlers.routeService.ListForRide(request.Context(), user.ID, ride.ID, admin)
			if err != nil {
				handlers.logError(request, "load route options", err)
				writeJSONError(response, http.StatusServiceUnavailable, "Route options could not be loaded.")
				return
			}
			type option struct {
				routelib.SavedRoute
				EditURL string `json:"editURL"`
			}
			options := make([]option, 0, len(routes))
			for _, route := range routes {
				if route.SourceType != "external" {
					options = append(options, option{route, "/manage/rides/" + ride.Slug + "/routes/" + route.URLSlug() + "/draw"})
				}
			}
			writeJSON(response, http.StatusOK, options)
			return
		}
		route, err := handlers.routeForReference(request.Context(), user, ride.ID, routeRef)
		if err != nil {
			writeJSONError(response, http.StatusNotFound, "Route not found.")
			return
		}
		writeJSON(response, http.StatusOK, route)
		return
	}
	input, err := decodeJSONBody[struct {
		Document    json.RawMessage  `json:"document"`
		CreationKey string           `json:"creationKey"`
		Revision    int64            `json:"revision"`
		Name        string           `json:"name"`
		RideType    string           `json:"rideType"`
		Points      []routelib.Point `json:"points"`
		Waypoints   []routelib.Point `json:"waypoints"`
		Annotations json.RawMessage  `json:"annotations"`
		Variants    json.RawMessage  `json:"variants"`
	}](response, request, maxRouteJSONBytes)
	if err != nil {
		writeJSONError(response, http.StatusBadRequest, "Check the route and try again.")
		return
	}
	if len(input.Document) > 0 && string(input.Document) != "null" {
		projection, err := routelib.ProjectMapperDocument(input.Document, input.RideType)
		if err != nil {
			writeJSONError(response, http.StatusUnprocessableEntity, "Complete each route variant and repair any circuit ranges before saving.")
			return
		}
		input.Name, input.RideType = projection.Name, projection.RideType
		input.Points, input.Waypoints = projection.Points, projection.Waypoints
		input.Annotations, input.Variants = projection.Annotations, projection.Variants
	}
	var route routelib.SavedRoute
	status := http.StatusCreated
	if request.Method == http.MethodPut {
		if input.Revision < 1 {
			writeJSONError(response, http.StatusPreconditionRequired, "Reload this route before saving. Your local changes are still here.")
			return
		}
		existing, loadErr := handlers.routeForReference(request.Context(), user, ride.ID, routeRef)
		if loadErr != nil {
			writeJSONError(response, http.StatusNotFound, "Route not found.")
			return
		}
		route, err = handlers.routeService.UpdateDrawn(request.Context(), user.ID, ride.ID, existing.ID, input.Name, input.RideType, input.Points, input.Waypoints, input.Annotations, input.Revision, admin, input.Variants)
		status = http.StatusOK
	} else {
		route, err = handlers.routeService.SaveDrawn(request.Context(), user.ID, ride.ID, input.Name, input.RideType, input.Points, input.Waypoints, input.Annotations, input.CreationKey, admin, input.Variants)
	}
	if errors.Is(err, routelib.ErrConflict) {
		writeJSONError(response, http.StatusConflict, "This route was changed in another tab or device. Your changes are still here. Download a GPX copy before reloading to review the latest saved version.")
		return
	}
	if errors.Is(err, routelib.ErrInvalidInput) {
		writeJSONError(response, http.StatusUnprocessableEntity, "Enter a name and complete the route before saving.")
		return
	}
	if errors.Is(err, routelib.ErrForbidden) {
		writeJSONError(response, http.StatusNotFound, "Route not found.")
		return
	}
	if err != nil {
		handlers.logError(request, "save route option", err)
		writeJSONError(response, http.StatusServiceUnavailable, "The route could not be saved. Your changes are still here.")
		return
	}
	writeJSON(response, status, struct {
		Route   routelib.SavedRoute `json:"route"`
		EditURL string              `json:"editURL"`
	}{route, "/manage/rides/" + ride.Slug + "/routes/" + route.URLSlug() + "/draw"})
}
