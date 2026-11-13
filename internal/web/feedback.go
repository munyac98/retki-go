package web

import (
	"encoding/base64"
	"net/http"
	"strings"

	"github.com/munyac98/retki-go/internal/web/pages"
)

const feedbackCookie = "retki_feedback"

var feedbackMessages = map[string]string{
	"route-imported":    "Route imported from Strava.",
	"route-deleted":     "Route deleted.",
	"route-published":   "Sharing on. Anyone with the link can view this route.",
	"route-unpublished": "Sharing stopped. The old link no longer works; sharing again brings it back.",
}

// Carry only an allowlisted message code and destination, never submitted data.
func (handlers authHandlers) redirectSuccess(w http.ResponseWriter, r *http.Request, destination, code string) {
	target := strings.SplitN(destination, "#", 2)[0]
	target = strings.SplitN(target, "?", 2)[0]
	value := base64.RawURLEncoding.EncodeToString([]byte(code + "\n" + target))
	http.SetCookie(w, &http.Cookie{Name: feedbackCookie, Value: value, Path: "/routes", MaxAge: 120, HttpOnly: true, Secure: handlers.secureCookies, SameSite: http.SameSiteLaxMode})
	http.Redirect(w, r, destination, http.StatusSeeOther)
}

func (handlers authHandlers) withFeedback(w http.ResponseWriter, r *http.Request) *http.Request {
	if r.Method != http.MethodGet || !strings.HasPrefix(r.URL.Path, "/routes") {
		return r
	}
	cookie, err := r.Cookie(feedbackCookie)
	if err != nil {
		return r
	}
	decoded, err := base64.RawURLEncoding.DecodeString(cookie.Value)
	if err != nil {
		return r
	}
	parts := strings.SplitN(string(decoded), "\n", 2)
	if len(parts) != 2 || parts[1] != r.URL.Path {
		return r
	}
	http.SetCookie(w, &http.Cookie{Name: feedbackCookie, Path: "/routes", MaxAge: -1, HttpOnly: true, Secure: handlers.secureCookies, SameSite: http.SameSiteLaxMode})
	return r.WithContext(pages.WithFeedback(r.Context(), feedbackMessages[parts[0]]))
}
