package web

import (
	"errors"
	"mime"
	"net/http"
	"net/url"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/munyac98/retki-go/internal/calendarfeed"
	"github.com/munyac98/retki-go/internal/rides"
)

func (handlers authHandlers) rideCalendar(response http.ResponseWriter, request *http.Request) {
	ride, ok := handlers.publicRideForCalendar(response, request)
	if !ok {
		return
	}
	now := time.Now()
	dates := make([]rides.RideDate, 0, len(ride.Dates))
	for _, date := range ride.Dates {
		if !date.Date.Before(calendarDay(now, date.Timezone)) {
			dates = append(dates, date)
		}
	}
	handlers.writeCalendar(response, request, ride, dates, true)
}

func (handlers authHandlers) rideDateCalendar(response http.ResponseWriter, request *http.Request) {
	ride, ok := handlers.publicRideForCalendar(response, request)
	if !ok {
		return
	}
	dateID := chi.URLParam(request, "dateID")
	for _, date := range ride.Dates {
		if date.ID == dateID {
			handlers.writeCalendar(response, request, ride, []rides.RideDate{date}, false)
			return
		}
	}
	handlers.notFound(response, request)
}

func (handlers authHandlers) publicRideForCalendar(response http.ResponseWriter, request *http.Request) (rides.PublicRide, bool) {
	ride, err := handlers.rideService.GetPublicBySlug(request.Context(), chi.URLParam(request, "slug"), "", false)
	if errors.Is(err, rides.ErrForbidden) || errors.Is(err, rides.ErrInvalidInput) {
		handlers.notFound(response, request)
		return rides.PublicRide{}, false
	}
	if err != nil {
		handlers.logError(request, "load ride calendar", err)
		handlers.unavailable(response, request, "The calendar could not be loaded.")
		return rides.PublicRide{}, false
	}
	return ride, true
}

func (handlers authHandlers) writeCalendar(response http.ResponseWriter, request *http.Request, ride rides.PublicRide, dates []rides.RideDate, subscription bool) {
	rideURL := handlers.absolutePublicURL(request, "/group-rides/"+url.PathEscape(ride.Slug))
	data, err := calendarfeed.Build(ride, dates, rideURL, time.Now())
	if err != nil {
		handlers.logError(request, "build ride calendar", err)
		handlers.unavailable(response, request, "The calendar could not be loaded.")
		return
	}
	response.Header().Set("Content-Type", "text/calendar; charset=utf-8")
	response.Header().Set("Content-Disposition", mime.FormatMediaType("attachment", map[string]string{"filename": ride.Slug + ".ics"}))
	if subscription {
		response.Header().Set("Cache-Control", "public, max-age=900")
	} else {
		response.Header().Set("Cache-Control", "public, max-age=300")
	}
	response.WriteHeader(http.StatusOK)
	if _, err := response.Write(data); err != nil {
		handlers.logError(request, "write ride calendar", err)
	}
}

func (handlers authHandlers) absolutePublicURL(request *http.Request, path string) string {
	scheme := "http"
	if handlers.secureCookies || request.TLS != nil {
		scheme = "https"
	}
	host := strings.TrimSpace(request.Host)
	if host == "" {
		host = "retki.ca"
	}
	return (&url.URL{Scheme: scheme, Host: host, Path: path}).String()
}

func calendarDay(now time.Time, timezone string) time.Time {
	location, err := time.LoadLocation(timezone)
	if err != nil {
		location = time.UTC
	}
	local := now.In(location)
	return time.Date(local.Year(), local.Month(), local.Day(), 0, 0, 0, 0, location)
}
