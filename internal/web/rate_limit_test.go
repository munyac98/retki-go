package web

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/munyac98/retki-go/internal/ratelimit"
)

func TestClientIdentifierTrustsOnlyValidatedCloudflareAddress(t *testing.T) {
	tests := []struct {
		name       string
		trustProxy bool
		cloudflare string
		forwarded  string
		want       string
	}{
		{name: "direct peer", want: "192.0.2.10"},
		{name: "trusted Cloudflare IPv4", trustProxy: true, cloudflare: "198.51.100.20", want: "198.51.100.20"},
		{name: "trusted Cloudflare IPv6", trustProxy: true, cloudflare: "2001:db8::20", want: "2001:db8::20"},
		{name: "spoofed forwarded for", trustProxy: true, forwarded: "203.0.113.30", want: "192.0.2.10"},
		{name: "invalid Cloudflare value", trustProxy: true, cloudflare: "not-an-ip", want: "192.0.2.10"},
		{name: "untrusted Cloudflare value", cloudflare: "198.51.100.20", want: "192.0.2.10"},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			request := httptest.NewRequest(http.MethodPost, "/login", nil)
			request.RemoteAddr = "192.0.2.10:43120"
			request.Header.Set("CF-Connecting-IP", test.cloudflare)
			request.Header.Set("X-Forwarded-For", test.forwarded)

			handlers := authHandlers{trustProxy: test.trustProxy}
			if got := handlers.clientIdentifier(request); got != test.want {
				t.Fatalf("clientIdentifier() = %q, want %q", got, test.want)
			}
		})
	}
}

// Unit tests exercise handlers without contacting a Redis service.
type rateLimitStub struct {
	deny        bool
	err         error
	budgetDeny  bool
	budgetErr   error
	calls       []string
	budgetCalls int
	budget      ratelimit.Budget
}

func (stub *rateLimitStub) Allow(_ context.Context, scope, _ string, _ ratelimit.Policy) (ratelimit.Decision, error) {
	stub.calls = append(stub.calls, scope)
	return ratelimit.Decision{Allowed: !stub.deny, RetryAfter: 5 * time.Second}, stub.err
}
func (stub *rateLimitStub) AllowBudget(_ context.Context, _ string, budget ratelimit.Budget) (ratelimit.Decision, error) {
	stub.budgetCalls++
	stub.budget = budget
	return ratelimit.Decision{Allowed: !stub.budgetDeny, RetryAfter: time.Hour}, stub.budgetErr
}
func (stub *rateLimitStub) Reset(context.Context, string, string) error { return nil }
