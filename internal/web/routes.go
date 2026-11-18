package web

import (
	"encoding/json"
	"errors"
	"mime"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/munyac98/retki-go/internal/ratelimit"
	routelib "github.com/munyac98/retki-go/internal/routes"
	"github.com/munyac98/retki-go/internal/web/pages"
)

var guestRouteCreatePolicy = ratelimit.Policy{Rate: 10, Burst: 3, Period: time.Hour}

var surfacePolicy = ratelimit.Policy{Rate: 6, Burst: 2, Period: time.Minute}

func loginURL(next string) string { return "/login?next=" + url.QueryEscape(next) }

// routeIDParam returns the route UUID from the path (with an optional suffix
// such as ".gpx" removed) or "" when it is not a UUID, so malformed links 404
// without reaching the database.
func routeIDParam(request *http.Request, suffix string) string {
	raw := strings.TrimSuffix(chi.URLParam(request, "routeID"), suffix)
	if _, err := uuid.Parse(raw); err != nil || len(raw) != 36 {
		return ""
	}
	return strings.ToLower(raw)
}

func (handlers authHandlers) builderView(request *http.Request, route *routelib.SavedRoute) pages.BuilderView {
	return pages.BuilderView{
		CanonicalURL:       handlers.publicBaseURL + "/",
		MapboxToken:        handlers.mapboxToken,
		GeocodingPermanent: handlers.geocodingPermanent,
		SurfaceAvailable:   handlers.features.Surfaces && handlers.surfaceAnalyzer != nil,
		Preview3D:          handlers.route3DPreviewEnabled,
		Features:           handlers.features,
		SignedIn:           handlers.currentUser(request) != nil,
		Route:              route,
	}
}

// builderPage is the anonymous-friendly home page: a new route.
func (handlers authHandlers) builderPage(response http.ResponseWriter, request *http.Request) {
	if handlers.currentUser(request) == nil {
		if _, err := handlers.ensureGuestCookie(response, request); err != nil {
			handlers.logError(request, "create guest route cookie", err)
			handlers.unavailable(response, request, "The route builder could not be opened. Try again.")
			return
		}
	}
	handlers.render(response, request, http.StatusOK, pages.RouteBuilder(handlers.builderView(request, nil)))
}

// routePage serves /routes/{id} (owner builder) and /routes/{id}.gpx (owner download).
func (handlers authHandlers) routePage(response http.ResponseWriter, request *http.Request) {
	gpx := strings.HasSuffix(chi.URLParam(request, "routeID"), ".gpx")
	_, userID, access := handlers.routeAccess(request)
	if !access {
		http.Redirect(response, request, loginURL(request.URL.RequestURI()), http.StatusSeeOther)
		return
	}
	if handlers.currentUser(request) == nil && !handlers.limitRouteRequest(response, request, "route:guest-read", publicReadPolicy) {
		return
	}
	if gpx && !handlers.limitRouteRequest(response, request, "route:download", downloadPolicy) {
		return
	}
	route, ok := handlers.ownedRoute(response, request, userID, map[bool]string{true: ".gpx", false: ""}[gpx])
	if !ok {
		return
	}
	if gpx {
		handlers.writeGPX(response, request, route, "private, no-store")
		return
	}
	handlers.render(response, request, http.StatusOK, pages.RouteBuilder(handlers.builderView(request, &route)))
}

func (handlers authHandlers) ownedRoute(response http.ResponseWriter, request *http.Request, userID, suffix string) (routelib.SavedRoute, bool) {
	routeID := routeIDParam(request, suffix)
	if routeID == "" {
		handlers.notFound(response, request)
		return routelib.SavedRoute{}, false
	}
	service, _, _ := handlers.routeAccess(request)
	route, err := service.Get(request.Context(), userID, routeID)
	if errors.Is(err, routelib.ErrForbidden) || errors.Is(err, routelib.ErrInvalidInput) {
		handlers.notFound(response, request)
		return routelib.SavedRoute{}, false
	}
	if err != nil {
		handlers.logError(request, "load route", err)
		handlers.unavailable(response, request, "The route could not be loaded.")
		return routelib.SavedRoute{}, false
	}
	return route, true
}

func (handlers authHandlers) writeGPX(response http.ResponseWriter, request *http.Request, route routelib.SavedRoute, cacheControl string) {
	route, data, err := routelib.GPX(route, request.URL.Query().Get("variant"))
	if err != nil {
		if errors.Is(err, routelib.ErrInvalidInput) || errors.Is(err, routelib.ErrUnsupported) || errors.Is(err, routelib.ErrForbidden) {
			handlers.notFound(response, request)
			return
		}
		handlers.logError(request, "encode GPX route", err)
		handlers.unavailable(response, request, "The route could not be downloaded.")
		return
	}
	response.Header().Set("Content-Type", "application/gpx+xml")
	response.Header().Set("Content-Disposition", mime.FormatMediaType("attachment", map[string]string{"filename": route.Name + ".gpx"}))
	response.Header().Set("Cache-Control", cacheControl)
	response.WriteHeader(http.StatusOK)
	if _, err := response.Write(data); err != nil {
		handlers.logError(request, "write GPX route", err)
	}
}

func (handlers authHandlers) libraryPage(response http.ResponseWriter, request *http.Request) {
	if handlers.currentUser(request) == nil && !handlers.limitRouteRequest(response, request, "route:guest-library", publicReadPolicy) {
		return
	}
	service, userID, access := handlers.routeAccess(request)
	if !access {
		http.Redirect(response, request, loginURL("/routes"), http.StatusSeeOther)
		return
	}
	values := request.URL.Query()
	number := func(name string) int { value, _ := strconv.Atoi(values.Get(name)); return value }
	query := (routelib.LibraryQuery{
		Search: values.Get("q"), Activity: values.Get("activity"), Sort: values.Get("sort"),
		MinKM: number("min_km"), MaxKM: number("max_km"), Page: number("page"),
	}).Normalize()
	page, err := service.ListLibrary(request.Context(), userID, query)
	if err != nil {
		handlers.logError(request, "list route library", err)
		page.Query = query
		handlers.render(response, request, http.StatusServiceUnavailable, pages.Library(page, "Your routes could not be loaded. Try again shortly."))
		return
	}
	handlers.render(response, request, http.StatusOK, pages.Library(page, ""))
}

func (handlers authHandlers) deleteRoutePage(response http.ResponseWriter, request *http.Request) {
	_, userID, access := handlers.routeAccess(request)
	if !access {
		http.Redirect(response, request, loginURL("/routes"), http.StatusSeeOther)
		return
	}
	if route, ok := handlers.ownedRoute(response, request, userID, ""); ok {
		handlers.render(response, request, http.StatusOK, pages.ArchiveRoute(route, ""))
	}
}

func (handlers authHandlers) deleteRoute(response http.ResponseWriter, request *http.Request) {
	service, userID, access := handlers.routeAccess(request)
	if !access {
		http.Redirect(response, request, loginURL("/routes"), http.StatusSeeOther)
		return
	}
	route, ok := handlers.ownedRoute(response, request, userID, "")
	if !ok {
		return
	}
	err := service.Archive(request.Context(), userID, route.ID)
	if errors.Is(err, routelib.ErrForbidden) {
		handlers.notFound(response, request)
		return
	}
	if err != nil {
		handlers.logError(request, "delete route", err)
		handlers.render(response, request, http.StatusServiceUnavailable, pages.ArchiveRoute(route, "The route could not be deleted. Try again shortly."))
		return
	}
	handlers.redirectSuccess(response, request, "/routes", "route-deleted")
}

// publishRouteForm handles the library's Publish/Unpublish buttons.
func (handlers authHandlers) publishRouteForm(response http.ResponseWriter, request *http.Request) {
	service, userID, access := handlers.routeAccess(request)
	if !access {
		http.Redirect(response, request, loginURL("/routes"), http.StatusSeeOther)
		return
	}
	request.Body = http.MaxBytesReader(response, request.Body, maxFormBytes)
	if err := request.ParseForm(); err != nil {
		handlers.badRequest(response, request, "This request isn't valid", "Reload your routes and try again.")
		return
	}
	routeID := routeIDParam(request, "")
	if routeID == "" {
		handlers.notFound(response, request)
		return
	}
	published := request.FormValue("published") == "1"
	_, err := service.SetPublished(request.Context(), userID, routeID, published)
	if errors.Is(err, routelib.ErrForbidden) {
		handlers.notFound(response, request)
		return
	}
	if err != nil {
		handlers.logError(request, "set route published", err)
		handlers.unavailable(response, request, "The route's public page could not be updated.")
		return
	}
	code := "route-unpublished"
	if published {
		code = "route-published"
	}
	handlers.redirectSuccess(response, request, "/routes", code)
}

// publicRoute serves /r/{slug} and /r/{slug}.gpx for published routes only.
func (handlers authHandlers) publicRoute(response http.ResponseWriter, request *http.Request) {
	slug := chi.URLParam(request, "slug")
	gpx := strings.HasSuffix(slug, ".gpx")
	scope, policy := "route:read", publicReadPolicy
	if gpx {
		scope, policy = "route:download", downloadPolicy
	}
	if !handlers.limitRouteRequest(response, request, scope, policy) {
		return
	}
	route, err := handlers.routeService.GetPublicBySlug(request.Context(), strings.TrimSuffix(slug, ".gpx"))
	if errors.Is(err, routelib.ErrForbidden) || errors.Is(err, routelib.ErrInvalidInput) {
		handlers.notFound(response, request)
		return
	}
	if err != nil {
		handlers.logError(request, "load public route", err)
		handlers.unavailable(response, request, "The route could not be loaded.")
		return
	}
	if gpx {
		handlers.writeGPX(response, request, route, "public, max-age=60")
		return
	}
	if variantID := request.URL.Query().Get("variant"); variantID != "" {
		if route, err = route.WithVariant(variantID); err != nil {
			handlers.notFound(response, request)
			return
		}
	}
	handlers.renderPublic(response, request, http.StatusOK, pages.PublicRoutePage(pages.PublicRouteView{
		CanonicalURL: publicRouteCanonical(handlers.publicBaseURL, route),
		Route:        route, MapboxToken: handlers.mapboxToken, Preview3D: handlers.route3DPreviewEnabled, Features: handlers.features,
	}))
}

// routingLimit scopes anonymous builder traffic to the client IP and signed-in
// traffic to the user, so shared networks don't starve accounts.
func (handlers authHandlers) routingLimit(request *http.Request, prefix string, policy ratelimit.Policy) limitCheck {
	if user := handlers.currentUser(request); user != nil {
		return limitCheck{scope: prefix + ":user", identifier: user.ID, policy: policy}
	}
	return limitCheck{scope: prefix + ":ip", identifier: handlers.clientIdentifier(request), policy: policy}
}

func (handlers authHandlers) snapRoute(response http.ResponseWriter, request *http.Request) {
	allowed, retryAfter, limitErr := handlers.allow(request, handlers.routingLimit(request, "routing", routingPolicy))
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
	case errors.Is(err, routelib.ErrUnsuitableRoad):
		writeJSONError(response, http.StatusUnprocessableEntity, "The available connection includes paths or restrictions unsuitable for Road routing. Choose another stop or review your route type.")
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
	writeJSON(response, http.StatusOK, route)
}

func (handlers authHandlers) analyzeSurface(response http.ResponseWriter, request *http.Request) {
	response.Header().Set("Cache-Control", "no-store")
	if !handlers.features.Surfaces || handlers.surfaceAnalyzer == nil {
		writeJSONError(response, http.StatusServiceUnavailable, "Surface analysis is not configured yet. You can still edit the route.")
		return
	}
	allowed, retryAfter, err := handlers.allow(request, handlers.routingLimit(request, "surface", surfacePolicy))
	if err != nil {
		writeJSONError(response, http.StatusServiceUnavailable, "Surface analysis is temporarily unavailable.")
		return
	}
	if !allowed {
		setRetryAfter(response, retryAfter)
		writeJSONError(response, http.StatusTooManyRequests, "Wait a moment before checking another route.")
		return
	}
	input, err := decodeJSONBody[struct {
		Points []routelib.Point `json:"points"`
	}](response, request, maxRouteJSONBytes)
	if err != nil {
		writeJSONError(response, http.StatusBadRequest, "Check the route points.")
		return
	}
	report, err := handlers.surfaceAnalyzer.Analyze(request.Context(), input.Points)
	switch {
	case errors.Is(err, routelib.ErrInvalidInput):
		writeJSONError(response, http.StatusUnprocessableEntity, "This route is too detailed for one surface check. Try a shorter route option.")
	case errors.Is(err, routelib.ErrNoRoute):
		writeJSONError(response, http.StatusUnprocessableEntity, "The map data could not be matched closely enough to this route. Its surfaces remain unknown.")
	case err != nil:
		writeJSONError(response, http.StatusServiceUnavailable, "Surface data could not be reached. Your route is unchanged; try again later.")
	default:
		writeJSON(response, http.StatusOK, report)
	}
}

// saveRoute creates (POST) or updates (PUT) a route document with its variants atomically.
func (handlers authHandlers) saveRoute(response http.ResponseWriter, request *http.Request) {
	response.Header().Set("Cache-Control", "no-store")
	service, userID, access := handlers.routeAccess(request)
	if !access {
		if request.Method != http.MethodPost {
			writeJSONError(response, http.StatusUnauthorized, "Open this route in the browser that saved it, or sign in to edit it.")
			return
		}
		hash, err := handlers.ensureGuestCookie(response, request)
		if err != nil {
			handlers.logError(request, "create guest route cookie", err)
			writeJSONError(response, http.StatusServiceUnavailable, "The route could not be saved. Try again.")
			return
		}
		service = handlers.routeService.ForGuest(hash)
	}
	if handlers.currentUser(request) == nil && request.Method == http.MethodPost && !handlers.limitRouteRequest(response, request, "route:guest-create", guestRouteCreatePolicy) {
		return
	}
	if !handlers.limitRouteRequest(response, request, "route:save", routeSavePolicy) {
		return
	}
	routeID := ""
	if request.Method == http.MethodPut {
		if routeID = routeIDParam(request, ""); routeID == "" {
			writeJSONError(response, http.StatusNotFound, "Route not found.")
			return
		}
	}
	input, err := decodeJSONBody[struct {
		Document    json.RawMessage `json:"document"`
		CreationKey string          `json:"creationKey"`
		Revision    int64           `json:"revision"`
		RideType    string          `json:"rideType"`
	}](response, request, routelib.MaxPresentationDocumentBytes+4096)
	if err != nil {
		writeJSONError(response, http.StatusBadRequest, "Check the route and try again.")
		return
	}
	projection, err := routelib.ProjectMapperDocument(input.Document, input.RideType)
	if err != nil {
		writeJSONError(response, http.StatusUnprocessableEntity, "Complete each route variant and repair any circuit ranges before saving.")
		return
	}
	var route routelib.SavedRoute
	status := http.StatusCreated
	if routeID != "" {
		if input.Revision < 1 {
			writeJSONError(response, http.StatusPreconditionRequired, "Reload this route before saving. Your local changes are still here.")
			return
		}
		route, err = service.UpdateDrawn(request.Context(), userID, routeID, projection.Name, projection.RideType, projection.Points, projection.Waypoints, projection.Annotations, input.Revision, projection.Variants)
		status = http.StatusOK
	} else {
		route, err = service.SaveDrawn(request.Context(), userID, projection.Name, projection.RideType, projection.Points, projection.Waypoints, projection.Annotations, input.CreationKey, projection.Variants)
	}
	switch {
	case errors.Is(err, routelib.ErrConflict):
		writeJSONError(response, http.StatusConflict, "This route was changed in another tab or device. Your changes are still here. Download a GPX copy before reloading to review the latest saved version.")
	case errors.Is(err, routelib.ErrInvalidInput):
		writeJSONError(response, http.StatusUnprocessableEntity, "Enter a name and complete the route before saving.")
	case errors.Is(err, routelib.ErrForbidden):
		writeJSONError(response, http.StatusNotFound, "Route not found.")
	case err != nil:
		handlers.logError(request, "save route", err)
		writeJSONError(response, http.StatusServiceUnavailable, "The route could not be saved. Your changes are still here.")
	default:
		writeJSON(response, status, struct {
			Route   routelib.SavedRoute `json:"route"`
			EditURL string              `json:"editURL"`
		}{route, "/routes/" + route.ID})
	}
}

func (handlers authHandlers) publishRouteAPI(response http.ResponseWriter, request *http.Request) {
	if !handlers.limitRouteRequest(response, request, "route:publish", routeSavePolicy) {
		return
	}
	response.Header().Set("Cache-Control", "no-store")
	service, userID, access := handlers.routeAccess(request)
	if !access {
		writeJSONError(response, http.StatusUnauthorized, "Open this route in the browser that saved it to share it.")
		return
	}
	routeID := routeIDParam(request, "")
	if routeID == "" {
		writeJSONError(response, http.StatusNotFound, "Route not found.")
		return
	}
	input, err := decodeJSONBody[struct {
		Published *bool `json:"published"`
	}](response, request, maxFormBytes)
	if err != nil || input.Published == nil {
		writeJSONError(response, http.StatusBadRequest, "Choose whether the route is published.")
		return
	}
	route, err := service.SetPublished(request.Context(), userID, routeID, *input.Published)
	switch {
	case errors.Is(err, routelib.ErrForbidden):
		writeJSONError(response, http.StatusNotFound, "Route not found.")
	case err != nil:
		handlers.logError(request, "publish route", err)
		writeJSONError(response, http.StatusServiceUnavailable, "The public page could not be updated. Try again shortly.")
	default:
		writeJSON(response, http.StatusOK, struct {
			Published bool   `json:"published"`
			PublicURL string `json:"publicURL"`
		}{route.Published(), route.PublicURL})
	}
}

// A stop search is two requests (places and water), and adding a stop refreshes
// it, so the burst allows a search plus a couple of quick detours.
var amenityPolicy = ratelimit.Policy{Rate: 20, Burst: 8, Period: time.Minute}

// findAmenities lists the requested stops along a route. It's an explicit
// action in the builder, rate-limited like surface checks.
func (handlers authHandlers) findAmenities(response http.ResponseWriter, request *http.Request) {
	response.Header().Set("Cache-Control", "no-store")
	if handlers.amenityFinder == nil {
		writeJSONError(response, http.StatusServiceUnavailable, "Finding stops isn't available right now.")
		return
	}
	allowed, retryAfter, err := handlers.allow(request, handlers.routingLimit(request, "amenities", amenityPolicy))
	if err != nil {
		writeJSONError(response, http.StatusServiceUnavailable, "Finding stops is temporarily unavailable.")
		return
	}
	if !allowed {
		setRetryAfter(response, retryAfter)
		writeJSONError(response, http.StatusTooManyRequests, "Wait a moment before searching again.")
		return
	}
	input, err := decodeJSONBody[struct {
		Points []routelib.Point `json:"points"`
	}](response, request, maxRouteJSONBytes)
	if err != nil {
		writeJSONError(response, http.StatusBadRequest, "Check the route points.")
		return
	}
	result, err := handlers.amenityFinder.Find(request.Context(), input.Points, routelib.AmenityScope(request.URL.Query().Get("only")))
	switch {
	case errors.Is(err, routelib.ErrInvalidInput):
		writeJSONError(response, http.StatusUnprocessableEntity, "Add two or more stops before searching.")
	case err != nil:
		handlers.logError(request, "find amenities", err)
		writeJSONError(response, http.StatusServiceUnavailable, "Map data couldn't be reached. Try again in a minute.")
	default:
		writeJSON(response, http.StatusOK, result)
	}
}

// forecastWeather returns hourly wind and weather at points along a planned ride.
func (handlers authHandlers) forecastWeather(response http.ResponseWriter, request *http.Request) {
	response.Header().Set("Cache-Control", "no-store")
	if handlers.weather == nil {
		writeJSONError(response, http.StatusServiceUnavailable, "Weather isn't available right now.")
		return
	}
	allowed, retryAfter, err := handlers.allow(request, handlers.routingLimit(request, "weather", amenityPolicy))
	if err != nil {
		writeJSONError(response, http.StatusServiceUnavailable, "Weather is temporarily unavailable.")
		return
	}
	if !allowed {
		setRetryAfter(response, retryAfter)
		writeJSONError(response, http.StatusTooManyRequests, "Wait a moment before checking the weather again.")
		return
	}
	input, err := decodeJSONBody[struct {
		Samples []routelib.WeatherSample `json:"samples"`
	}](response, request, maxFormBytes)
	if err != nil {
		writeJSONError(response, http.StatusBadRequest, "Check the ride time and try again.")
		return
	}
	points, err := handlers.weather.Forecast(request.Context(), input.Samples)
	switch {
	case errors.Is(err, routelib.ErrIncompleteForecast):
		writeJSONError(response, http.StatusServiceUnavailable, "Some weather data is unavailable for that ride time. Try a different date or check again later.")
	case errors.Is(err, routelib.ErrOutsideForecast):
		writeJSONError(response, http.StatusUnprocessableEntity, "Forecasts cover the next 15 days. Pick a start time in that window.")
	case errors.Is(err, routelib.ErrInvalidInput):
		writeJSONError(response, http.StatusUnprocessableEntity, "Add two or more stops and a start time first.")
	case err != nil:
		handlers.logError(request, "forecast weather", err)
		writeJSONError(response, http.StatusServiceUnavailable, "The forecast couldn't be reached. Try again in a minute.")
	default:
		writeJSON(response, http.StatusOK, struct {
			Points []routelib.WeatherPoint `json:"points"`
		}{points})
	}
}
