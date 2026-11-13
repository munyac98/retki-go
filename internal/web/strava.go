package web

import (
	"crypto/subtle"
	"errors"
	"net/http"
	"strings"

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
		if scope == "read" {
			granted = true
		}
	}
	if !granted {
		h.renderConnections(w, r, http.StatusBadRequest, "Strava read permission is required to check your account subscription.", "")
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
