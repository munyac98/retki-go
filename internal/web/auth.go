package web

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/a-h/templ"
	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/munyac98/retki-go/internal/auth"
	"github.com/munyac98/retki-go/internal/featureflags"
	"github.com/munyac98/retki-go/internal/mapsettings"
	"github.com/munyac98/retki-go/internal/observability"
	"github.com/munyac98/retki-go/internal/places"
	"github.com/munyac98/retki-go/internal/ratelimit"
	"github.com/munyac98/retki-go/internal/rides"
	routelib "github.com/munyac98/retki-go/internal/routes"
	"github.com/munyac98/retki-go/internal/web/pages"
	"go.opentelemetry.io/otel/trace"
)

const (
	sessionCookieName = "retki_session"
	maxFormBytes      = 16 << 10
	maxRouteJSONBytes = 1 << 20
)

type userContextKey struct{}

type authHandlers struct {
	service            *auth.Service
	rideService        *rides.Service
	routeService       *routelib.Service
	places             *places.Service
	mapSettings        *mapsettings.Service
	flags              *featureflags.Service
	rateLimits         *ratelimit.Service
	metrics            observability.Metrics
	mapboxToken        string
	geocodingPermanent bool
	geocoder           CoordinateGeocoder
	surfaceAnalyzer    *routelib.SurfaceAnalyzer
	logger             *slog.Logger
	secureCookies      bool
	sessionTTL         time.Duration
	trustProxy         bool
	devAuthBypass      bool
}

func (handlers authHandlers) loginPage(response http.ResponseWriter, request *http.Request) {
	if handlers.currentUser(request) != nil {
		http.Redirect(response, request, "/manage", http.StatusSeeOther)
		return
	}
	handlers.render(response, request, http.StatusOK, pages.Login(""))
}

func (handlers authHandlers) requestCode(response http.ResponseWriter, request *http.Request) {
	request.Body = http.MaxBytesReader(response, request.Body, maxFormBytes)
	if err := request.ParseForm(); err != nil {
		handlers.render(response, request, http.StatusBadRequest, pages.Login("Check the email address and try again."))
		return
	}
	email := auth.NormalizeEmail(request.FormValue("email"))
	if handlers.devAuthBypass {
		user, token, err := handlers.service.DevelopmentLogin(request.Context(), email)
		if errors.Is(err, auth.ErrInvalidEmail) {
			handlers.render(response, request, http.StatusUnprocessableEntity, pages.Login("Enter a valid email address."))
			return
		}
		if err != nil {
			handlers.logError(request, "development login", err)
			handlers.render(response, request, http.StatusServiceUnavailable, pages.Login("Sign-in is temporarily unavailable. Try again shortly."))
			return
		}
		if err := handlers.rideService.AcceptInvites(request.Context(), user.ID, user.Email); err != nil {
			handlers.logError(request, "accept ride invitations", err)
		}
		handlers.setSessionCookie(response, token)
		http.Redirect(response, request, "/manage", http.StatusSeeOther)
		return
	}
	allowed, retryAfter, limitErr := handlers.allow(request,
		limitCheck{scope: "login:client", identifier: handlers.clientIdentifier(request), policy: loginClientPolicy},
		limitCheck{scope: "login:email", identifier: email, policy: loginEmailPolicy},
	)
	if limitErr != nil {
		handlers.logError(request, "check login rate limit", limitErr)
		handlers.render(response, request, http.StatusServiceUnavailable, pages.Login("Sign-in is temporarily unavailable. Try again shortly."))
		return
	}
	if !allowed {
		setRetryAfter(response, retryAfter)
		handlers.render(response, request, http.StatusTooManyRequests, pages.Login("Too many sign-in emails were requested. Try again later."))
		return
	}
	email, err := handlers.service.RequestCode(request.Context(), email)
	if errors.Is(err, auth.ErrInvalidEmail) {
		handlers.render(response, request, http.StatusUnprocessableEntity, pages.Login("Enter a valid email address."))
		return
	}
	if err != nil {
		handlers.logError(request, "request login code", err)
		handlers.render(response, request, http.StatusServiceUnavailable, pages.Login("The sign-in email could not be sent. Try again shortly."))
		return
	}
	handlers.render(response, request, http.StatusOK, pages.VerifyLogin(email, ""))
}

func (handlers authHandlers) verifyCode(response http.ResponseWriter, request *http.Request) {
	request.Body = http.MaxBytesReader(response, request.Body, maxFormBytes)
	if err := request.ParseForm(); err != nil {
		handlers.render(response, request, http.StatusBadRequest, pages.Login("Something went wrong. Enter your email to start again."))
		return
	}
	email := auth.NormalizeEmail(request.FormValue("email"))
	clientID := handlers.clientIdentifier(request)
	allowed, retryAfter, limitErr := handlers.allow(request,
		limitCheck{scope: "verify:client", identifier: clientID, policy: verifyPolicy},
		limitCheck{scope: "verify:email", identifier: email, policy: verifyPolicy},
	)
	if limitErr != nil {
		handlers.logError(request, "check verification rate limit", limitErr)
		handlers.render(response, request, http.StatusServiceUnavailable, pages.VerifyLogin(email, "Sign-in is temporarily unavailable. Try again shortly."))
		return
	}
	if !allowed {
		setRetryAfter(response, retryAfter)
		handlers.render(response, request, http.StatusTooManyRequests, pages.VerifyLogin(email, "Too many incorrect attempts. Wait a few minutes, then request a new code."))
		return
	}
	user, token, err := handlers.service.VerifyCode(request.Context(), email, strings.TrimSpace(request.FormValue("code")))
	if errors.Is(err, auth.ErrInvalidCode) {
		handlers.render(response, request, http.StatusUnprocessableEntity, pages.VerifyLogin(email, "That code is invalid or has expired."))
		return
	}
	if err != nil {
		handlers.logError(request, "verify login code", err)
		handlers.render(response, request, http.StatusServiceUnavailable, pages.VerifyLogin(email, "Sign-in is temporarily unavailable. Try again shortly."))
		return
	}
	if err := handlers.rideService.AcceptInvites(request.Context(), user.ID, user.Email); err != nil {
		handlers.logError(request, "accept ride invitations", err)
	}
	handlers.resetLimits(request.Context(),
		limitCheck{scope: "verify:client", identifier: clientID},
		limitCheck{scope: "verify:email", identifier: email},
	)

	handlers.setSessionCookie(response, token)
	http.Redirect(response, request, "/manage", http.StatusSeeOther)
}

func (handlers authHandlers) setSessionCookie(response http.ResponseWriter, token string) {
	http.SetCookie(response, &http.Cookie{
		Name:     sessionCookieName,
		Value:    token,
		Path:     "/",
		MaxAge:   int(handlers.sessionTTL.Seconds()),
		Expires:  time.Now().Add(handlers.sessionTTL),
		HttpOnly: true,
		Secure:   handlers.secureCookies,
		SameSite: http.SameSiteLaxMode,
	})
}

func (handlers authHandlers) managePage(response http.ResponseWriter, request *http.Request) {
	user := handlers.currentUser(request)
	if user == nil {
		http.Redirect(response, request, "/login", http.StatusSeeOther)
		return
	}
	managedRides, err := handlers.rideService.ListForUser(request.Context(), user.ID, user.IsPlatformAdmin())
	if err != nil {
		handlers.logError(request, "list managed rides", err)
		handlers.render(response, request, http.StatusServiceUnavailable, pages.Manage(user.Email, nil, false, "Your rides could not be loaded."))
		return
	}
	handlers.render(response, request, http.StatusOK, pages.Manage(user.Email, managedRides, request.URL.Query().Get("new") == "1", ""))
}

func (handlers authHandlers) createRide(response http.ResponseWriter, request *http.Request) {
	user := handlers.currentUser(request)
	if user == nil {
		http.Redirect(response, request, "/login", http.StatusSeeOther)
		return
	}
	request.Body = http.MaxBytesReader(response, request.Body, maxFormBytes)
	if err := request.ParseForm(); err != nil {
		handlers.renderManageError(response, request, user, "Check the ride details and try again.")
		return
	}
	ride, err := handlers.rideService.Create(request.Context(), user.ID, rides.CreateInput{
		Name:        request.FormValue("name"),
		City:        request.FormValue("city"),
		Description: request.FormValue("description"),
		Visibility:  rides.Visibility(request.FormValue("visibility")),
	})
	if errors.Is(err, rides.ErrInvalidInput) {
		handlers.renderManageError(response, request, user, "Enter a ride name and check the field limits.")
		return
	}
	if errors.Is(err, rides.ErrIncompleteListing) {
		handlers.renderManageError(response, request, user, "Add an upcoming date with a start time and meeting point before making this ride public.")
		return
	}
	if err != nil {
		handlers.logError(request, "create ride", err)
		handlers.renderManageError(response, request, user, "The ride could not be created. Try again shortly.")
		return
	}
	http.Redirect(response, request, "/manage/rides/"+ride.ID, http.StatusSeeOther)
}

func (handlers authHandlers) updateRide(response http.ResponseWriter, request *http.Request) {
	user := handlers.currentUser(request)
	if user == nil {
		http.Redirect(response, request, "/login", http.StatusSeeOther)
		return
	}
	rideID := chi.URLParam(request, "rideID")
	request.Body = http.MaxBytesReader(response, request.Body, maxFormBytes)
	if err := request.ParseForm(); err != nil {
		handlers.renderRideEditError(response, request, rideID, "Check the ride details and try again.")
		return
	}
	input := rides.CreateInput{
		Name:        request.FormValue("name"),
		City:        request.FormValue("city"),
		Description: request.FormValue("description"),
		Visibility:  rides.Visibility(request.FormValue("visibility")),
	}
	_, err := handlers.rideService.Update(request.Context(), user.ID, rideID, input, user.IsPlatformAdmin())
	if errors.Is(err, rides.ErrInvalidInput) {
		handlers.renderRideEditError(response, request, rideID, "Enter a ride name and check the field limits.")
		return
	}
	if errors.Is(err, rides.ErrIncompleteListing) {
		handlers.renderRideEditError(response, request, rideID, "Add an upcoming date with a start time and meeting point before making this ride public.")
		return
	}
	if errors.Is(err, rides.ErrForbidden) {
		handlers.notFound(response, request)
		return
	}
	if err != nil {
		handlers.logError(request, "update ride", err)
		handlers.renderRideEditError(response, request, rideID, "The ride could not be saved. Try again shortly.")
		return
	}
	http.Redirect(response, request, "/manage/rides/"+rideID, http.StatusSeeOther)
}

func (handlers authHandlers) renderRideEditError(response http.ResponseWriter, request *http.Request, rideID, message string) {
	user := handlers.currentUser(request)
	if user == nil {
		http.Redirect(response, request, "/login", http.StatusSeeOther)
		return
	}
	handlers.renderConsoleError(response, request, user, rideID, "settings", message)
}

func (handlers authHandlers) archiveRidePage(response http.ResponseWriter, request *http.Request) {
	user := handlers.currentUser(request)
	if user == nil {
		http.Redirect(response, request, "/login", http.StatusSeeOther)
		return
	}
	ride, err := handlers.rideService.GetForUser(
		request.Context(), user.ID, chi.URLParam(request, "rideID"), user.IsPlatformAdmin(),
	)
	if errors.Is(err, rides.ErrForbidden) || (err == nil && !ride.Owner && !user.IsPlatformAdmin()) {
		handlers.notFound(response, request)
		return
	}
	if err != nil {
		handlers.logError(request, "load ride archive confirmation", err)
		handlers.unavailable(response, request, "The ride could not be loaded.")
		return
	}
	handlers.render(response, request, http.StatusOK, pages.ArchiveRide(ride, ""))
}

func (handlers authHandlers) archiveRide(response http.ResponseWriter, request *http.Request) {
	user := handlers.currentUser(request)
	if user == nil {
		http.Redirect(response, request, "/login", http.StatusSeeOther)
		return
	}
	rideID := chi.URLParam(request, "rideID")
	err := handlers.rideService.Archive(request.Context(), user.ID, rideID, user.IsPlatformAdmin())
	if errors.Is(err, rides.ErrForbidden) {
		handlers.notFound(response, request)
		return
	}
	if err != nil {
		handlers.logError(request, "archive ride", err)
		ride, loadErr := handlers.rideService.GetForUser(request.Context(), user.ID, rideID, user.IsPlatformAdmin())
		if loadErr != nil {
			handlers.unavailable(response, request, "The ride could not be archived.")
			return
		}
		handlers.render(response, request, http.StatusServiceUnavailable, pages.ArchiveRide(ride, "The ride could not be archived. Try again shortly."))
		return
	}
	http.Redirect(response, request, "/manage", http.StatusSeeOther)
}

func (handlers authHandlers) createRideDate(response http.ResponseWriter, request *http.Request) {
	user := handlers.currentUser(request)
	if user == nil {
		http.Redirect(response, request, "/login", http.StatusSeeOther)
		return
	}
	rideID := chi.URLParam(request, "rideID")
	input, err := handlers.rideDateInput(response, request)
	if err != nil {
		handlers.renderConsoleError(response, request, user, rideID, "schedule", "Enter a date, start time, and title.")
		return
	}
	input.MeetupLatitude, input.MeetupLongitude = handlers.meetingCoordinates(request.Context(), input.MeetupAddress, input.MeetupLatitude, input.MeetupLongitude)
	date, err := handlers.rideService.CreateDate(request.Context(), user.ID, rideID, input, user.IsPlatformAdmin())
	if errors.Is(err, rides.ErrInvalidInput) {
		handlers.renderConsoleError(response, request, user, rideID, "schedule", "Enter a date, start time, and title.")
		return
	}
	if errors.Is(err, rides.ErrForbidden) {
		handlers.notFound(response, request)
		return
	}
	if err != nil {
		handlers.logError(request, "create ride date", err)
		handlers.renderConsoleError(response, request, user, rideID, "schedule", "The ride date could not be saved. Try again shortly.")
		return
	}
	http.Redirect(response, request, "/manage/rides/"+rideID+"/dates/"+date.ID, http.StatusSeeOther)
}

func (handlers authHandlers) editRideDatePage(response http.ResponseWriter, request *http.Request) {
	user := handlers.currentUser(request)
	if user == nil {
		http.Redirect(response, request, "/login", http.StatusSeeOther)
		return
	}
	rideRef := chi.URLParam(request, "rideID")
	ride, err := handlers.rideService.GetForUser(request.Context(), user.ID, rideRef, user.IsPlatformAdmin())
	if err != nil {
		handlers.notFound(response, request)
		return
	}
	rideID := ride.ID
	date, err := handlers.rideService.GetDate(request.Context(), user.ID, rideID, chi.URLParam(request, "dateID"), user.IsPlatformAdmin())
	if err != nil {
		handlers.notFound(response, request)
		return
	}
	routes, err := handlers.routeService.ListForRide(request.Context(), user.ID, rideID, user.IsPlatformAdmin())
	if err != nil {
		handlers.logError(request, "load routes for ride date", err)
		handlers.unavailable(response, request, "Routes could not be loaded.")
		return
	}
	alternateRouteIDs, err := handlers.routeService.DateOptionIDs(request.Context(), user.ID, rideID, date.ID, user.IsPlatformAdmin())
	if err != nil {
		handlers.logError(request, "load alternate routes for ride date", err)
		handlers.unavailable(response, request, "Route options could not be loaded.")
		return
	}
	handlers.render(response, request, http.StatusOK, pages.RideDateEditor(ride.Name, date, routes, alternateRouteIDs, handlers.meetupSearchToken(), ""))
}

func (handlers authHandlers) uploadRoute(response http.ResponseWriter, request *http.Request) {
	user := handlers.currentUser(request)
	if user == nil {
		http.Redirect(response, request, "/login", http.StatusSeeOther)
		return
	}
	rideID := chi.URLParam(request, "rideID")
	request.Body = http.MaxBytesReader(response, request.Body, 10<<20)
	if err := request.ParseMultipartForm(10 << 20); err != nil {
		handlers.renderConsoleError(response, request, user, rideID, "routes", "Choose a GPX file smaller than 10 MB.")
		return
	}
	file, header, err := request.FormFile("gpx")
	if err != nil {
		handlers.renderConsoleError(response, request, user, rideID, "routes", "Choose a GPX file to upload.")
		return
	}
	defer file.Close()
	data, err := io.ReadAll(io.LimitReader(file, (10<<20)+1))
	if err != nil || len(data) > 10<<20 {
		handlers.renderConsoleError(response, request, user, rideID, "routes", "The GPX file could not be read.")
		return
	}
	_, err = handlers.routeService.UploadGPX(request.Context(), user.ID, rideID, request.FormValue("name"),
		request.FormValue("ride_type"), header.Filename, data, user.IsPlatformAdmin())
	if errors.Is(err, routelib.ErrInvalidInput) || errors.Is(err, routelib.ErrInvalidGPX) {
		handlers.renderConsoleError(response, request, user, rideID, "routes", "Enter a route name, choose a ride type, and upload a valid GPX track.")
		return
	}
	if errors.Is(err, routelib.ErrForbidden) {
		handlers.notFound(response, request)
		return
	}
	if err != nil {
		handlers.logError(request, "upload GPX route", err)
		handlers.renderConsoleError(response, request, user, rideID, "routes", "The route could not be saved. Try again shortly.")
		return
	}
	http.Redirect(response, request, "/manage/rides/"+rideID+"/routes", http.StatusSeeOther)
}

func (handlers authHandlers) routeBuilderPage(response http.ResponseWriter, request *http.Request) {
	user := handlers.currentUser(request)
	if user == nil {
		http.Redirect(response, request, "/login", http.StatusSeeOther)
		return
	}
	if !handlers.featureEnabled(request, featureflags.RouteBuilder) {
		handlers.notFound(response, request)
		return
	}
	rideRef := chi.URLParam(request, "rideID")
	ride, err := handlers.rideService.GetForUser(request.Context(), user.ID, rideRef, user.IsPlatformAdmin())
	if errors.Is(err, rides.ErrForbidden) {
		handlers.notFound(response, request)
		return
	}
	if err != nil {
		handlers.logError(request, "load ride for route builder", err)
		handlers.unavailable(response, request, "The route builder could not be loaded.")
		return
	}
	if rideRef != ride.Slug {
		http.Redirect(response, request, "/manage/rides/"+ride.Slug+"/routes/new", http.StatusSeeOther)
		return
	}
	handlers.render(response, request, http.StatusOK, pages.RouteBuilder(ride.ID, ride.Slug, ride.Name, handlers.mapboxToken, handlers.geocodingPermanent, handlers.surfaceAnalyzer != nil, handlers.featureEnabled(request, featureflags.Route3DPreview), nil, ""))
}

func (handlers authHandlers) snapRoute(response http.ResponseWriter, request *http.Request) {
	user := handlers.currentUser(request)
	if user == nil {
		writeJSONError(response, http.StatusUnauthorized, "Sign in to build a route.")
		return
	}
	if !handlers.featureEnabled(request, featureflags.RouteBuilder) {
		writeJSONError(response, http.StatusNotFound, "Route builder is unavailable.")
		return
	}
	allowed, retryAfter, limitErr := handlers.allow(request,
		limitCheck{scope: "routing:user", identifier: user.ID, policy: routingPolicy},
	)
	if limitErr != nil {
		handlers.logError(request, "check routing rate limit", limitErr)
		writeJSONError(response, http.StatusServiceUnavailable, "Routing is temporarily unavailable.")
		return
	}
	if !allowed {
		setRetryAfter(response, retryAfter)
		writeJSONError(response, http.StatusTooManyRequests, "Too many route requests. Wait a moment and try again.")
		return
	}
	rideID := chi.URLParam(request, "rideID")
	if _, err := handlers.rideService.GetForUser(request.Context(), user.ID, rideID, user.IsPlatformAdmin()); err != nil {
		if !errors.Is(err, rides.ErrForbidden) {
			handlers.logError(request, "authorize route builder", err)
		}
		writeJSONError(response, http.StatusNotFound, "Ride not found.")
		return
	}
	request.Body = http.MaxBytesReader(response, request.Body, maxRouteJSONBytes)
	var input struct {
		Points   []routelib.Point `json:"points"`
		RideType string           `json:"rideType"`
	}
	decoder := json.NewDecoder(request.Body)
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(&input); err != nil {
		writeJSONError(response, http.StatusBadRequest, "Check the route points and try again.")
		return
	}
	route, err := handlers.routeService.Snap(request.Context(), input.Points, input.RideType)
	switch {
	case errors.Is(err, routelib.ErrInvalidInput):
		writeJSONError(response, http.StatusUnprocessableEntity, "Add between 2 and 50 stops.")
		return
	case errors.Is(err, routelib.ErrNoRoute):
		writeJSONError(response, http.StatusUnprocessableEntity, "No route could be found between those stops.")
		return
	case err != nil:
		handlers.logError(request, "snap drawn route", err)
		writeJSONError(response, http.StatusServiceUnavailable, "Routing is temporarily unavailable.")
		return
	}
	response.Header().Set("Cache-Control", "no-store")
	response.Header().Set("Content-Type", "application/json; charset=utf-8")
	if err := json.NewEncoder(response).Encode(route); err != nil {
		handlers.logError(request, "encode snapped route", err)
	}
}

func (handlers authHandlers) saveDrawnRoute(response http.ResponseWriter, request *http.Request) {
	user := handlers.currentUser(request)
	if user == nil {
		http.Redirect(response, request, "/login", http.StatusSeeOther)
		return
	}
	if !handlers.featureEnabled(request, featureflags.RouteBuilder) {
		handlers.notFound(response, request)
		return
	}
	ride, rideErr := handlers.rideService.GetForUser(request.Context(), user.ID, chi.URLParam(request, "rideID"), user.IsPlatformAdmin())
	if rideErr != nil {
		handlers.notFound(response, request)
		return
	}
	rideID := ride.ID
	request.Body = http.MaxBytesReader(response, request.Body, maxRouteJSONBytes)
	if err := request.ParseForm(); err != nil {
		handlers.renderDrawnRouteError(response, request, user, rideID, "The route is too large or incomplete.")
		return
	}
	points, waypoints, err := drawnRoutePoints(request)
	if err != nil {
		handlers.renderDrawnRouteError(response, request, user, rideID, "Draw a route before saving it.")
		return
	}
	_, err = handlers.routeService.SaveDrawn(request.Context(), user.ID, rideID, request.FormValue("name"),
		request.FormValue("ride_type"), points, waypoints, json.RawMessage(request.FormValue("annotations")), "", user.IsPlatformAdmin())
	if errors.Is(err, routelib.ErrInvalidInput) {
		handlers.renderDrawnRouteError(response, request, user, rideID, "Enter a route name, choose a ride type, and draw at least two points.")
		return
	}
	if errors.Is(err, routelib.ErrForbidden) {
		handlers.notFound(response, request)
		return
	}
	if err != nil {
		handlers.logError(request, "save drawn route", err)
		handlers.renderDrawnRouteError(response, request, user, rideID, "The route could not be saved. Try again shortly.")
		return
	}
	http.Redirect(response, request, "/manage/rides/"+ride.Slug+"/routes", http.StatusSeeOther)
}

func drawnRoutePoints(request *http.Request) ([]routelib.Point, []routelib.Point, error) {
	var points, waypoints []routelib.Point
	if err := json.Unmarshal([]byte(request.FormValue("points")), &points); err != nil {
		return nil, nil, err
	}
	if err := json.Unmarshal([]byte(request.FormValue("waypoints")), &waypoints); err != nil {
		return nil, nil, err
	}
	return points, waypoints, nil
}

func (handlers authHandlers) routeForReference(ctx context.Context, user *auth.User, rideID, routeRef string) (routelib.SavedRoute, error) {
	return handlers.routeService.ResolveReference(ctx, user.ID, rideID, routeRef, user.IsPlatformAdmin())
}

func (handlers authHandlers) editDrawnRoutePage(response http.ResponseWriter, request *http.Request) {
	user := handlers.currentUser(request)
	if user == nil {
		http.Redirect(response, request, "/login", http.StatusSeeOther)
		return
	}
	rideRef := chi.URLParam(request, "rideID")
	ride, err := handlers.rideService.GetForUser(request.Context(), user.ID, rideRef, user.IsPlatformAdmin())
	if err != nil {
		handlers.notFound(response, request)
		return
	}
	routeRef := chi.URLParam(request, "routeID")
	route, err := handlers.routeForReference(request.Context(), user, ride.ID, routeRef)
	if err != nil || route.SourceType != "drawn" {
		handlers.notFound(response, request)
		return
	}
	if rideRef != ride.Slug || routeRef != route.URLSlug() {
		http.Redirect(response, request, "/manage/rides/"+ride.Slug+"/routes/"+route.URLSlug()+"/draw", http.StatusSeeOther)
		return
	}
	handlers.render(response, request, http.StatusOK, pages.RouteBuilder(ride.ID, ride.Slug, ride.Name, handlers.mapboxToken, handlers.geocodingPermanent, handlers.surfaceAnalyzer != nil, handlers.featureEnabled(request, featureflags.Route3DPreview), &route, ""))
}

func (handlers authHandlers) updateDrawnRoute(response http.ResponseWriter, request *http.Request) {
	user := handlers.currentUser(request)
	if user == nil {
		http.Redirect(response, request, "/login", http.StatusSeeOther)
		return
	}
	ride, rideErr := handlers.rideService.GetForUser(request.Context(), user.ID, chi.URLParam(request, "rideID"), user.IsPlatformAdmin())
	if rideErr != nil {
		handlers.notFound(response, request)
		return
	}
	route, routeErr := handlers.routeForReference(request.Context(), user, ride.ID, chi.URLParam(request, "routeID"))
	if routeErr != nil || route.SourceType != "drawn" {
		handlers.notFound(response, request)
		return
	}
	rideID, routeID := ride.ID, route.ID
	request.Body = http.MaxBytesReader(response, request.Body, maxRouteJSONBytes)
	if err := request.ParseForm(); err != nil {
		handlers.renderEditedRouteError(response, request, user, rideID, routeID, "The route is too large or incomplete.")
		return
	}

	revision, revisionErr := strconv.ParseInt(request.FormValue("revision"), 10, 64)
	if revisionErr != nil || revision < 1 {
		writeJSONError(response, http.StatusPreconditionRequired, "Reload this route in the current builder before saving.")
		return
	}
	points, waypoints, err := drawnRoutePoints(request)
	if err == nil {
		_, err = handlers.routeService.UpdateDrawn(request.Context(), user.ID, rideID, routeID, request.FormValue("name"),
			request.FormValue("ride_type"), points, waypoints, json.RawMessage(request.FormValue("annotations")), revision, user.IsPlatformAdmin())
	}
	if err != nil {
		handlers.renderEditedRouteError(response, request, user, rideID, routeID, "The route could not be updated. Check the route and try again.")
		return
	}
	http.Redirect(response, request, "/manage/rides/"+ride.Slug+"/routes", http.StatusSeeOther)
}

func (handlers authHandlers) renderEditedRouteError(response http.ResponseWriter, request *http.Request, user *auth.User, rideID, routeID, message string) {
	ride, rideErr := handlers.rideService.GetForUser(request.Context(), user.ID, rideID, user.IsPlatformAdmin())
	route, routeErr := handlers.routeService.GetForRide(request.Context(), user.ID, rideID, routeID, user.IsPlatformAdmin())
	if rideErr != nil || routeErr != nil {
		handlers.unavailable(response, request, "The route builder could not be loaded.")
		return
	}
	handlers.render(response, request, http.StatusUnprocessableEntity, pages.RouteBuilder(ride.ID, ride.Slug, ride.Name, handlers.mapboxToken, handlers.geocodingPermanent, handlers.surfaceAnalyzer != nil, handlers.featureEnabled(request, featureflags.Route3DPreview), &route, message))
}

func (handlers authHandlers) featureEnabled(request *http.Request, key featureflags.Key) bool {
	if handlers.flags == nil {
		return key == featureflags.RouteBuilder
	}
	subject := featureflags.Subject{Key: "anonymous", Anonymous: true}
	if user := handlers.currentUser(request); user != nil {
		subject = featureflags.Subject{Key: user.ID, Email: user.Email}
	}
	return handlers.flags.Enabled(request.Context(), key, subject)
}

func (handlers authHandlers) renderDrawnRouteError(response http.ResponseWriter, request *http.Request, user *auth.User, rideID, message string) {
	ride, err := handlers.rideService.GetForUser(request.Context(), user.ID, rideID, user.IsPlatformAdmin())
	if err != nil {
		handlers.unavailable(response, request, "The route builder could not be loaded.")
		return
	}
	handlers.render(response, request, http.StatusUnprocessableEntity, pages.RouteBuilder(ride.ID, ride.Slug, ride.Name, handlers.mapboxToken, handlers.geocodingPermanent, handlers.surfaceAnalyzer != nil, handlers.featureEnabled(request, featureflags.Route3DPreview), nil, message))
}

func writeJSONError(response http.ResponseWriter, status int, message string) {
	response.Header().Set("Cache-Control", "no-store")
	response.Header().Set("Content-Type", "application/json; charset=utf-8")
	response.WriteHeader(status)
	_ = json.NewEncoder(response).Encode(map[string]string{"error": message})
}

func (handlers authHandlers) attachRoute(response http.ResponseWriter, request *http.Request) {
	user := handlers.currentUser(request)
	if user == nil {
		http.Redirect(response, request, "/login", http.StatusSeeOther)
		return
	}
	rideID, dateID := chi.URLParam(request, "rideID"), chi.URLParam(request, "dateID")
	request.Body = http.MaxBytesReader(response, request.Body, maxFormBytes)
	if err := request.ParseForm(); err != nil {
		handlers.renderRideDateError(response, request, user, rideID, dateID, "Choose a route from this ride's library.")
		return
	}
	err := handlers.routeService.SetDateOptions(request.Context(), user.ID, rideID, dateID,
		request.FormValue("route_id"), request.Form["alternate_route_id"], user.IsPlatformAdmin())
	if errors.Is(err, routelib.ErrInvalidInput) {
		handlers.renderRideDateError(response, request, user, rideID, dateID, "Choose a route from this ride's library.")
		return
	}
	if errors.Is(err, routelib.ErrForbidden) {
		handlers.notFound(response, request)
		return
	}
	if err != nil {
		handlers.logError(request, "attach route to ride date", err)
		handlers.renderRideDateError(response, request, user, rideID, dateID, "The route could not be attached. Try again shortly.")
		return
	}
	http.Redirect(response, request, "/manage/rides/"+rideID+"/dates/"+dateID, http.StatusSeeOther)
}

func (handlers authHandlers) archiveRoutePage(response http.ResponseWriter, request *http.Request) {
	user := handlers.currentUser(request)
	if user == nil {
		http.Redirect(response, request, "/login", http.StatusSeeOther)
		return
	}
	rideID := chi.URLParam(request, "rideID")
	route, err := handlers.routeService.GetForRide(
		request.Context(), user.ID, rideID, chi.URLParam(request, "routeID"), user.IsPlatformAdmin(),
	)
	if errors.Is(err, routelib.ErrForbidden) {
		handlers.notFound(response, request)
		return
	}
	if err != nil {
		handlers.logError(request, "load route archive confirmation", err)
		handlers.unavailable(response, request, "The route could not be loaded.")
		return
	}
	handlers.render(response, request, http.StatusOK, pages.ArchiveRoute(route, ""))
}

func (handlers authHandlers) archiveRoute(response http.ResponseWriter, request *http.Request) {
	user := handlers.currentUser(request)
	if user == nil {
		http.Redirect(response, request, "/login", http.StatusSeeOther)
		return
	}
	rideID := chi.URLParam(request, "rideID")
	routeID := chi.URLParam(request, "routeID")
	err := handlers.routeService.Archive(request.Context(), user.ID, rideID, routeID, user.IsPlatformAdmin())
	if errors.Is(err, routelib.ErrForbidden) {
		handlers.notFound(response, request)
		return
	}
	if err != nil {
		handlers.logError(request, "archive route", err)
		route, loadErr := handlers.routeService.GetForRide(request.Context(), user.ID, rideID, routeID, user.IsPlatformAdmin())
		if loadErr != nil {
			handlers.unavailable(response, request, "The route could not be archived.")
			return
		}
		handlers.render(response, request, http.StatusServiceUnavailable, pages.ArchiveRoute(route, "The route could not be archived. Try again shortly."))
		return
	}
	http.Redirect(response, request, "/manage/rides/"+rideID+"/routes", http.StatusSeeOther)
}

func (handlers authHandlers) editRoutePage(response http.ResponseWriter, request *http.Request) {
	user := handlers.currentUser(request)
	if user == nil {
		http.Redirect(response, request, "/login", http.StatusSeeOther)
		return
	}
	ride, err := handlers.rideService.GetForUser(request.Context(), user.ID, chi.URLParam(request, "rideID"), user.IsPlatformAdmin())
	if err != nil {
		handlers.notFound(response, request)
		return
	}
	routeID := chi.URLParam(request, "routeID")
	route, err := handlers.routeService.GetForRide(request.Context(), user.ID, ride.ID, routeID, user.IsPlatformAdmin())
	if errors.Is(err, routelib.ErrForbidden) {
		handlers.notFound(response, request)
		return
	}
	if err != nil {
		handlers.logError(request, "load route settings", err)
		handlers.unavailable(response, request, "The route could not be loaded.")
		return
	}
	handlers.render(response, request, http.StatusOK, pages.EditRoute(route, ""))
}

func (handlers authHandlers) updateRoute(response http.ResponseWriter, request *http.Request) {
	user := handlers.currentUser(request)
	if user == nil {
		http.Redirect(response, request, "/login", http.StatusSeeOther)
		return
	}
	ride, err := handlers.rideService.GetForUser(request.Context(), user.ID, chi.URLParam(request, "rideID"), user.IsPlatformAdmin())
	if err != nil {
		handlers.notFound(response, request)
		return
	}
	rideID, routeID := ride.ID, chi.URLParam(request, "routeID")
	route, err := handlers.routeService.GetForRide(request.Context(), user.ID, rideID, routeID, user.IsPlatformAdmin())
	if errors.Is(err, routelib.ErrForbidden) {
		handlers.notFound(response, request)
		return
	}
	if err != nil {
		handlers.logError(request, "load route before update", err)
		handlers.unavailable(response, request, "The route could not be loaded.")
		return
	}
	if route.SourceType == "gpx" {
		request.Body = http.MaxBytesReader(response, request.Body, 10<<20)
		if err = request.ParseMultipartForm(10 << 20); err != nil {
			handlers.renderRouteEditError(response, request, user, rideID, routeID, "Choose a GPX file smaller than 10 MB.")
			return
		}
		file, header, fileErr := request.FormFile("gpx")
		if errors.Is(fileErr, http.ErrMissingFile) {
			_, err = handlers.routeService.Update(request.Context(), user.ID, rideID, routeID,
				request.FormValue("name"), request.FormValue("ride_type"), user.IsPlatformAdmin())
		} else if fileErr != nil {
			err = fileErr
		} else {
			defer file.Close()
			var data []byte
			data, err = io.ReadAll(io.LimitReader(file, (10<<20)+1))
			if err == nil && len(data) > 10<<20 {
				err = routelib.ErrInvalidInput
			}
			if err == nil {
				_, err = handlers.routeService.ReplaceGPX(request.Context(), user.ID, rideID, routeID,
					request.FormValue("name"), request.FormValue("ride_type"), header.Filename, data, user.IsPlatformAdmin())
			}
		}
	} else {
		request.Body = http.MaxBytesReader(response, request.Body, maxFormBytes)
		if err = request.ParseForm(); err == nil {
			_, err = handlers.routeService.Update(request.Context(), user.ID, rideID, routeID,
				request.FormValue("name"), request.FormValue("ride_type"), user.IsPlatformAdmin())
		}
	}
	if errors.Is(err, routelib.ErrInvalidInput) {
		handlers.renderRouteEditError(response, request, user, rideID, routeID, "Enter the route details and choose a valid GPX track.")
		return
	}
	if errors.Is(err, routelib.ErrInvalidGPX) {
		handlers.renderRouteEditError(response, request, user, rideID, routeID, "Choose a valid GPX track with at least two points.")
		return
	}
	if errors.Is(err, routelib.ErrForbidden) {
		handlers.notFound(response, request)
		return
	}
	if err != nil {
		handlers.logError(request, "update route", err)
		handlers.renderRouteEditError(response, request, user, rideID, routeID, "The route could not be saved. Try again shortly.")
		return
	}
	http.Redirect(response, request, "/manage/rides/"+ride.Slug+"/routes", http.StatusSeeOther)
}

func (handlers authHandlers) renderRouteEditError(response http.ResponseWriter, request *http.Request, user *auth.User, rideID, routeID, message string) {
	route, err := handlers.routeService.GetForRide(request.Context(), user.ID, rideID, routeID, user.IsPlatformAdmin())
	if errors.Is(err, routelib.ErrForbidden) {
		handlers.notFound(response, request)
		return
	}
	if err != nil {
		handlers.logError(request, "reload route settings", err)
		handlers.unavailable(response, request, "The route could not be loaded.")
		return
	}
	if request.Form != nil {
		route.Name = request.FormValue("name")
		route.RideType = request.FormValue("ride_type")
	}
	handlers.render(response, request, http.StatusUnprocessableEntity, pages.EditRoute(route, message))
}

func (handlers authHandlers) updateRideDate(response http.ResponseWriter, request *http.Request) {
	user := handlers.currentUser(request)
	if user == nil {
		http.Redirect(response, request, "/login", http.StatusSeeOther)
		return
	}
	rideID, dateID := chi.URLParam(request, "rideID"), chi.URLParam(request, "dateID")
	input, parseErr := handlers.rideDateInput(response, request)
	if parseErr != nil {
		handlers.renderRideDateError(response, request, user, rideID, dateID, "Enter a date, start time, and title.")
		return
	}
	input.MeetupLatitude, input.MeetupLongitude = handlers.meetingCoordinates(request.Context(), input.MeetupAddress, input.MeetupLatitude, input.MeetupLongitude)
	date, err := handlers.rideService.UpdateDate(request.Context(), user.ID, rideID, dateID, input, user.IsPlatformAdmin())
	if errors.Is(err, rides.ErrInvalidInput) {
		handlers.renderRideDateError(response, request, user, rideID, dateID, "Check the ride details and try again.")
		return
	}
	if errors.Is(err, rides.ErrForbidden) {
		handlers.notFound(response, request)
		return
	}
	if err != nil {
		handlers.logError(request, "update ride date", err)
		handlers.renderRideDateError(response, request, user, rideID, dateID, "The ride date could not be saved. Try again shortly.")
		return
	}
	http.Redirect(response, request, "/manage/rides/"+rideID+"/dates/"+date.ID, http.StatusSeeOther)
}

func (handlers authHandlers) archiveRideDatePage(response http.ResponseWriter, request *http.Request) {
	user := handlers.currentUser(request)
	if user == nil {
		http.Redirect(response, request, "/login", http.StatusSeeOther)
		return
	}
	rideID, dateID := chi.URLParam(request, "rideID"), chi.URLParam(request, "dateID")
	date, err := handlers.rideService.GetDate(request.Context(), user.ID, rideID, dateID, user.IsPlatformAdmin())
	if errors.Is(err, rides.ErrForbidden) {
		handlers.notFound(response, request)
		return
	}
	if err != nil {
		handlers.logError(request, "load ride date archive confirmation", err)
		handlers.unavailable(response, request, "The ride date could not be loaded.")
		return
	}
	handlers.render(response, request, http.StatusOK, pages.ArchiveRideDate(date, ""))
}

func (handlers authHandlers) archiveRideDate(response http.ResponseWriter, request *http.Request) {
	user := handlers.currentUser(request)
	if user == nil {
		http.Redirect(response, request, "/login", http.StatusSeeOther)
		return
	}
	rideID, dateID := chi.URLParam(request, "rideID"), chi.URLParam(request, "dateID")
	err := handlers.rideService.ArchiveDate(request.Context(), user.ID, rideID, dateID, user.IsPlatformAdmin())
	if errors.Is(err, rides.ErrForbidden) {
		handlers.notFound(response, request)
		return
	}
	if err != nil {
		handlers.logError(request, "archive ride date", err)
		date, loadErr := handlers.rideService.GetDate(request.Context(), user.ID, rideID, dateID, user.IsPlatformAdmin())
		if loadErr != nil {
			handlers.unavailable(response, request, "The ride date could not be archived.")
			return
		}
		handlers.render(response, request, http.StatusServiceUnavailable, pages.ArchiveRideDate(date, "The ride date could not be archived. Try again shortly."))
		return
	}
	http.Redirect(response, request, "/manage/rides/"+rideID+"/schedule", http.StatusSeeOther)
}

func (handlers authHandlers) rideDateInput(response http.ResponseWriter, request *http.Request) (rides.DateInput, error) {
	request.Body = http.MaxBytesReader(response, request.Body, maxFormBytes)
	if err := request.ParseForm(); err != nil {
		return rides.DateInput{}, err
	}
	return rideDateFormValues(request), nil
}

// Every editable detail is read here; leaving one out would silently reset it on save.
func rideDateFormValues(request *http.Request) rides.DateInput {
	return rides.DateInput{
		Date: request.FormValue("date"), Name: request.FormValue("name"), StartTime: request.FormValue("start_time"),
		Timezone: request.FormValue("timezone"), Status: request.FormValue("status"), MeetupName: request.FormValue("meetup_name"),
		MeetupAddress: request.FormValue("meetup_address"), Notes: request.FormValue("notes"),
		MeetupLatitude: formFloat(request, "meetup_latitude"), MeetupLongitude: formFloat(request, "meetup_longitude"),
		RideTypes: request.Form["ride_types"], DropPolicy: request.FormValue("drop_policy"),
		PaceKMH: formFloat(request, "pace_kmh"), DistanceKM: formFloat(request, "distance_km"), ElevationM: formInt(request, "elevation_m"),
	}
}

func (handlers authHandlers) renderRideDateError(response http.ResponseWriter, request *http.Request, user *auth.User, rideID, dateID, message string) {
	ride, rideErr := handlers.rideService.GetForUser(request.Context(), user.ID, rideID, user.IsPlatformAdmin())
	date, dateErr := handlers.rideService.GetDate(request.Context(), user.ID, rideID, dateID, user.IsPlatformAdmin())
	if rideErr != nil || dateErr != nil {
		handlers.unavailable(response, request, "The ride date could not be loaded.")
		return
	}
	routes, routeErr := handlers.routeService.ListForRide(request.Context(), user.ID, rideID, user.IsPlatformAdmin())
	if routeErr != nil {
		handlers.unavailable(response, request, "Routes could not be loaded.")
		return
	}
	alternateRouteIDs, optionErr := handlers.routeService.DateOptionIDs(request.Context(), user.ID, rideID, dateID, user.IsPlatformAdmin())
	if optionErr != nil {
		handlers.unavailable(response, request, "Route options could not be loaded.")
		return
	}
	// Validation should leave the organizer's edits in place, including fields inside disclosures.
	if request.PostForm != nil {
		input := rideDateFormValues(request)
		if parsed, err := time.Parse(time.DateOnly, input.Date); err == nil {
			date.Date = parsed
		}
		date.Name, date.StartTime, date.Timezone, date.Status = input.Name, input.StartTime, input.Timezone, input.Status
		date.MeetupName, date.MeetupAddress, date.Notes = input.MeetupName, input.MeetupAddress, input.Notes
		date.MeetupLatitude, date.MeetupLongitude = input.MeetupLatitude, input.MeetupLongitude
		date.RideTypes, date.DropPolicy = input.RideTypes, input.DropPolicy
		date.PaceKMH, date.DistanceKM, date.ElevationM = input.PaceKMH, input.DistanceKM, input.ElevationM
	}
	handlers.render(response, request, http.StatusUnprocessableEntity, pages.RideDateEditor(ride.Name, date, routes, alternateRouteIDs, handlers.meetupSearchToken(), message))
}

func (handlers authHandlers) inviteRideManager(response http.ResponseWriter, request *http.Request) {
	handlers.changeRideAccess(response, request, func(user *auth.User, rideID string) error {
		request.Body = http.MaxBytesReader(response, request.Body, maxFormBytes)
		if err := request.ParseForm(); err != nil {
			return rides.ErrInvalidInput
		}
		return handlers.rideService.InviteManager(request.Context(), user.ID, rideID, request.FormValue("email"), user.IsPlatformAdmin())
	})
}

func (handlers authHandlers) removeRideManager(response http.ResponseWriter, request *http.Request) {
	handlers.changeRideAccess(response, request, func(user *auth.User, rideID string) error {
		return handlers.rideService.RemoveManager(request.Context(), user.ID, rideID, chi.URLParam(request, "managerID"), user.IsPlatformAdmin())
	})
}

func (handlers authHandlers) cancelRideInvite(response http.ResponseWriter, request *http.Request) {
	handlers.changeRideAccess(response, request, func(user *auth.User, rideID string) error {
		return handlers.rideService.CancelInvite(request.Context(), user.ID, rideID, chi.URLParam(request, "inviteID"), user.IsPlatformAdmin())
	})
}

func (handlers authHandlers) changeRideAccess(response http.ResponseWriter, request *http.Request, change func(*auth.User, string) error) {
	user := handlers.currentUser(request)
	if user == nil {
		http.Redirect(response, request, "/login", http.StatusSeeOther)
		return
	}
	rideID := chi.URLParam(request, "rideID")
	err := change(user, rideID)
	if errors.Is(err, rides.ErrInvalidInput) {
		handlers.renderConsoleError(response, request, user, rideID, "organizers", "Enter a valid email address. The ride owner is already an organizer.")
		return
	}
	if errors.Is(err, rides.ErrForbidden) {
		handlers.notFound(response, request)
		return
	}
	if err != nil {
		handlers.logError(request, "change ride access", err)
		handlers.renderConsoleError(response, request, user, rideID, "organizers", "Ride access could not be changed. Try again shortly.")
		return
	}
	http.Redirect(response, request, "/manage/rides/"+rideID+"/organizers", http.StatusSeeOther)
}

func (handlers authHandlers) renderManageError(response http.ResponseWriter, request *http.Request, user *auth.User, message string) {
	managedRides, err := handlers.rideService.ListForUser(request.Context(), user.ID, user.IsPlatformAdmin())
	if err != nil {
		handlers.logError(request, "reload managed rides", err)
	}
	handlers.render(response, request, http.StatusUnprocessableEntity, pages.Manage(user.Email, managedRides, true, message))
}

func (handlers authHandlers) logout(response http.ResponseWriter, request *http.Request) {
	cookie, err := request.Cookie(sessionCookieName)
	if err == nil {
		if revokeErr := handlers.service.RevokeToken(request.Context(), cookie.Value); revokeErr != nil {
			handlers.logError(request, "revoke session", revokeErr)
			handlers.unavailable(response, request, "Sign-out is temporarily unavailable.")
			return
		}
	}
	http.SetCookie(response, &http.Cookie{
		Name:     sessionCookieName,
		Value:    "",
		Path:     "/",
		MaxAge:   -1,
		Expires:  time.Unix(1, 0),
		HttpOnly: true,
		Secure:   handlers.secureCookies,
		SameSite: http.SameSiteLaxMode,
	})
	http.Redirect(response, request, "/", http.StatusSeeOther)
}

func (handlers authHandlers) loadUser(next http.Handler) http.Handler {
	return http.HandlerFunc(func(response http.ResponseWriter, request *http.Request) {
		cookie, err := request.Cookie(sessionCookieName)
		if err != nil {
			next.ServeHTTP(response, request)
			return
		}
		user, err := handlers.service.UserForToken(request.Context(), cookie.Value)
		if err != nil {
			if !errors.Is(err, auth.ErrInvalidSession) {
				handlers.logError(request, "load session", err)
			}
			next.ServeHTTP(response, request)
			return
		}
		ctx := context.WithValue(request.Context(), userContextKey{}, user)
		ctx = pages.WithViewer(ctx)
		next.ServeHTTP(response, request.WithContext(ctx))
	})
}

func (handlers authHandlers) currentUser(request *http.Request) *auth.User {
	user, ok := request.Context().Value(userContextKey{}).(auth.User)
	if !ok || user.ID == "" {
		return nil
	}
	return &user
}

func (handlers authHandlers) render(response http.ResponseWriter, request *http.Request, status int, component templ.Component) {
	response.Header().Set("Cache-Control", "no-store")
	handlers.renderComponent(response, request, status, component)
}

func (handlers authHandlers) renderPublic(response http.ResponseWriter, request *http.Request, status int, component templ.Component) {
	response.Header().Set("Cache-Control", "public, max-age=30, s-maxage=300, stale-while-revalidate=60")
	handlers.renderComponent(response, request, status, component)
}

func (handlers authHandlers) renderComponent(response http.ResponseWriter, request *http.Request, status int, component templ.Component) {
	response.Header().Set("Content-Type", "text/html; charset=utf-8")
	response.WriteHeader(status)
	if err := component.Render(request.Context(), response); err != nil {
		handlers.logError(request, "render page", err)
	}
}

func (handlers authHandlers) logError(request *http.Request, message string, err error) {
	attributes := []any{"error", err, "request_id", middleware.GetReqID(request.Context())}
	if traceID := trace.SpanFromContext(request.Context()).SpanContext().TraceID(); traceID.IsValid() {
		attributes = append(attributes, "trace_id", traceID.String())
	}
	handlers.logger.Error(message, attributes...)
}
