package web

import (
	"context"
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"
	"strings"
	"time"

	"github.com/a-h/templ"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/munyac98/retki-go/internal/auth"
	"github.com/munyac98/retki-go/internal/features"
	"github.com/munyac98/retki-go/internal/observability"
	"github.com/munyac98/retki-go/internal/ratelimit"
	routelib "github.com/munyac98/retki-go/internal/routes"
	"github.com/munyac98/retki-go/internal/strava"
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
	publicBaseURL         string
	features              features.Flags
	strava                *strava.Service
	development           bool
	service               *auth.Service
	routeService          *routelib.Service
	route3DPreviewEnabled bool
	rateLimits            RateLimiter
	loginEmailBudget      ratelimit.Budget
	metrics               observability.Metrics
	mapboxToken           string
	geocodingPermanent    bool
	surfaceAnalyzer       *routelib.SurfaceAnalyzer
	amenityFinder         *routelib.AmenityFinder
	weather               *routelib.WeatherClient
	logger                *slog.Logger
	secureCookies         bool
	sessionTTL            time.Duration
	trustProxy            bool
	devAuthBypass         bool
}

// safeNext keeps post-login redirects on this site: only absolute local paths,
// never protocol-relative or backslash tricks.
func safeNext(raw string) string {
	if raw == "" || len(raw) > 512 || !strings.HasPrefix(raw, "/") || strings.HasPrefix(raw, "//") || strings.ContainsAny(raw, "\\\r\n") {
		return "/routes"
	}
	return raw
}

func formNext(request *http.Request) string {
	next := request.FormValue("next")
	if next == "" {
		return ""
	}
	return safeNext(next)
}

func (handlers authHandlers) loginPage(response http.ResponseWriter, request *http.Request) {
	next := request.URL.Query().Get("next")
	if next != "" {
		next = safeNext(next)
	}
	if handlers.currentUser(request) != nil {
		http.Redirect(response, request, safeNext(next), http.StatusSeeOther)
		return
	}
	handlers.render(response, request, http.StatusOK, pages.Login("", next, ""))
}

func (handlers authHandlers) requestCode(response http.ResponseWriter, request *http.Request) {
	request.Body = http.MaxBytesReader(response, request.Body, maxFormBytes)
	next := ""
	if err := request.ParseForm(); err != nil {
		handlers.render(response, request, http.StatusBadRequest, pages.Login("Check the email address and try again.", next, ""))
		return
	}
	email := auth.NormalizeEmail(request.FormValue("email"))
	next = formNext(request)
	if handlers.devAuthBypass {
		user, token, err := handlers.service.DevelopmentLogin(request.Context(), email)
		if errors.Is(err, auth.ErrInvalidEmail) {
			handlers.render(response, request, http.StatusUnprocessableEntity, pages.Login("Enter a valid email address.", next, email))
			return
		}
		if err != nil {
			handlers.logError(request, "development login", err)
			handlers.render(response, request, http.StatusServiceUnavailable, pages.Login("Sign-in is temporarily unavailable. Try again shortly.", next, email))
			return
		}
		if !handlers.claimGuestRoutes(response, request, user.ID) {
			return
		}
		handlers.setSessionCookie(response, token)
		http.Redirect(response, request, safeNext(next), http.StatusSeeOther)
		return
	}
	allowed, retryAfter, limitErr := handlers.allow(request,
		limitCheck{scope: "login:client", identifier: handlers.clientIdentifier(request), policy: loginClientPolicy},
		limitCheck{scope: "login:email", identifier: email, policy: loginEmailPolicy},
	)
	if limitErr != nil {
		handlers.logError(request, "check login rate limit", limitErr)
		handlers.render(response, request, http.StatusServiceUnavailable, pages.Login("Sign-in is temporarily unavailable. Try again shortly.", next, email))
		return
	}
	if !allowed {
		setRetryAfter(response, retryAfter)
		handlers.render(response, request, http.StatusTooManyRequests, pages.Login("Too many sign-in emails were requested. Try again later.", next, email))
		return
	}
	if _, err := auth.NormalizeAndValidateEmail(email); err != nil {
		handlers.render(response, request, http.StatusUnprocessableEntity, pages.Login("Enter a valid email address.", next, email))
		return
	}
	decision, err := handlers.rateLimits.AllowBudget(request.Context(), "login:email", handlers.loginEmailBudget)
	if err != nil {
		handlers.logError(request, "reserve login email budget", err)
		handlers.render(response, request, http.StatusServiceUnavailable, pages.Login("Sign-in is temporarily unavailable. Try again shortly.", next, email))
		return
	}
	if !decision.Allowed {
		handlers.metrics.RecordRateLimitDenial(request.Context(), "login:budget")
		setRetryAfter(response, decision.RetryAfter)
		handlers.render(response, request, http.StatusServiceUnavailable, pages.Login("Sign-in emails are temporarily paused. Try again later.", next, email))
		return
	}
	_, err = handlers.service.RequestCode(request.Context(), email)
	if errors.Is(err, auth.ErrInvalidEmail) {
		handlers.render(response, request, http.StatusUnprocessableEntity, pages.Login("Enter a valid email address.", next, email))
		return
	}
	if err != nil {
		handlers.logError(request, "request login code", err)
		handlers.render(response, request, http.StatusServiceUnavailable, pages.Login("The sign-in email could not be sent. Try again shortly.", next, email))
		return
	}
	handlers.render(response, request, http.StatusOK, pages.VerifyLogin(email, "", next))
}

func (handlers authHandlers) verifyCode(response http.ResponseWriter, request *http.Request) {
	request.Body = http.MaxBytesReader(response, request.Body, maxFormBytes)
	next := ""
	if err := request.ParseForm(); err != nil {
		handlers.render(response, request, http.StatusBadRequest, pages.Login("Something went wrong. Enter your email to start again.", next, ""))
		return
	}
	email := auth.NormalizeEmail(request.FormValue("email"))
	next = formNext(request)
	clientID := handlers.clientIdentifier(request)
	allowed, retryAfter, limitErr := handlers.allow(request,
		limitCheck{scope: "verify:client", identifier: clientID, policy: verifyPolicy},
		limitCheck{scope: "verify:email", identifier: email, policy: verifyPolicy},
	)
	if limitErr != nil {
		handlers.logError(request, "check verification rate limit", limitErr)
		handlers.render(response, request, http.StatusServiceUnavailable, pages.VerifyLogin(email, "Sign-in is temporarily unavailable. Try again shortly.", next))
		return
	}
	if !allowed {
		setRetryAfter(response, retryAfter)
		handlers.render(response, request, http.StatusTooManyRequests, pages.VerifyLogin(email, "Too many incorrect attempts. Wait a few minutes, then request a new code.", next))
		return
	}
	user, token, err := handlers.service.VerifyCode(request.Context(), email, strings.TrimSpace(request.FormValue("code")))
	if errors.Is(err, auth.ErrInvalidCode) {
		handlers.render(response, request, http.StatusUnprocessableEntity, pages.VerifyLogin(email, "That code is invalid or has expired.", next))
		return
	}
	if err != nil {
		handlers.logError(request, "verify login code", err)
		handlers.render(response, request, http.StatusServiceUnavailable, pages.VerifyLogin(email, "Sign-in is temporarily unavailable. Try again shortly.", next))
		return
	}
	handlers.resetLimits(request.Context(),
		limitCheck{scope: "verify:client", identifier: clientID},
		limitCheck{scope: "verify:email", identifier: email},
	)

	if !handlers.claimGuestRoutes(response, request, user.ID) {
		return
	}
	handlers.setSessionCookie(response, token)
	http.Redirect(response, request, safeNext(next), http.StatusSeeOther)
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

func writeJSONError(response http.ResponseWriter, status int, message string) {
	response.Header().Set("Cache-Control", "no-store")
	response.Header().Set("Content-Type", "application/json; charset=utf-8")
	response.WriteHeader(status)
	_ = json.NewEncoder(response).Encode(map[string]string{"error": message})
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
		if err != nil || !needsViewer(request.URL.Path) {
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
		if handlers.strava != nil {
			ctx = pages.WithSyncEnabled(ctx)
		}
		next.ServeHTTP(response, request.WithContext(ctx))
	})
}

// needsViewer is false for static files and probes. Browsers send the session
// cookie with every same-origin asset request; resolving it would cost a
// database round trip per file.
func needsViewer(path string) bool {
	return !strings.HasPrefix(path, "/assets/") && path != "/api/health" && path != "/api/ready"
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
	handlers.renderComponent(response, handlers.withFeedback(response, request), status, component)
}

func (handlers authHandlers) renderPublic(response http.ResponseWriter, request *http.Request, status int, component templ.Component) {
	response.Header().Set("Cache-Control", "public, max-age=30, s-maxage=60")
	handlers.renderComponent(response, request, status, component)
}

func (handlers authHandlers) renderComponent(response http.ResponseWriter, request *http.Request, status int, component templ.Component) {
	if status >= 400 {
		response.Header().Set("X-Robots-Tag", "noindex")
	}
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
