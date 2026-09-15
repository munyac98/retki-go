package auth

import (
	"strings"
	"testing"
)

func TestNormalizeEmail(t *testing.T) {
	if got := NormalizeEmail("  Rider@Example.COM "); got != "rider@example.com" {
		t.Fatalf("NormalizeEmail() = %q", got)
	}
}

func TestNewLoginCode(t *testing.T) {
	code, err := NewLoginCode()
	if err != nil {
		t.Fatal(err)
	}
	if len(code) != 6 {
		t.Fatalf("code length = %d, want 6", len(code))
	}
	if strings.Trim(code, "0123456789") != "" {
		t.Fatalf("code = %q, want only decimal digits", code)
	}
}

func TestNewSessionToken(t *testing.T) {
	first, err := NewSessionToken()
	if err != nil {
		t.Fatal(err)
	}
	second, err := NewSessionToken()
	if err != nil {
		t.Fatal(err)
	}
	if first == second {
		t.Fatal("two generated session tokens matched")
	}
	if len(first) < 40 {
		t.Fatalf("session token length = %d, want at least 40", len(first))
	}
	hash := HashSecret(first)
	if string(hash[:]) == first {
		t.Fatal("hashed token unexpectedly equals plaintext token")
	}
}
