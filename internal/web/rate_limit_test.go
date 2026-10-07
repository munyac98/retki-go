package web

import (
	"net/http"
	"net/http/httptest"
	"testing"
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
