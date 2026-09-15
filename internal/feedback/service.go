package feedback

import (
	"context"
	"errors"
	"net/mail"
	"strings"
	"time"
)

var ErrInvalidInput = errors.New("invalid feedback")

type Message struct {
	ID        string
	Email     string
	Category  string
	Body      string
	PagePath  string
	CreatedAt time.Time
}

type Input struct {
	UserID   string
	Email    string
	Category string
	Body     string
	PagePath string
	Website  string
}

type Store interface {
	Create(context.Context, Input) error
	List(context.Context, int) ([]Message, error)
}

type Service struct {
	store Store
}

func NewService(store Store) *Service {
	return &Service{store: store}
}

func (service *Service) Submit(ctx context.Context, input Input) error {
	input.Email = strings.ToLower(strings.TrimSpace(input.Email))
	input.Category = strings.TrimSpace(input.Category)
	input.Body = strings.TrimSpace(input.Body)
	input.PagePath = strings.TrimSpace(input.PagePath)

	if input.Website != "" {
		return nil
	}
	if input.Category != "general" && input.Category != "incorrect_listing" && input.Category != "problem" {
		return ErrInvalidInput
	}
	if len(input.Body) < 10 || len(input.Body) > 2000 || len(input.PagePath) > 500 {
		return ErrInvalidInput
	}
	if input.PagePath != "" && !strings.HasPrefix(input.PagePath, "/") {
		return ErrInvalidInput
	}
	if input.Email != "" {
		address, err := mail.ParseAddress(input.Email)
		if err != nil || address.Address != input.Email || len(input.Email) > 254 {
			return ErrInvalidInput
		}
	}
	return service.store.Create(ctx, input)
}

func (service *Service) List(ctx context.Context, limit int) ([]Message, error) {
	if limit < 1 || limit > 200 {
		limit = 100
	}
	return service.store.List(ctx, limit)
}
