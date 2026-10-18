package auth

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/munyac98/retki-go/internal/dbtest"
)

type codeSender struct{ code string }

func (sender *codeSender) SendLoginCode(_ context.Context, _ string, code string) error {
	sender.code = code
	return nil
}

func newPostgresAuth(t *testing.T) (*Service, *codeSender, string) {
	t.Helper()
	sender := &codeSender{}
	service := NewService(NewPostgresStore(dbtest.Open(t)), sender, Config{})
	return service, sender, "rider-" + dbtest.Unique(t) + "@example.test"
}

func wrongCode(code string) string {
	if code == "000000" {
		return "000001"
	}
	return "000000"
}

func TestPostgresLoginCodeWorksOnceAndSessionCanBeRevoked(t *testing.T) {
	service, sender, email := newPostgresAuth(t)
	ctx := context.Background()
	if _, err := service.RequestCode(ctx, email); err != nil {
		t.Fatalf("RequestCode() error = %v", err)
	}

	user, token, err := service.VerifyCode(ctx, email, sender.code)
	if err != nil {
		t.Fatalf("VerifyCode() error = %v", err)
	}
	if _, _, err := service.VerifyCode(ctx, email, sender.code); !errors.Is(err, ErrInvalidCode) {
		t.Fatalf("VerifyCode(reused) error = %v, want ErrInvalidCode", err)
	}
	if sessionUser, err := service.UserForToken(ctx, token); err != nil || sessionUser.ID != user.ID {
		t.Fatalf("UserForToken() = %#v, %v; want %s", sessionUser, err, user.ID)
	}
	if err := service.RevokeToken(ctx, token); err != nil {
		t.Fatalf("RevokeToken() error = %v", err)
	}
	if _, err := service.UserForToken(ctx, token); !errors.Is(err, ErrInvalidSession) {
		t.Fatalf("UserForToken(revoked) error = %v, want ErrInvalidSession", err)
	}
}

func TestPostgresLoginCodeLocksAfterRepeatedWrongGuesses(t *testing.T) {
	service, sender, email := newPostgresAuth(t)
	ctx := context.Background()
	if _, err := service.RequestCode(ctx, email); err != nil {
		t.Fatalf("RequestCode() error = %v", err)
	}
	for attempt := 0; attempt < maxCodeAttempts; attempt++ {
		if _, _, err := service.VerifyCode(ctx, email, wrongCode(sender.code)); !errors.Is(err, ErrInvalidCode) {
			t.Fatalf("VerifyCode(wrong #%d) error = %v, want ErrInvalidCode", attempt+1, err)
		}
	}
	if _, _, err := service.VerifyCode(ctx, email, sender.code); !errors.Is(err, ErrInvalidCode) {
		t.Fatalf("VerifyCode(correct after lockout) error = %v, want ErrInvalidCode", err)
	}
}

func TestPostgresLoginCodeExpiresAndIsReplacedByNewerCode(t *testing.T) {
	service, sender, email := newPostgresAuth(t)
	ctx := context.Background()
	if _, err := service.RequestCode(ctx, email); err != nil {
		t.Fatalf("RequestCode() error = %v", err)
	}
	firstCode := sender.code
	if _, err := service.RequestCode(ctx, email); err != nil {
		t.Fatalf("RequestCode(again) error = %v", err)
	}
	if firstCode != sender.code {
		if _, _, err := service.VerifyCode(ctx, email, firstCode); !errors.Is(err, ErrInvalidCode) {
			t.Fatalf("VerifyCode(replaced code) error = %v, want ErrInvalidCode", err)
		}
	}

	service.now = func() time.Time { return time.Now().Add(service.codeTTL + time.Minute) }
	if _, _, err := service.VerifyCode(ctx, email, sender.code); !errors.Is(err, ErrInvalidCode) {
		t.Fatalf("VerifyCode(expired) error = %v, want ErrInvalidCode", err)
	}
}
