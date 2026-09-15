package rides

import (
	"context"
	"errors"
	"fmt"
	"strings"

	"github.com/gosimple/slug"
)

var (
	ErrForbidden     = errors.New("ride access denied")
	ErrInvalidInput  = errors.New("invalid ride details")
	ErrSlugCollision = errors.New("ride slug already exists")
)

type Visibility string

const (
	VisibilityPublic   Visibility = "public"
	VisibilityUnlisted Visibility = "unlisted"
	VisibilityPrivate  Visibility = "private"
)

type Ride struct {
	ID          string
	Name        string
	Slug        string
	City        string
	Description string
	Visibility  Visibility
	Published   bool
	Owner       bool
}

type CreateInput struct {
	Name        string
	City        string
	Description string
	Visibility  Visibility
}

type Store interface {
	ListForUser(context.Context, string) ([]Ride, error)
	Create(context.Context, string, string, CreateInput) (Ride, error)
	GetForUser(context.Context, string, string, bool) (Ride, error)
}

type Service struct {
	store Store
}

func NewService(store Store) *Service {
	return &Service{store: store}
}

func (service *Service) ListForUser(ctx context.Context, userID string) ([]Ride, error) {
	return service.store.ListForUser(ctx, userID)
}

func (service *Service) Create(ctx context.Context, userID string, input CreateInput) (Ride, error) {
	input.Name = strings.TrimSpace(input.Name)
	input.City = strings.TrimSpace(input.City)
	input.Description = strings.TrimSpace(input.Description)
	if input.Name == "" || len(input.Name) > 100 || len(input.City) > 100 || len(input.Description) > 2000 {
		return Ride{}, ErrInvalidInput
	}
	if input.Visibility != VisibilityPublic && input.Visibility != VisibilityUnlisted && input.Visibility != VisibilityPrivate {
		return Ride{}, ErrInvalidInput
	}

	baseSlug := slug.Make(input.Name)
	if baseSlug == "" {
		return Ride{}, ErrInvalidInput
	}
	for suffix := 0; suffix < 100; suffix++ {
		candidate := baseSlug
		if suffix > 0 {
			candidate = fmt.Sprintf("%s-%d", baseSlug, suffix+1)
		}
		ride, err := service.store.Create(ctx, userID, candidate, input)
		if errors.Is(err, ErrSlugCollision) {
			continue
		}
		return ride, err
	}
	return Ride{}, ErrSlugCollision
}

func (service *Service) GetForUser(ctx context.Context, userID, rideID string, platformAdmin bool) (Ride, error) {
	return service.store.GetForUser(ctx, userID, rideID, platformAdmin)
}
