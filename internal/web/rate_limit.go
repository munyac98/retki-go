package web

import (
	"context"
	"errors"
	"net"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/munyac98/retki-go/internal/ratelimit"
	"github.com/munyac98/retki-go/internal/web/pages"
)

// RateLimiter is shared across instances in production and injectable in tests.
type RateLimiter interface {
	Allow(context.Context, string, string, ratelimit.Policy) (ratelimit.Decision, error)
	AllowBudget(context.Context, string, ratelimit.Budget) (ratelimit.Decision, error)
	Reset(context.Context, string, string) error
}

var errRateLimitUnavailable = errors.New("rate limit store unavailable")

var (
	loginClientPolicy = ratelimit.Policy{Rate: 10, Burst: 10, Period: time.Hour}
	loginEmailPolicy  = ratelimit.Policy{Rate: 5, Burst: 5, Period: time.Hour}
	verifyPolicy      = ratelimit.Policy{Rate: 20, Burst: 20, Period: 15 * time.Minute}
	routeSavePolicy   = ratelimit.Policy{Rate: 30, Burst: 10, Period: time.Minute}
	publicReadPolicy  = ratelimit.Policy{Rate: 60, Burst: 30, Period: time.Minute}
	downloadPolicy    = ratelimit.Policy{Rate: 12, Burst: 4, Period: time.Minute}

	routingPolicy = ratelimit.Policy{Rate: 90, Burst: 30, Period: time.Minute}
)

type limitCheck struct {
	scope      string
	identifier string
	policy     ratelimit.Policy
}

func (handlers authHandlers) allow(request *http.Request, checks ...limitCheck) (bool, time.Duration, error) {
	if handlers.rateLimits == nil {
		return false, 0, errRateLimitUnavailable
	}
	for _, check := range checks {
		decision, err := handlers.rateLimits.Allow(request.Context(), check.scope, check.identifier, check.policy)
		if err != nil {
			return false, 0, err
		}
		if !decision.Allowed {
			handlers.metrics.RecordRateLimitDenial(request.Context(), check.scope)
			return false, decision.RetryAfter, nil
		}
	}
	return true, 0, nil
}

func (handlers authHandlers) resetLimits(ctx context.Context, checks ...limitCheck) {
	if handlers.rateLimits == nil {
		return
	}
	for _, check := range checks {
		if err := handlers.rateLimits.Reset(ctx, check.scope, check.identifier); err != nil {
			handlers.logger.Warn("rate limit reset failed", "scope", check.scope, "error", err)
		}
	}
}

func setRetryAfter(response http.ResponseWriter, wait time.Duration) {
	seconds := int(wait.Round(time.Second).Seconds())
	if seconds < 1 {
		seconds = 1
	}
	response.Header().Set("Retry-After", strconv.Itoa(seconds))
}

func (handlers authHandlers) clientIdentifier(request *http.Request) string {
	if handlers.trustProxy {
		if forwarded := net.ParseIP(strings.TrimSpace(request.Header.Get("CF-Connecting-IP"))); forwarded != nil {
			return forwarded.String()
		}
	}

	address := request.RemoteAddr
	if host, _, err := net.SplitHostPort(address); err == nil {
		return host
	}
	return strings.TrimSpace(address)
}

// Apply before loading geometry or projecting a submitted route document.
func (handlers authHandlers) limitRouteRequest(w http.ResponseWriter, r *http.Request, scope string, policy ratelimit.Policy) bool {
	allowed, retryAfter, err := handlers.allow(r, handlers.routingLimit(r, scope, policy))
	if err == nil && allowed {
		return true
	}
	status := http.StatusTooManyRequests
	message := "Too many requests. Wait a moment and try again."
	if err != nil {
		status = http.StatusServiceUnavailable
		message = "This service is temporarily unavailable. Try again shortly."
		handlers.logError(r, "check route request limit", err)
	} else {
		setRetryAfter(w, retryAfter)
	}
	if strings.HasPrefix(r.URL.Path, "/api/") {
		writeJSONError(w, status, message)
	} else {
		handlers.render(w, r, status, pages.ErrorPage(pages.ErrorView{Status: status, Heading: http.StatusText(status), Message: message}))
	}
	return false
}
