package auth

import (
	"context"
	"crypto/subtle"
	"errors"
	"fmt"
	"net/mail"
	"time"
)

var (
	ErrInvalidEmail   = errors.New("invalid email address")
	ErrInvalidCode    = errors.New("invalid or expired login code")
	ErrInvalidSession = errors.New("invalid or expired session")
)

type User struct {
	ID    string
	Email string
}

type Store interface {
	IssueLoginCode(context.Context, string, []byte, time.Time) (string, error)
	InvalidateLoginCode(context.Context, string) error
	Authenticate(context.Context, string, []byte, []byte, time.Time, time.Time) (User, error)
	UserForSession(context.Context, []byte, time.Time) (User, error)
	RevokeSession(context.Context, []byte) error
}

type Sender interface {
	SendLoginCode(context.Context, string, string) error
}

type Config struct {
	CodeTTL    time.Duration
	SessionTTL time.Duration
	Now        func() time.Time
}

type Service struct {
	store      Store
	sender     Sender
	codeTTL    time.Duration
	sessionTTL time.Duration
	now        func() time.Time
}

func NewService(store Store, sender Sender, config Config) *Service {
	codeTTL := config.CodeTTL
	if codeTTL <= 0 {
		codeTTL = 10 * time.Minute
	}
	sessionTTL := config.SessionTTL
	if sessionTTL <= 0 {
		sessionTTL = 30 * 24 * time.Hour
	}
	now := config.Now
	if now == nil {
		now = time.Now
	}
	return &Service{store: store, sender: sender, codeTTL: codeTTL, sessionTTL: sessionTTL, now: now}
}

func (service *Service) RequestCode(ctx context.Context, rawEmail string) (string, error) {
	email, err := NormalizeAndValidateEmail(rawEmail)
	if err != nil {
		return "", err
	}
	code, err := NewLoginCode()
	if err != nil {
		return "", err
	}
	hash := HashSecret(code)
	codeID, err := service.store.IssueLoginCode(ctx, email, hash[:], service.now().Add(service.codeTTL))
	if err != nil {
		return "", fmt.Errorf("issue login code: %w", err)
	}
	if err := service.sender.SendLoginCode(ctx, email, code); err != nil {
		// Delivery may fail because the browser disconnected. Cleanup must still
		// invalidate the code, with a bounded deadline of its own.
		cleanupCtx, cancel := context.WithTimeout(context.WithoutCancel(ctx), 5*time.Second)
		defer cancel()
		if invalidateErr := service.store.InvalidateLoginCode(cleanupCtx, codeID); invalidateErr != nil {
			return "", errors.Join(fmt.Errorf("send login code: %w", err), fmt.Errorf("invalidate undelivered code: %w", invalidateErr))
		}
		return "", fmt.Errorf("send login code: %w", err)
	}
	return email, nil
}

func (service *Service) VerifyCode(ctx context.Context, rawEmail, code string) (User, string, error) {
	email, err := NormalizeAndValidateEmail(rawEmail)
	if err != nil || len(code) != loginCodeDigits {
		return User{}, "", ErrInvalidCode
	}
	codeHash := HashSecret(code)
	token, err := NewSessionToken()
	if err != nil {
		return User{}, "", err
	}
	tokenHash := HashSecret(token)
	now := service.now()
	user, err := service.store.Authenticate(ctx, email, codeHash[:], tokenHash[:], now, now.Add(service.sessionTTL))
	if err != nil {
		return User{}, "", err
	}
	return user, token, nil
}

// DevelopmentLogin creates a normal revocable session without delivering a
// code. Callers must guard this method behind explicit local configuration.
func (service *Service) DevelopmentLogin(ctx context.Context, rawEmail string) (User, string, error) {
	email, err := NormalizeAndValidateEmail(rawEmail)
	if err != nil {
		return User{}, "", err
	}
	code, err := NewLoginCode()
	if err != nil {
		return User{}, "", err
	}
	hash := HashSecret(code)
	if _, err := service.store.IssueLoginCode(ctx, email, hash[:], service.now().Add(service.codeTTL)); err != nil {
		return User{}, "", fmt.Errorf("issue development login code: %w", err)
	}
	return service.VerifyCode(ctx, email, code)
}

func (service *Service) UserForToken(ctx context.Context, token string) (User, error) {
	if token == "" {
		return User{}, ErrInvalidSession
	}
	hash := HashSecret(token)
	return service.store.UserForSession(ctx, hash[:], service.now())
}

func (service *Service) RevokeToken(ctx context.Context, token string) error {
	if token == "" {
		return nil
	}
	hash := HashSecret(token)
	return service.store.RevokeSession(ctx, hash[:])
}

// NormalizeAndValidateEmail rejects display names and malformed email addresses.
func NormalizeAndValidateEmail(raw string) (string, error) {
	email := NormalizeEmail(raw)
	if email == "" || len(email) > 254 {
		return "", ErrInvalidEmail
	}
	address, err := mail.ParseAddress(email)
	if err != nil || address.Address != email {
		return "", ErrInvalidEmail
	}
	return email, nil
}

func secretsMatch(left, right []byte) bool {
	return len(left) == len(right) && subtle.ConstantTimeCompare(left, right) == 1
}
