package ratelimit

import (
	"strings"
	"testing"
)

func TestKeyDoesNotExposeRawIdentifier(t *testing.T) {
	service := &Service{namespace: "retki"}
	first := service.key("login-email", " Rider@Example.COM ")
	second := service.key("login-email", " Rider@Example.COM ")

	if first != second {
		t.Fatalf("same identifier produced different keys: %q and %q", first, second)
	}
	if strings.Contains(first, "Rider@Example.COM") || !strings.HasPrefix(first, "retki:login-email:") {
		t.Fatalf("rate-limit key exposed its identifier or lost its namespace: %q", first)
	}
}
