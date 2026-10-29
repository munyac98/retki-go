package web

import (
	"encoding/base64"
	"net/http"
	"strings"

	"github.com/munyac98/retki-go/internal/web/pages"
)

const feedbackCookie = "retki_feedback"

var feedbackMessages = map[string]string{
	"ride-created":   "Ride created. Add a date or route whenever you’re ready.",
	"ride-saved":     "Ride details saved.",
	"ride-deleted":   "Ride deleted.",
	"date-created":   "Date added to your schedule.",
	"date-saved":     "Date changes saved.",
	"date-deleted":   "Date deleted.",
	"date-cancelled": "Date cancelled. Riders will see it marked as cancelled.",
	"date-restored":  "Date restored to the schedule.",
	"repeat-saved":   "Repeat saved. Its upcoming dates are ready in your schedule.",
	"repeat-deleted": "Repeat deleted. Past and individually edited dates were kept.",
	"route-saved":    "Route saved.",
	"route-deleted":  "Route deleted.",
	"route-attached": "Route updated for this date.",
}

// Carry only an allowlisted message code and destination, never submitted data.
func (handlers authHandlers) redirectSuccess(w http.ResponseWriter, r *http.Request, destination, code string) {
	target := strings.SplitN(destination, "#", 2)[0]
	target = strings.SplitN(target, "?", 2)[0]
	value := base64.RawURLEncoding.EncodeToString([]byte(code + "\n" + target))
	http.SetCookie(w, &http.Cookie{Name: feedbackCookie, Value: value, Path: "/manage", MaxAge: 120, HttpOnly: true, Secure: handlers.secureCookies, SameSite: http.SameSiteLaxMode})
	http.Redirect(w, r, destination, http.StatusSeeOther)
}

func (handlers authHandlers) withFeedback(w http.ResponseWriter, r *http.Request) *http.Request {
	if r.Method != http.MethodGet || !strings.HasPrefix(r.URL.Path, "/manage") {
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
	http.SetCookie(w, &http.Cookie{Name: feedbackCookie, Path: "/manage", MaxAge: -1, HttpOnly: true, Secure: handlers.secureCookies, SameSite: http.SameSiteLaxMode})
	return r.WithContext(pages.WithFeedback(r.Context(), feedbackMessages[parts[0]]))
}
