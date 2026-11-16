package web

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"net/http"
	"time"

	routelib "github.com/munyac98/retki-go/internal/routes"
)

const guestCookieName = "retki_guest"
const guestCookieTTL = 365 * 24 * time.Hour

func guestRouteHash(request *http.Request) ([32]byte, bool) {
	cookie, err := request.Cookie(guestCookieName)
	if err != nil {
		return [32]byte{}, false
	}
	token, err := base64.RawURLEncoding.DecodeString(cookie.Value)
	if err != nil || len(token) != 32 {
		return [32]byte{}, false
	}
	return sha256.Sum256(token), true
}

// Establish ownership before drawing, so saves in multiple tabs share one owner.
func (handlers authHandlers) ensureGuestCookie(response http.ResponseWriter, request *http.Request) ([32]byte, error) {
	if hash, ok := guestRouteHash(request); ok {
		return hash, nil
	}
	token := make([]byte, 32)
	if _, err := rand.Read(token); err != nil {
		return [32]byte{}, err
	}
	cookie := &http.Cookie{Name: guestCookieName, Value: base64.RawURLEncoding.EncodeToString(token), Path: "/", MaxAge: int(guestCookieTTL.Seconds()), Expires: time.Now().Add(guestCookieTTL), HttpOnly: true, Secure: handlers.secureCookies, SameSite: http.SameSiteLaxMode}
	http.SetCookie(response, cookie)
	request.AddCookie(cookie)
	return sha256.Sum256(token), nil
}

func (handlers authHandlers) routeAccess(request *http.Request) (*routelib.Service, string, bool) {
	if user := handlers.currentUser(request); user != nil {
		return handlers.routeService, user.ID, true
	}
	if hash, ok := guestRouteHash(request); ok {
		return handlers.routeService.ForGuest(hash), "", true
	}
	return handlers.routeService, "", false
}

func (handlers authHandlers) claimGuestRoutes(response http.ResponseWriter, request *http.Request, userID string) bool {
	hash, ok := guestRouteHash(request)
	if !ok {
		return true
	}
	if err := handlers.routeService.ClaimGuestRoutes(request.Context(), hash, userID); err != nil {
		handlers.logError(request, "claim guest routes", err)
		handlers.unavailable(response, request, "Your guest routes could not be added to your account. Try signing in again; they are still available in this browser.")
		return false
	}
	http.SetCookie(response, &http.Cookie{Name: guestCookieName, Value: "", Path: "/", MaxAge: -1, HttpOnly: true, Secure: handlers.secureCookies, SameSite: http.SameSiteLaxMode})
	return true
}
