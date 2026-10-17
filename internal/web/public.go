package web

import (
	"errors"
	"mime"
	"net/http"
	"net/url"
	"strconv"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/munyac98/retki-go/internal/places"
	"github.com/munyac98/retki-go/internal/rides"
	routelib "github.com/munyac98/retki-go/internal/routes"
	"github.com/munyac98/retki-go/internal/web/pages"
)

func (handlers authHandlers) downloadRoute(response http.ResponseWriter, request *http.Request) {
	viewerID, platformAdmin := "", false
	if user := handlers.currentUser(request); user != nil {
		viewerID, platformAdmin = user.ID, user.PlatformRole == "admin"
	}
	route, data, err := handlers.routeService.DownloadGPX(request.Context(), viewerID, chi.URLParam(request, "slug"),
		chi.URLParam(request, "routeID"), platformAdmin, request.URL.Query().Get("variant"))
	if err != nil {
		if errors.Is(err, routelib.ErrForbidden) || errors.Is(err, routelib.ErrInvalidInput) || errors.Is(err, routelib.ErrUnsupported) {
			handlers.notFound(response, request)
			return
		}
		handlers.logError(request, "download GPX route", err)
		handlers.unavailable(response, request, "The route could not be downloaded.")
		return
	}
	response.Header().Set("Content-Type", "application/gpx+xml")
	response.Header().Set("Content-Disposition", mime.FormatMediaType("attachment", map[string]string{"filename": route.Name + ".gpx"}))
	response.Header().Set("Cache-Control", "private, max-age=300")
	response.WriteHeader(http.StatusOK)
	if _, err := response.Write(data); err != nil {
		handlers.logError(request, "write GPX route", err)
	}
}

func (handlers authHandlers) discoverPage(response http.ResponseWriter, request *http.Request) {
	values := request.URL.Query()
	filter, ok := parseRideFilter(values)
	if !ok {
		handlers.badRequest(response, request, badLinkHeading, "That category doesn't exist.")
		return
	}
	placesMode := request.URL.Path == "/places"
	var publicRides []rides.PublicRide
	var err error
	if !placesMode {
		publicRides, err = handlers.rideService.ListPublic(request.Context(), filter)
	}
	if errors.Is(err, rides.ErrInvalidInput) {
		handlers.badRequest(response, request, searchFailedHeading, "Try a shorter or different search.")
		return
	}
	if err != nil {
		handlers.logError(request, "list public rides", err)
		handlers.unavailable(response, request, "Rides could not be loaded.")
		return
	}
	// Places are a map layer and a short list beside the rides, near the same search area.
	placePage, err := handlers.places.ListPublic(request.Context(), places.Filter{
		Query: filter.Query, Near: filter.Near, Latitude: filter.Latitude, Longitude: filter.Longitude, RadiusKM: filter.RadiusKM, Limit: placeLimit(placesMode),
		Categories: placeCategories(values),
	})
	if errors.Is(err, places.ErrInvalidFilter) {
		handlers.badRequest(response, request, searchFailedHeading, "Try a shorter or different search.")
		return
	}
	if err != nil {
		handlers.logError(request, "list cycling places", err)
		handlers.unavailable(response, request, "Cycling places could not be loaded.")
		return
	}
	view := pages.Discover(pages.DiscoverView{
		Rides:           publicRides,
		Places:          placePage.Items,
		Filter:          filter,
		PlaceName:       values.Get("place"),
		PlacesMode:      placesMode,
		PlaceCategories: values["category"],
		MapboxToken:     handlers.mapboxToken,
	})
	if len(values) == 0 {
		handlers.renderPublic(response, request, http.StatusOK, view)
		return
	}
	handlers.render(response, request, http.StatusOK, view)
}

// parseRideFilter reads the Rides page filters from the URL so every filtered view is a shareable link.
func parseRideFilter(values url.Values) (rides.PublicFilter, bool) {
	filter := rides.PublicFilter{
		Query: values.Get("q"), Near: values.Get("near"),
		RideTypes: values["surface"], Paces: values["pace"], Distances: values["distance"],
		DropPolicies: values["style"], TimeWindows: values["time"], Limit: 60,
	}
	for _, raw := range values["day"] {
		day, err := strconv.Atoi(raw)
		if err != nil || day < 0 || day > 6 {
			return filter, false
		}
		filter.Days = append(filter.Days, int16(day))
	}
	rawLat, rawLng := values.Get("lat"), values.Get("lng")
	if (rawLat == "") != (rawLng == "") {
		return filter, false
	}
	if rawLat != "" {
		lat, latErr := strconv.ParseFloat(rawLat, 64)
		lng, lngErr := strconv.ParseFloat(rawLng, 64)
		if latErr != nil || lngErr != nil {
			return filter, false
		}
		filter.Latitude, filter.Longitude, filter.Near = &lat, &lng, ""
		if rawRadius := values.Get("radius"); rawRadius != "" {
			radius, err := strconv.ParseFloat(rawRadius, 64)
			if err != nil {
				return filter, false
			}
			filter.RadiusKM = radius
		}
	}
	return filter, true
}

func (handlers authHandlers) publicRidePage(response http.ResponseWriter, request *http.Request) {
	viewerID, platformAdmin := "", false
	if user := handlers.currentUser(request); user != nil {
		viewerID, platformAdmin = user.ID, user.PlatformRole == "admin"
	}
	ride, err := handlers.rideService.GetPublicBySlug(request.Context(), chi.URLParam(request, "slug"), viewerID, platformAdmin, rides.PublicDateQuery{Date: request.URL.Query().Get("date"), DateID: request.URL.Query().Get("date_id"), After: request.URL.Query().Get("dates_after"), Before: request.URL.Query().Get("dates_before")})
	if errors.Is(err, rides.ErrForbidden) || errors.Is(err, rides.ErrInvalidInput) {
		handlers.notFound(response, request)
		return
	}
	if err != nil {
		handlers.logError(request, "load public ride", err)
		handlers.unavailable(response, request, "The ride could not be loaded.")
		return
	}
	selectedDate := ride.SelectedDate
	if selectedDate == nil && (request.URL.Query().Get("date") != "" || request.URL.Query().Get("date_id") != "") {
		handlers.notFound(response, request)
		return
	}
	dateView := pages.PublicRideView{Ride: ride, SelectedDate: selectedDate, DatesAfter: request.URL.Query().Get("dates_after"), DatesBefore: request.URL.Query().Get("dates_before"), PageVariant: request.URL.Query().Get("variant")}
	if request.URL.Query().Get("dates_only") == "1" {
		if ride.Visibility == rides.VisibilityPublic {
			handlers.renderPublic(response, request, http.StatusOK, pages.PublicRideDates(dateView))
		} else {
			handlers.render(response, request, http.StatusOK, pages.PublicRideDates(dateView))
		}
		return
	}
	var selectedRoute *routelib.SavedRoute
	routeLoadFailed := false
	if selectedDate != nil && selectedDate.RouteID != "" {
		route, routeErr := handlers.routeService.Preview(request.Context(), viewerID, ride.Slug, selectedDate.RouteID, platformAdmin)
		if routeErr != nil {
			routeLoadFailed = true
			handlers.logError(request, "load public route preview", routeErr)
		} else {
			selectedRoute = &route
		}
	}
	// Old date-level alternatives now resolve to the assigned route and its own variants.
	if selectedRoute != nil && request.URL.Query().Get("route") != "" && request.URL.Query().Get("route") != selectedRoute.ID {
		query := request.URL.Query()
		query.Set("route", selectedRoute.ID)
		query.Del("variant")
		http.Redirect(response, request, request.URL.Path+"?"+query.Encode()+"#ride-route", http.StatusFound)
		return
	}
	if selectedRoute != nil && request.URL.Query().Get("variant") != "" {
		variant, err := selectedRoute.WithVariant(request.URL.Query().Get("variant"))
		if err != nil {
			handlers.notFound(response, request)
			return
		}
		selectedRoute = &variant
	}
	view := pages.PublicRidePage(pages.PublicRideView{
		Ride:         ride,
		SelectedDate: selectedDate,
		DatesAfter:   dateView.DatesAfter, DatesBefore: dateView.DatesBefore, PageVariant: dateView.PageVariant,
		Route:       selectedRoute,
		MapboxToken: handlers.mapboxToken,
	})
	if ride.Visibility == rides.VisibilityPublic && !routeLoadFailed {
		handlers.renderPublic(response, request, http.StatusOK, view)
		return
	}
	handlers.render(response, request, http.StatusOK, view)
}

func selectPublicRideDate(dates []rides.RideDate, requested string) (*rides.RideDate, bool) {
	if requested == "" {
		if len(dates) == 0 {
			return nil, true
		}
		return &dates[0], true
	}
	if _, err := time.Parse("2006-01-02", requested); err != nil {
		return nil, false
	}
	for index := range dates {
		if dates[index].Date.Format("2006-01-02") == requested {
			return &dates[index], true
		}
	}
	return nil, false
}

func mondayFor(value time.Time) time.Time {
	dayOffset := (int(value.Weekday()) + 6) % 7
	return time.Date(value.Year(), value.Month(), value.Day()-dayOffset, 0, 0, 0, 0, time.UTC)
}

func (handlers authHandlers) organizersPage(response http.ResponseWriter, request *http.Request) {
	handlers.renderPublic(response, request, http.StatusOK, pages.Organizers())
}

func placeLimit(placesMode bool) int {
	if placesMode {
		return 100
	}
	return 24
}

// placeCategories reads valid place categories from the URL and ignores unknown ones.
func placeCategories(values url.Values) []places.Category {
	var categories []places.Category
	for _, raw := range values["category"] {
		if category, ok := places.ParseCategory(raw); ok {
			categories = append(categories, category)
		}
	}
	return categories
}
