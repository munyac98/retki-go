package web

import (
	"errors"
	"math"
	"net/http"
	"net/url"
	"strconv"
	"time"

	"github.com/munyac98/retki-go/internal/places"
	"github.com/munyac98/retki-go/internal/rides"
)

func (handlers authHandlers) publicRidesMap(response http.ResponseWriter, request *http.Request) {
	filter, ok := parseRideMapFilter(request.URL.Query())
	if !ok {
		writeJSONError(response, http.StatusBadRequest, "Check the map bounds and filters.")
		return
	}
	result, err := handlers.rideService.MapPublic(request.Context(), filter)
	if errors.Is(err, rides.ErrInvalidInput) {
		writeJSONError(response, http.StatusBadRequest, "Check the map bounds and filters.")
		return
	}
	if err != nil {
		handlers.logError(request, "load public ride map", err)
		writeJSONError(response, http.StatusServiceUnavailable, "The ride map is temporarily unavailable.")
		return
	}
	response.Header().Set("Cache-Control", "public, max-age=30, s-maxage=60, stale-while-revalidate=120")
	writeJSON(response, http.StatusOK, result)
}

func (handlers authHandlers) publicPlacesMap(response http.ResponseWriter, request *http.Request) {
	values := request.URL.Query()
	bounds, zoom, ok := parseMapViewport(values)
	if !ok {
		writeJSONError(response, http.StatusBadRequest, "Check the map bounds and filters.")
		return
	}
	result, err := handlers.places.MapPublic(request.Context(), places.MapFilter{
		Bounds: places.MapBounds{West: bounds.West, South: bounds.South, East: bounds.East, North: bounds.North},
		Zoom:   zoom, Query: values.Get("q"), Categories: placeCategories(values),
	})
	if errors.Is(err, places.ErrInvalidFilter) {
		writeJSONError(response, http.StatusBadRequest, "Check the map bounds and filters.")
		return
	}
	if err != nil {
		handlers.logError(request, "load public place map", err)
		writeJSONError(response, http.StatusServiceUnavailable, "The places map is temporarily unavailable.")
		return
	}
	response.Header().Set("Cache-Control", "public, max-age=60, s-maxage=300, stale-while-revalidate=300")
	writeJSON(response, http.StatusOK, result)
}

func parseRideMapFilter(values url.Values) (rides.MapFilter, bool) {
	bounds, zoom, ok := parseMapViewport(values)
	if !ok {
		return rides.MapFilter{}, false
	}
	publicFilter, ok := parseRideFilter(values)
	if !ok {
		return rides.MapFilter{}, false
	}
	publicFilter.Latitude, publicFilter.Longitude, publicFilter.Near = nil, nil, ""
	filter := rides.MapFilter{Bounds: bounds, Zoom: zoom, PublicFilter: publicFilter}
	if raw := values.Get("from"); raw != "" {
		filter.From, ok = parseMapDate(raw)
		if !ok {
			return rides.MapFilter{}, false
		}
	}
	if raw := values.Get("to"); raw != "" {
		filter.To, ok = parseMapDate(raw)
		if !ok {
			return rides.MapFilter{}, false
		}
	}
	return filter, true
}

func parseMapViewport(values url.Values) (rides.MapBounds, float64, bool) {
	parse := func(name string) (float64, bool) {
		raw := values.Get(name)
		if raw == "" {
			return 0, false
		}
		value, err := strconv.ParseFloat(raw, 64)
		return value, err == nil
	}
	west, westOK := parse("west")
	south, southOK := parse("south")
	east, eastOK := parse("east")
	north, northOK := parse("north")
	zoom, zoomOK := parse("zoom")
	finite := func(value float64) bool { return !math.IsNaN(value) && !math.IsInf(value, 0) }
	valid := westOK && southOK && eastOK && northOK && zoomOK &&
		finite(west) && finite(south) && finite(east) && finite(north) && finite(zoom) &&
		west >= -180 && west <= 180 && east >= -180 && east <= 180 &&
		south >= -90 && south <= 90 && north >= -90 && north <= 90 && south < north &&
		zoom >= 0 && zoom <= 24
	return rides.MapBounds{West: west, South: south, East: east, North: north}, zoom, valid
}

func parseMapDate(value string) (time.Time, bool) {
	parsed, err := time.Parse("2006-01-02", value)
	return parsed, err == nil
}
