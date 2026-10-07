package web

import (
	"errors"
	"mime"
	"net/http"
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
		chi.URLParam(request, "routeID"), platformAdmin)
	if err != nil {
		if errors.Is(err, routelib.ErrForbidden) || errors.Is(err, routelib.ErrInvalidInput) {
			http.NotFound(response, request)
			return
		}
		handlers.logError(request, "download GPX route", err)
		http.Error(response, "The route could not be downloaded.", http.StatusServiceUnavailable)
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
	query := request.URL.Query().Get("q")
	near := request.URL.Query().Get("near")
	publicRides, err := handlers.rideService.ListPublic(request.Context(), rides.PublicFilter{Query: query, Near: near, Limit: 30})
	if errors.Is(err, rides.ErrInvalidInput) {
		http.Error(response, "Invalid discovery search.", http.StatusBadRequest)
		return
	}
	if err != nil {
		handlers.logError(request, "list public rides", err)
		http.Error(response, "Rides could not be loaded.", http.StatusServiceUnavailable)
		return
	}

	pageNumber := 1
	if rawPage := request.URL.Query().Get("page"); rawPage != "" {
		pageNumber, err = strconv.Atoi(rawPage)
		if err != nil || pageNumber < 1 || pageNumber > 10_000 {
			http.Error(response, "Invalid page.", http.StatusBadRequest)
			return
		}
	}
	categories := make([]places.Category, 0, len(request.URL.Query()["category"]))
	for _, rawCategory := range request.URL.Query()["category"] {
		category, valid := places.ParseCategory(rawCategory)
		if !valid {
			http.Error(response, "Invalid place category.", http.StatusBadRequest)
			return
		}
		categories = append(categories, category)
	}
	const pageSize = 24
	placePage, err := handlers.places.ListPublic(request.Context(), places.Filter{
		Query:      query,
		Near:       near,
		Categories: categories,
		Limit:      pageSize,
		Offset:     (pageNumber - 1) * pageSize,
	})
	if errors.Is(err, places.ErrInvalidFilter) {
		http.Error(response, "Invalid place search.", http.StatusBadRequest)
		return
	}
	if err != nil {
		handlers.logError(request, "list cycling places", err)
		http.Error(response, "Cycling places could not be loaded.", http.StatusServiceUnavailable)
		return
	}
	view := pages.Discover(pages.DiscoverView{
		Rides:       publicRides,
		Places:      placePage,
		Query:       query,
		Near:        near,
		Categories:  categories,
		MapboxToken: handlers.mapboxToken,
	})
	if pageNumber == 1 && len(request.URL.Query()) == 0 {
		handlers.renderPublic(response, request, http.StatusOK, view)
		return
	}
	handlers.render(response, request, http.StatusOK, view)
}

func (handlers authHandlers) publicRidePage(response http.ResponseWriter, request *http.Request) {
	viewerID, platformAdmin := "", false
	if user := handlers.currentUser(request); user != nil {
		viewerID, platformAdmin = user.ID, user.PlatformRole == "admin"
	}
	ride, err := handlers.rideService.GetPublicBySlug(request.Context(), chi.URLParam(request, "slug"), viewerID, platformAdmin)
	if errors.Is(err, rides.ErrForbidden) || errors.Is(err, rides.ErrInvalidInput) {
		http.NotFound(response, request)
		return
	}
	if err != nil {
		handlers.logError(request, "load public ride", err)
		http.Error(response, "The ride could not be loaded.", http.StatusServiceUnavailable)
		return
	}
	var selectedDate *rides.RideDate
	requestedDate := request.URL.Query().Get("date")
	for index := range ride.Dates {
		date := &ride.Dates[index]
		if requestedDate == "" || requestedDate == date.ID {
			selectedDate = date
			break
		}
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
	view := pages.PublicRidePage(pages.PublicRideView{
		Ride:         ride,
		SelectedDate: selectedDate,
		Route:        selectedRoute,
		MapboxToken:  handlers.mapboxToken,
	})
	if ride.Visibility == rides.VisibilityPublic && !routeLoadFailed {
		handlers.renderPublic(response, request, http.StatusOK, view)
		return
	}
	handlers.render(response, request, http.StatusOK, view)
}

func (handlers authHandlers) calendarPage(response http.ResponseWriter, request *http.Request) {
	start := mondayFor(time.Now().UTC())
	if raw := request.URL.Query().Get("week"); raw != "" {
		parsed, err := time.Parse("2006-01-02", raw)
		if err != nil {
			http.Error(response, "Invalid week.", http.StatusBadRequest)
			return
		}
		start = mondayFor(parsed)
	}
	end := start.AddDate(0, 0, 7)
	dates, err := handlers.rideService.ListPublicDates(request.Context(), start, end, 500)
	if err != nil {
		handlers.logError(request, "list public calendar", err)
		http.Error(response, "The calendar could not be loaded.", http.StatusServiceUnavailable)
		return
	}
	handlers.renderPublic(response, request, http.StatusOK, pages.Calendar(start, dates))
}

func mondayFor(value time.Time) time.Time {
	dayOffset := (int(value.Weekday()) + 6) % 7
	return time.Date(value.Year(), value.Month(), value.Day()-dayOffset, 0, 0, 0, 0, time.UTC)
}
