package auth

import (
	"context"
	"fmt"
	"log/slog"
	"net/http"
	"time"

	resend "github.com/resend/resend-go/v2"
)

type ResendSender struct {
	client  *resend.Client
	from    string
	codeTTL time.Duration
}

// NewResendSender states codeTTL in the email, so it must match the service's CodeTTL.
func NewResendSender(apiKey, from string, codeTTL time.Duration) *ResendSender {
	httpClient := &http.Client{Timeout: 10 * time.Second}
	return &ResendSender{client: resend.NewCustomClient(httpClient, apiKey), from: from, codeTTL: codeTTL}
}

// expiryText describes a code lifetime in whole minutes or hours, rounding up
// so the email never promises less time than the code actually has.
func expiryText(ttl time.Duration) string {
	minutes := int((ttl + time.Minute - 1) / time.Minute)
	unit, count := "minute", max(1, minutes)
	if count >= 60 && count%60 == 0 {
		unit, count = "hour", count/60
	}
	if count != 1 {
		unit += "s"
	}
	return fmt.Sprintf("%d %s", count, unit)
}

func (sender *ResendSender) SendLoginCode(ctx context.Context, email, code string) error {
	_, err := sender.client.Emails.SendWithContext(ctx, &resend.SendEmailRequest{
		From:    sender.from,
		To:      []string{email},
		Subject: "Your sign-in code",
		Text:    fmt.Sprintf("Your sign-in code is %s. It expires in %s.\n\nIf you didn't request this code, you can ignore this email.", code, expiryText(sender.codeTTL)),
	})
	if err != nil {
		return fmt.Errorf("resend: %w", err)
	}
	return nil
}

type DevelopmentSender struct {
	logger *slog.Logger
}

func NewDevelopmentSender(logger *slog.Logger) *DevelopmentSender {
	return &DevelopmentSender{logger: logger}
}

func (sender *DevelopmentSender) SendLoginCode(_ context.Context, email, code string) error {
	sender.logger.Info("development login code", "email", email, "code", code)
	return nil
}
