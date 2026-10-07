package mapsettings

import (
	"context"
	"errors"
	"strings"
)

var (
	ErrForbidden    = errors.New("map settings access denied")
	ErrInvalidInput = errors.New("invalid map settings")
)

type Defaults struct {
	Style       string `json:"style"`
	Dimension   string `json:"dimension"`
	LightPreset string `json:"lightPreset"`
}

type Store interface {
	Get(context.Context) (Defaults, error)
	Update(context.Context, Defaults) (Defaults, error)
}

type Service struct{ store Store }

func NewService(store Store) *Service { return &Service{store: store} }

func (service *Service) Get(ctx context.Context) (Defaults, error) {
	return service.store.Get(ctx)
}

func (service *Service) Update(ctx context.Context, input Defaults, platformAdmin bool) (Defaults, error) {
	if !platformAdmin {
		return Defaults{}, ErrForbidden
	}
	input.Style = strings.ToLower(strings.TrimSpace(input.Style))
	input.Dimension = strings.ToLower(strings.TrimSpace(input.Dimension))
	input.LightPreset = strings.ToLower(strings.TrimSpace(input.LightPreset))
	if !oneOf(input.Style, "streets", "outdoors", "light", "dark", "satellite") ||
		!oneOf(input.Dimension, "2d", "3d") || !oneOf(input.LightPreset, "day", "dusk", "night") {
		return Defaults{}, ErrInvalidInput
	}
	return service.store.Update(ctx, input)
}

func oneOf(value string, allowed ...string) bool {
	for _, candidate := range allowed {
		if value == candidate {
			return true
		}
	}
	return false
}
