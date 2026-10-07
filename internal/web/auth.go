package web

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net/http"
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
	service       *auth.Service
	rideService   *rides.Service
	routeService  *routelib.Service
	places        *places.Service
	mapSettings   *mapsettings.Service
	flags         *featureflags.Service
	rateLimits    *ratelimit.Service
	metrics       observability.Metrics
	mapboxToken   string
	logger        *slog.Logger
	secureCookies bool
	sessionTTL    time.Duration
	trustProxy    bool
	devAuthBypass bool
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
	managedRides, err := handlers.rideService.ListForUser(request.Context(), user.ID)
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
	if err != nil {
		handlers.logError(request, "create ride", err)
		handlers.renderManageError(response, request, user, "The ride could not be created. Try again shortly.")
		return
	}
	http.Redirect(response, request, "/manage/rides/"+ride.ID, http.StatusSeeOther)
}

func (handlers authHandlers) managedRidePage(response http.ResponseWriter, request *http.Request) {
	user := handlers.currentUser(request)
	if user == nil {
		http.Redirect(response, request, "/login", http.StatusSeeOther)
		return
	}
	ride, err := handlers.rideService.GetForUser(
		request.Context(), user.ID, chi.URLParam(request, "rideID"), user.PlatformRole == "admin",
	)
	if errors.Is(err, rides.ErrForbidden) {
		handlers.notFound(response, request)
		return
	}
	if err != nil {
		handlers.logError(request, "load managed ride", err)
		handlers.unavailable(response, request, "The ride could not be loaded.")
		return
	}
	summary := pages.Summary{
		ID: ride.ID, Name: ride.Name, Slug: ride.Slug, City: ride.City,
		Description: ride.Description, Visibility: string(ride.Visibility), Published: ride.Published, Owner: ride.Owner,
	}
	dates, datesErr := handlers.rideService.ListDates(request.Context(), user.ID, ride.ID, user.PlatformRole == "admin")
	if datesErr != nil {
		handlers.logError(request, "load ride dates", datesErr)
		handlers.unavailable(response, request, "Ride dates could not be loaded.")
		return
	}
	summary.Dates = dates
	routes, routesErr := handlers.routeService.ListForRide(request.Context(), user.ID, ride.ID, user.PlatformRole == "admin")
	if routesErr != nil {
		handlers.logError(request, "load route library", routesErr)
		handlers.unavailable(response, request, "Routes could not be loaded.")
		return
	}
	summary.Routes = routes
	summary.RouteBuilderEnabled = handlers.featureEnabled(request, featureflags.RouteBuilder)
	if ride.Owner || user.PlatformRole == "admin" {
		access, accessErr := handlers.rideService.AccessForUser(request.Context(), user.ID, ride.ID, user.PlatformRole == "admin")
		if accessErr != nil {
			handlers.logError(request, "load ride access", accessErr)
			handlers.unavailable(response, request, "Ride access could not be loaded.")
			return
		}
		summary.Access = &access
	}
	handlers.render(response, request, http.StatusOK, pages.ManagedRide(summary, ""))
}

func (handlers authHandlers) editRidePage(response http.ResponseWriter, request *http.Request) {
	user := handlers.currentUser(request)
	if user == nil {
		http.Redirect(response, request, "/login", http.StatusSeeOther)
		return
	}
	ride, err := handlers.rideService.GetForUser(
		request.Context(), user.ID, chi.URLParam(request, "rideID"), user.PlatformRole == "admin",
	)
	if errors.Is(err, rides.ErrForbidden) {
		handlers.notFound(response, request)
		return
	}
	if err != nil {
		handlers.logError(request, "load ride settings", err)
		handlers.unavailable(response, request, "The ride could not be loaded.")
		return
	}
	handlers.render(response, request, http.StatusOK, pages.EditRide(ride, ride.Owner || user.PlatformRole == "admin", ""))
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
	_, err := handlers.rideService.Update(request.Context(), user.ID, rideID, input, user.PlatformRole == "admin")
	if errors.Is(err, rides.ErrInvalidInput) {
		handlers.renderRideEditError(response, request, rideID, "Enter a ride name and check the field limits.")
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
	ride, err := handlers.rideService.GetForUser(request.Context(), user.ID, rideID, user.PlatformRole == "admin")
	if errors.Is(err, rides.ErrForbidden) {
		handlers.notFound(response, request)
		return
	}
	if err != nil {
		handlers.logError(request, "reload ride settings", err)
		handlers.unavailable(response, request, "The ride could not be loaded.")
		return
	}
	if request.Form != nil {
		ride.Name = request.FormValue("name")
		ride.City = request.FormValue("city")
		ride.Description = request.FormValue("description")
		ride.Visibility = rides.Visibility(request.FormValue("visibility"))
	}
	handlers.render(response, request, http.StatusUnprocessableEntity, pages.EditRide(ride, ride.Owner || user.PlatformRole == "admin", message))
}

func (handlers authHandlers) archiveRidePage(response http.ResponseWriter, request *http.Request) {
	user := handlers.currentUser(request)
	if user == nil {
		http.Redirect(response, request, "/login", http.StatusSeeOther)
		return
	}
	ride, err := handlers.rideService.GetForUser(
		request.Context(), user.ID, chi.URLParam(request, "rideID"), user.PlatformRole == "admin",
	)
	if errors.Is(err, rides.ErrForbidden) || (err == nil && !ride.Owner && user.PlatformRole != "admin") {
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
	err := handlers.rideService.Archive(request.Context(), user.ID, rideID, user.PlatformRole == "admin")
	if errors.Is(err, rides.ErrForbidden) {
		handlers.notFound(response, request)
		return
	}
	if err != nil {
		handlers.logError(request, "archive ride", err)
		ride, loadErr := handlers.rideService.GetForUser(request.Context(), user.ID, rideID, user.PlatformRole == "admin")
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
		handlers.renderManagedRideError(response, request, user, rideID, "Enter a date, start time, and title.")
		return
	}
	date, err := handlers.rideService.CreateDate(request.Context(), user.ID, rideID, input, user.PlatformRole == "admin")
	if errors.Is(err, rides.ErrInvalidInput) {
		handlers.renderManagedRideError(response, request, user, rideID, "Enter a date, start time, and title.")
		return
	}
	if errors.Is(err, rides.ErrForbidden) {
		handlers.notFound(response, request)
		return
	}
	if err != nil {
		handlers.logError(request, "create ride date", err)
		handlers.renderManagedRideError(response, request, user, rideID, "The ride date could not be saved. Try again shortly.")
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
	rideID := chi.URLParam(request, "rideID")
	ride, err := handlers.rideService.GetForUser(request.Context(), user.ID, rideID, user.PlatformRole == "admin")
	if err != nil {
		handlers.notFound(response, request)
		return
	}
	date, err := handlers.rideService.GetDate(request.Context(), user.ID, rideID, chi.URLParam(request, "dateID"), user.PlatformRole == "admin")
	if err != nil {
		handlers.notFound(response, request)
		return
	}
	routes, err := handlers.routeService.ListForRide(request.Context(), user.ID, rideID, user.PlatformRole == "admin")
	if err != nil {
		handlers.logError(request, "load routes for ride date", err)
		handlers.unavailable(response, request, "Routes could not be loaded.")
		return
	}
	handlers.render(response, request, http.StatusOK, pages.RideDateEditor(ride.Name, date, routes, ""))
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
		handlers.renderManagedRideError(response, request, user, rideID, "Choose a GPX file smaller than 10 MB.")
		return
	}
	file, header, err := request.FormFile("gpx")
	if err != nil {
		handlers.renderManagedRideError(response, request, user, rideID, "Choose a GPX file to upload.")
		return
	}
	defer file.Close()
	data, err := io.ReadAll(io.LimitReader(file, (10<<20)+1))
	if err != nil || len(data) > 10<<20 {
		handlers.renderManagedRideError(response, request, user, rideID, "The GPX file could not be read.")
		return
	}
	_, err = handlers.routeService.UploadGPX(request.Context(), user.ID, rideID, request.FormValue("name"),
		request.FormValue("ride_type"), header.Filename, data, user.PlatformRole == "admin")
	if errors.Is(err, routelib.ErrInvalidInput) || errors.Is(err, routelib.ErrInvalidGPX) {
		handlers.renderManagedRideError(response, request, user, rideID, "Enter a route name, choose a ride type, and upload a valid GPX track.")
		return
	}
	if errors.Is(err, routelib.ErrForbidden) {
		handlers.notFound(response, request)
		return
	}
	if err != nil {
		handlers.logError(request, "upload GPX route", err)
		handlers.renderManagedRideError(response, request, user, rideID, "The route could not be saved. Try again shortly.")
		return
	}
	http.Redirect(response, request, "/manage/rides/"+rideID, http.StatusSeeOther)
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
	rideID := chi.URLParam(request, "rideID")
	ride, err := handlers.rideService.GetForUser(request.Context(), user.ID, rideID, user.PlatformRole == "admin")
	if errors.Is(err, rides.ErrForbidden) {
		handlers.notFound(response, request)
		return
	}
	if err != nil {
		handlers.logError(request, "load ride for route builder", err)
		handlers.unavailable(response, request, "The route builder could not be loaded.")
		return
	}
	handlers.render(response, request, http.StatusOK, pages.RouteBuilder(ride.ID, ride.Name, handlers.mapboxToken, ""))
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
	if _, err := handlers.rideService.GetForUser(request.Context(), user.ID, rideID, user.PlatformRole == "admin"); err != nil {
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
		writeJSONError(response, http.StatusUnprocessableEntity, "Add between two and fifty valid stops.")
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
	rideID := chi.URLParam(request, "rideID")
	request.Body = http.MaxBytesReader(response, request.Body, maxRouteJSONBytes)
	if err := request.ParseForm(); err != nil {
		handlers.renderDrawnRouteError(response, request, user, rideID, "The route is too large or incomplete.")
		return
	}
	var points []routelib.Point
	if err := json.Unmarshal([]byte(request.FormValue("points")), &points); err != nil {
		handlers.renderDrawnRouteError(response, request, user, rideID, "Draw a route before saving it.")
		return
	}
	_, err := handlers.routeService.SaveDrawn(request.Context(), user.ID, rideID, request.FormValue("name"),
		request.FormValue("ride_type"), points, user.PlatformRole == "admin")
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
	http.Redirect(response, request, "/manage/rides/"+rideID, http.StatusSeeOther)
}

func (handlers authHandlers) featureEnabled(request *http.Request, key featureflags.Key) bool {
	if handlers.flags == nil {
		return true
	}
	subject := featureflags.Subject{Key: "anonymous", Anonymous: true}
	if user := handlers.currentUser(request); user != nil {
		subject = featureflags.Subject{Key: user.ID}
	}
	return handlers.flags.Enabled(request.Context(), key, subject)
}

func (handlers authHandlers) renderDrawnRouteError(response http.ResponseWriter, request *http.Request, user *auth.User, rideID, message string) {
	ride, err := handlers.rideService.GetForUser(request.Context(), user.ID, rideID, user.PlatformRole == "admin")
	if err != nil {
		handlers.unavailable(response, request, "The route builder could not be loaded.")
		return
	}
	handlers.render(response, request, http.StatusUnprocessableEntity, pages.RouteBuilder(ride.ID, ride.Name, handlers.mapboxToken, message))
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
	err := handlers.routeService.AttachToDate(request.Context(), user.ID, rideID, dateID,
		request.FormValue("route_id"), user.PlatformRole == "admin")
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
		request.Context(), user.ID, rideID, chi.URLParam(request, "routeID"), user.PlatformRole == "admin",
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
	err := handlers.routeService.Archive(request.Context(), user.ID, rideID, routeID, user.PlatformRole == "admin")
	if errors.Is(err, routelib.ErrForbidden) {
		handlers.notFound(response, request)
		return
	}
	if err != nil {
		handlers.logError(request, "archive route", err)
		route, loadErr := handlers.routeService.GetForRide(request.Context(), user.ID, rideID, routeID, user.PlatformRole == "admin")
		if loadErr != nil {
			handlers.unavailable(response, request, "The route could not be archived.")
			return
		}
		handlers.render(response, request, http.StatusServiceUnavailable, pages.ArchiveRoute(route, "The route could not be archived. Try again shortly."))
		return
	}
	http.Redirect(response, request, "/manage/rides/"+rideID, http.StatusSeeOther)
}

func (handlers authHandlers) editRoutePage(response http.ResponseWriter, request *http.Request) {
	user := handlers.currentUser(request)
	if user == nil {
		http.Redirect(response, request, "/login", http.StatusSeeOther)
		return
	}
	rideID, routeID := chi.URLParam(request, "rideID"), chi.URLParam(request, "routeID")
	route, err := handlers.routeService.GetForRide(request.Context(), user.ID, rideID, routeID, user.PlatformRole == "admin")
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
	rideID, routeID := chi.URLParam(request, "rideID"), chi.URLParam(request, "routeID")
	request.Body = http.MaxBytesReader(response, request.Body, maxFormBytes)
	if err := request.ParseForm(); err != nil {
		handlers.renderRouteEditError(response, request, user, rideID, routeID, "Check the route details and try again.")
		return
	}
	_, err := handlers.routeService.Update(request.Context(), user.ID, rideID, routeID,
		request.FormValue("name"), request.FormValue("ride_type"), user.PlatformRole == "admin")
	if errors.Is(err, routelib.ErrInvalidInput) {
		handlers.renderRouteEditError(response, request, user, rideID, routeID, "Enter a route name and choose what it is best for.")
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
	http.Redirect(response, request, "/manage/rides/"+rideID, http.StatusSeeOther)
}

func (handlers authHandlers) renderRouteEditError(response http.ResponseWriter, request *http.Request, user *auth.User, rideID, routeID, message string) {
	route, err := handlers.routeService.GetForRide(request.Context(), user.ID, rideID, routeID, user.PlatformRole == "admin")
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
	date, err := handlers.rideService.UpdateDate(request.Context(), user.ID, rideID, dateID, input, user.PlatformRole == "admin")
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
	date, err := handlers.rideService.GetDate(request.Context(), user.ID, rideID, dateID, user.PlatformRole == "admin")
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
	err := handlers.rideService.ArchiveDate(request.Context(), user.ID, rideID, dateID, user.PlatformRole == "admin")
	if errors.Is(err, rides.ErrForbidden) {
		handlers.notFound(response, request)
		return
	}
	if err != nil {
		handlers.logError(request, "archive ride date", err)
		date, loadErr := handlers.rideService.GetDate(request.Context(), user.ID, rideID, dateID, user.PlatformRole == "admin")
		if loadErr != nil {
			handlers.unavailable(response, request, "The ride date could not be archived.")
			return
		}
		handlers.render(response, request, http.StatusServiceUnavailable, pages.ArchiveRideDate(date, "The ride date could not be archived. Try again shortly."))
		return
	}
	http.Redirect(response, request, "/manage/rides/"+rideID, http.StatusSeeOther)
}

func (handlers authHandlers) rideDateInput(response http.ResponseWriter, request *http.Request) (rides.DateInput, error) {
	request.Body = http.MaxBytesReader(response, request.Body, maxFormBytes)
	if err := request.ParseForm(); err != nil {
		return rides.DateInput{}, err
	}
	return rides.DateInput{
		Date: request.FormValue("date"), Name: request.FormValue("name"), StartTime: request.FormValue("start_time"),
		Timezone: request.FormValue("timezone"), Status: request.FormValue("status"), MeetupName: request.FormValue("meetup_name"),
		MeetupAddress: request.FormValue("meetup_address"), Notes: request.FormValue("notes"),
	}, nil
}

func (handlers authHandlers) renderRideDateError(response http.ResponseWriter, request *http.Request, user *auth.User, rideID, dateID, message string) {
	ride, rideErr := handlers.rideService.GetForUser(request.Context(), user.ID, rideID, user.PlatformRole == "admin")
	date, dateErr := handlers.rideService.GetDate(request.Context(), user.ID, rideID, dateID, user.PlatformRole == "admin")
	if rideErr != nil || dateErr != nil {
		handlers.unavailable(response, request, "The ride date could not be loaded.")
		return
	}
	routes, routeErr := handlers.routeService.ListForRide(request.Context(), user.ID, rideID, user.PlatformRole == "admin")
	if routeErr != nil {
		handlers.unavailable(response, request, "Routes could not be loaded.")
		return
	}
	handlers.render(response, request, http.StatusUnprocessableEntity, pages.RideDateEditor(ride.Name, date, routes, message))
}

func (handlers authHandlers) inviteRideManager(response http.ResponseWriter, request *http.Request) {
	handlers.changeRideAccess(response, request, func(user *auth.User, rideID string) error {
		request.Body = http.MaxBytesReader(response, request.Body, maxFormBytes)
		if err := request.ParseForm(); err != nil {
			return rides.ErrInvalidInput
		}
		return handlers.rideService.InviteManager(request.Context(), user.ID, rideID, request.FormValue("email"), user.PlatformRole == "admin")
	})
}

func (handlers authHandlers) removeRideManager(response http.ResponseWriter, request *http.Request) {
	handlers.changeRideAccess(response, request, func(user *auth.User, rideID string) error {
		return handlers.rideService.RemoveManager(request.Context(), user.ID, rideID, chi.URLParam(request, "managerID"), user.PlatformRole == "admin")
	})
}

func (handlers authHandlers) cancelRideInvite(response http.ResponseWriter, request *http.Request) {
	handlers.changeRideAccess(response, request, func(user *auth.User, rideID string) error {
		return handlers.rideService.CancelInvite(request.Context(), user.ID, rideID, chi.URLParam(request, "inviteID"), user.PlatformRole == "admin")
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
		handlers.renderManagedRideError(response, request, user, rideID, "Enter a valid email address. The ride owner cannot be added as a manager.")
		return
	}
	if errors.Is(err, rides.ErrForbidden) {
		handlers.notFound(response, request)
		return
	}
	if err != nil {
		handlers.logError(request, "change ride access", err)
		handlers.renderManagedRideError(response, request, user, rideID, "Ride access could not be changed. Try again shortly.")
		return
	}
	http.Redirect(response, request, "/manage/rides/"+rideID, http.StatusSeeOther)
}

func (handlers authHandlers) renderManagedRideError(response http.ResponseWriter, request *http.Request, user *auth.User, rideID, message string) {
	ride, err := handlers.rideService.GetForUser(request.Context(), user.ID, rideID, user.PlatformRole == "admin")
	if err != nil {
		handlers.unavailable(response, request, "The ride could not be loaded.")
		return
	}
	access, err := handlers.rideService.AccessForUser(request.Context(), user.ID, ride.ID, user.PlatformRole == "admin")
	if err != nil {
		handlers.unavailable(response, request, "Ride access could not be loaded.")
		return
	}
	dates, datesErr := handlers.rideService.ListDates(request.Context(), user.ID, ride.ID, user.PlatformRole == "admin")
	if datesErr != nil {
		handlers.unavailable(response, request, "Ride dates could not be loaded.")
		return
	}
	routes, routesErr := handlers.routeService.ListForRide(request.Context(), user.ID, ride.ID, user.PlatformRole == "admin")
	if routesErr != nil {
		handlers.unavailable(response, request, "Routes could not be loaded.")
		return
	}
	handlers.render(response, request, http.StatusUnprocessableEntity, pages.ManagedRide(pages.Summary{
		ID: ride.ID, Name: ride.Name, Slug: ride.Slug, City: ride.City, Description: ride.Description,
		Visibility: string(ride.Visibility), Published: ride.Published, Owner: ride.Owner, Access: &access, Dates: dates,
		Routes: routes,
	}, message))
}

func (handlers authHandlers) renderManageError(response http.ResponseWriter, request *http.Request, user *auth.User, message string) {
	managedRides, err := handlers.rideService.ListForUser(request.Context(), user.ID)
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
