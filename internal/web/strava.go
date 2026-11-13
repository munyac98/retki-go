package web

import (
	"crypto/subtle"
	"errors"
	"github.com/go-chi/chi/v5"
	"net/http"
	"strconv"
	"strings"

	"github.com/munyac98/retki-go/internal/routes"
	"github.com/munyac98/retki-go/internal/strava"
	"github.com/munyac98/retki-go/internal/web/pages"
)

const stravaStateCookie = "retki_strava_state"
const connectionsPath = "/settings/connections"
const stravaCallbackPath = "/settings/strava/callback"

func (h authHandlers) connectionsPage(w http.ResponseWriter, r *http.Request) {
	h.renderConnections(w, r, http.StatusOK, "", "")
}
func (h authHandlers) renderConnections(w http.ResponseWriter, r *http.Request, status int, message, notice string) {
	user := h.currentUser(r)
	if user == nil {
		http.Redirect(w, r, loginURL(connectionsPath), http.StatusSeeOther)
		return
	}
	view := pages.ConnectionsView{Enabled: h.strava != nil, Error: message, Notice: notice}
	if h.strava != nil {
		connection, err := h.strava.Status(r.Context(), user.ID)
		if err != nil {
			h.logError(r, "load Strava connection", err)
			view.Error = "Your Strava connection could not be loaded. Try again."
			status = http.StatusServiceUnavailable
		} else {
			view.Status = connection
		}
	}
	h.render(w, r, status, pages.Connections(view))
}
func (h authHandlers) stravaConnect(w http.ResponseWriter, r *http.Request) {
	user := h.currentUser(r)
	if user == nil {
		http.Redirect(w, r, loginURL(connectionsPath), http.StatusSeeOther)
		return
	}
	if h.strava == nil {
		h.renderConnections(w, r, http.StatusServiceUnavailable, "Strava is not configured on this server.", "")
		return
	}
	state, destination, err := h.strava.Begin(r.Context(), user.ID)
	if err != nil {
		h.logError(r, "start Strava connection", err)
		h.renderConnections(w, r, http.StatusServiceUnavailable, "Strava connection could not be started. Try again.", "")
		return
	}
	http.SetCookie(w, &http.Cookie{Name: stravaStateCookie, Value: state, Path: stravaCallbackPath, MaxAge: 600, HttpOnly: true, Secure: h.secureCookies, SameSite: http.SameSiteLaxMode})
	http.Redirect(w, r, destination, http.StatusSeeOther)
}
func (h authHandlers) stravaCallback(w http.ResponseWriter, r *http.Request) {
	// OAuth query strings must not be cached or forwarded as referrers.
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("Referrer-Policy", "no-referrer")
	user := h.currentUser(r)
	if user == nil {
		http.Redirect(w, r, loginURL(connectionsPath), http.StatusSeeOther)
		return
	}
	cookie, err := r.Cookie(stravaStateCookie)
	http.SetCookie(w, &http.Cookie{Name: stravaStateCookie, Path: stravaCallbackPath, MaxAge: -1, HttpOnly: true, Secure: h.secureCookies, SameSite: http.SameSiteLaxMode})
	state := r.URL.Query().Get("state")
	if h.strava == nil || err != nil || !stravaStateMatches(cookie, state) {
		h.renderConnections(w, r, http.StatusBadRequest, "This Strava connection link is invalid or expired. Start again.", "")
		return
	}
	if r.URL.Query().Get("error") != "" {
		h.renderConnections(w, r, http.StatusOK, "", "Strava connection was canceled.")
		return
	}
	granted := false
	for _, scope := range strings.FieldsFunc(r.URL.Query().Get("scope"), func(c rune) bool { return c == ',' || c == ' ' }) {
		if scope == "read_all" {
			granted = true
		}
	}
	if !granted {
		h.renderConnections(w, r, http.StatusBadRequest, "Allow access to private routes to import your Strava routes.", "")
		return
	}
	if err = h.strava.Complete(r.Context(), user.ID, state, r.URL.Query().Get("code")); err != nil {
		h.logError(r, "complete Strava connection", err)
		h.renderConnections(w, r, http.StatusBadGateway, "Strava could not be connected. Start again to retry.", "")
		return
	}
	http.Redirect(w, r, connectionsPath, http.StatusSeeOther)
}
func (h authHandlers) stravaRefresh(w http.ResponseWriter, r *http.Request) {
	h.stravaAction(w, r, false)
}
func (h authHandlers) stravaDisconnect(w http.ResponseWriter, r *http.Request) {
	h.stravaAction(w, r, true)
}
func (h authHandlers) stravaAction(w http.ResponseWriter, r *http.Request, disconnect bool) {
	user := h.currentUser(r)
	if user == nil {
		http.Redirect(w, r, loginURL(connectionsPath), http.StatusSeeOther)
		return
	}
	if h.strava == nil {
		h.renderConnections(w, r, http.StatusServiceUnavailable, "Strava is not configured on this server.", "")
		return
	}
	var err error
	if disconnect {
		err = h.strava.Disconnect(r.Context(), user.ID)
	} else {
		err = h.strava.Refresh(r.Context(), user.ID)
	}
	if err != nil {
		h.logError(r, "update Strava connection", err)
		message := "Strava could not be updated. Try again."
		if errors.Is(err, strava.ErrReconnect) {
			message = "Strava access was revoked or expired. Connect your account again."
		}
		h.renderConnections(w, r, http.StatusBadGateway, message, "")
		return
	}
	http.Redirect(w, r, connectionsPath, http.StatusSeeOther)
}

func stravaStateMatches(cookie *http.Cookie, state string) bool {
	return cookie != nil && state != "" && subtle.ConstantTimeCompare([]byte(state), []byte(cookie.Value)) == 1
}

func (h authHandlers) stravaRoutes(w http.ResponseWriter, r *http.Request) {
	user := h.currentUser(r)
	if user == nil {
		http.Redirect(w, r, loginURL(connectionsPath), http.StatusSeeOther)
		return
	}
	if h.strava == nil {
		h.renderConnections(w, r, http.StatusServiceUnavailable, "Strava is not configured on this server.", "")
		return
	}
	page := 1
	if raw := r.URL.Query().Get("page"); raw != "" {
		parsed, err := strconv.Atoi(raw)
		if err != nil || parsed < 1 || parsed > 10000 {
			h.badRequest(w, r, "Invalid page", "Choose a page from the Strava route list.")
			return
		}
		page = parsed
	}
	if r.URL.Query().Get("refresh") == "1" {
		h.strava.ClearRouteCache(user.ID)
	}
	result, err := h.strava.Routes(r.Context(), user.ID, page)
	message := ""
	status := http.StatusOK
	if err != nil {
		h.logError(r, "list Strava routes", err)
		status = http.StatusBadGateway
		message = "Strava routes could not be loaded. Try again."
		if errors.Is(err, strava.ErrNotConnected) || errors.Is(err, strava.ErrReconnect) || errors.Is(err, strava.ErrRoutePermission) {
			message = err.Error()
		}
	}
	h.render(w, r, status, pages.StravaRoutes(pages.StravaRoutesView{Page: result, Error: message}))
}
func (h authHandlers) stravaImport(w http.ResponseWriter, r *http.Request) {
	user := h.currentUser(r)
	if user == nil {
		if strings.Contains(r.Header.Get("Accept"), "application/json") {
			writeJSONError(w, http.StatusUnauthorized, "Sign in again before importing routes.")
		} else {
			http.Redirect(w, r, loginURL(connectionsPath), http.StatusSeeOther)
		}
		return
	}
	if h.strava == nil {
		h.stravaImportFailure(w, r, http.StatusServiceUnavailable, "Strava is not configured on this server.")
		return
	}
	id, err := strconv.ParseInt(chi.URLParam(r, "stravaID"), 10, 64)
	if err != nil || id <= 0 {
		h.badRequest(w, r, "Invalid route", "Choose a route from the Strava route list.")
		return
	}
	r.Body = http.MaxBytesReader(w, r.Body, 8192)
	if err = r.ParseForm(); err != nil {
		h.badRequest(w, r, "Invalid import", "Reload the Strava route list and try again.")
		return
	}
	info, err := h.strava.ImportInfo(r.Context(), user.ID, id)
	if err != nil {
		status := http.StatusBadGateway
		if errors.Is(err, strava.ErrNotConnected) || errors.Is(err, strava.ErrRoutePermission) || errors.Is(err, strava.ErrReconnect) {
			status = http.StatusUnauthorized
		}
		h.stravaImportFailure(w, r, status, "The Strava connection could not be checked. Try reconnecting.")
		return
	}
	if info.RouteID != "" {
		h.stravaImportResult(w, r, info.RouteID, info.Deleted, true)
		return
	}
	remote, data, err := h.strava.RouteGPX(r.Context(), user.ID, id)
	if err != nil {
		h.logError(r, "download Strava route", err)
		status := http.StatusBadGateway
		message := "The Strava route could not be downloaded. Try again."
		var apiError *strava.APIError
		if errors.As(err, &apiError) && apiError.Status == http.StatusTooManyRequests {
			status = http.StatusTooManyRequests
			message = "Strava's request limit was reached. Wait before retrying the remaining routes."
		}
		if errors.Is(err, strava.ErrReconnect) {
			status = http.StatusUnauthorized
			message = "Reconnect Strava before importing more routes."
		}
		h.stravaImportFailure(w, r, status, message)
		return
	}
	imported, reused, err := h.routeService.ImportGPX(r.Context(), user.ID, remote.Name, remote.RideType(), data, info.Key)
	if errors.Is(err, routes.ErrConflict) {
		// Another tab may have imported, edited or deleted it during the download.
		existing, lookupErr := h.strava.ImportInfo(r.Context(), user.ID, id)
		if lookupErr == nil && existing.RouteID != "" {
			h.stravaImportResult(w, r, existing.RouteID, existing.Deleted, true)
			return
		}
	}
	if err != nil {
		h.logError(r, "import Strava route", err)
		h.stravaImportFailure(w, r, http.StatusBadGateway, "The Strava route could not be imported. The file must contain one continuous route with at most 10,000 points.")
		return
	}
	h.stravaImportResult(w, r, imported.ID, false, reused)
}
func (h authHandlers) stravaImportResult(w http.ResponseWriter, r *http.Request, id string, deleted, existing bool) {
	if strings.Contains(r.Header.Get("Accept"), "application/json") {
		editURL := ""
		if !deleted {
			editURL = "/routes/" + id
		}
		writeJSON(w, http.StatusOK, map[string]any{"routeID": id, "editURL": editURL, "deleted": deleted, "existing": existing})
		return
	}
	h.redirectSuccess(w, r, "/routes", "route-imported")
}

func (h authHandlers) stravaImportFailure(w http.ResponseWriter, r *http.Request, status int, message string) {
	if strings.Contains(r.Header.Get("Accept"), "application/json") {
		writeJSONError(w, status, message)
		return
	}
	h.renderConnections(w, r, status, message, "")
}
