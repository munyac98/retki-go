package web

import (
	"errors"
	"mime"
	"net/http"
	"time"

	"github.com/go-chi/chi/v5"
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
	publicRides, err := handlers.rideService.ListPublic(request.Context(), 30)
	if err != nil {
		handlers.logError(request, "list public rides", err)
		http.Error(response, "Rides could not be loaded.", http.StatusServiceUnavailable)
		return
	}
	handlers.render(response, request, http.StatusOK, pages.Discover(publicRides))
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
	handlers.render(response, request, http.StatusOK, pages.PublicRidePage(ride))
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
	handlers.render(response, request, http.StatusOK, pages.Calendar(start, dates))
}

func mondayFor(value time.Time) time.Time {
	dayOffset := (int(value.Weekday()) + 6) % 7
	return time.Date(value.Year(), value.Month(), value.Day()-dayOffset, 0, 0, 0, 0, time.UTC)
}
