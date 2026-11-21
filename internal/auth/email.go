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
	client *resend.Client
	from   string
}

func NewResendSender(apiKey, from string) *ResendSender {
	httpClient := &http.Client{Timeout: 10 * time.Second}
	return &ResendSender{client: resend.NewCustomClient(httpClient, apiKey), from: from}
}

func (sender *ResendSender) SendLoginCode(ctx context.Context, email, code string) error {
	_, err := sender.client.Emails.SendWithContext(ctx, &resend.SendEmailRequest{
		From:    sender.from,
		To:      []string{email},
		Subject: "Your sign-in code",
		Text:    fmt.Sprintf("Your sign-in code is %s. It expires in 10 minutes.\n\nIf you didn't request this code, you can ignore this email.", code),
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
