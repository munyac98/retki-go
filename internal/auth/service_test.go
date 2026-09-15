package auth

import (
	"context"
	"errors"
	"testing"
	"time"
)

type authStoreStub struct {
	issuedEmail  string
	issuedExpiry time.Time
	invalidated  string
}

func (store *authStoreStub) IssueLoginCode(_ context.Context, email string, _ []byte, expiresAt time.Time) (string, error) {
	store.issuedEmail = email
	store.issuedExpiry = expiresAt
	return "code-id", nil
}

func (store *authStoreStub) InvalidateLoginCode(_ context.Context, id string) error {
	store.invalidated = id
	return nil
}

func (*authStoreStub) Authenticate(context.Context, string, []byte, []byte, time.Time, time.Time) (User, error) {
	return User{}, nil
}

func (*authStoreStub) UserForSession(context.Context, []byte, time.Time) (User, error) {
	return User{}, nil
}

func (*authStoreStub) RevokeSession(context.Context, []byte) error { return nil }

type senderStub struct {
	err error
}

func (sender senderStub) SendLoginCode(context.Context, string, string) error { return sender.err }

func TestRequestCodeInvalidatesCodeWhenDeliveryFails(t *testing.T) {
	now := time.Date(2026, time.September, 15, 12, 0, 0, 0, time.UTC)
	store := &authStoreStub{}
	service := NewService(store, senderStub{err: errors.New("email unavailable")}, Config{
		CodeTTL: 10 * time.Minute,
		Now:     func() time.Time { return now },
	})

	_, err := service.RequestCode(context.Background(), " Rider@Example.COM ")
	if err == nil {
		t.Fatal("RequestCode() error = nil, want delivery failure")
	}
	if store.issuedEmail != "rider@example.com" {
		t.Fatalf("issued email = %q, want normalized address", store.issuedEmail)
	}
	if !store.issuedExpiry.Equal(now.Add(10 * time.Minute)) {
		t.Fatalf("expiry = %v, want %v", store.issuedExpiry, now.Add(10*time.Minute))
	}
	if store.invalidated != "code-id" {
		t.Fatalf("invalidated code = %q, want code-id", store.invalidated)
	}
}
