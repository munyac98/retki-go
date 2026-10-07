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
	issuedHash   []byte
	authHash     []byte
	invalidated  string
}

func (store *authStoreStub) IssueLoginCode(_ context.Context, email string, codeHash []byte, expiresAt time.Time) (string, error) {
	store.issuedEmail = email
	store.issuedExpiry = expiresAt
	store.issuedHash = append([]byte(nil), codeHash...)
	return "code-id", nil
}

func (store *authStoreStub) InvalidateLoginCode(_ context.Context, id string) error {
	store.invalidated = id
	return nil
}

func (store *authStoreStub) Authenticate(_ context.Context, email string, codeHash, _ []byte, _, _ time.Time) (User, error) {
	store.authHash = append([]byte(nil), codeHash...)
	return User{ID: "user-id", Email: email}, nil
}

func TestDevelopmentLoginCreatesNormalSessionWithoutSendingEmail(t *testing.T) {
	store := &authStoreStub{}
	service := NewService(store, senderStub{err: errors.New("must not send")}, Config{})

	user, token, err := service.DevelopmentLogin(context.Background(), " Owner@Example.TEST ")
	if err != nil {
		t.Fatalf("DevelopmentLogin() error = %v", err)
	}
	if user.Email != "owner@example.test" || token == "" {
		t.Fatalf("DevelopmentLogin() = (%#v, %q), want normalized user and token", user, token)
	}
	if len(store.issuedHash) == 0 || !secretsMatch(store.issuedHash, store.authHash) {
		t.Fatal("DevelopmentLogin() did not authenticate the issued one-time credential")
	}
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
