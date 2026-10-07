package mapsettings

import (
	"context"
	"errors"
	"testing"
)

type storeStub struct{ input Defaults }

func (*storeStub) Get(context.Context) (Defaults, error) { return Defaults{Style: "outdoors"}, nil }
func (store *storeStub) Update(_ context.Context, input Defaults) (Defaults, error) {
	store.input = input
	return input, nil
}

func TestUpdateRequiresAdminAndValidValues(t *testing.T) {
	store := &storeStub{}
	service := NewService(store)
	if _, err := service.Update(context.Background(), Defaults{Style: "outdoors", Dimension: "2d", LightPreset: "day"}, false); !errors.Is(err, ErrForbidden) {
		t.Fatalf("Update() error = %v, want ErrForbidden", err)
	}
	if _, err := service.Update(context.Background(), Defaults{Style: "paper", Dimension: "2d", LightPreset: "day"}, true); !errors.Is(err, ErrInvalidInput) {
		t.Fatalf("Update() error = %v, want ErrInvalidInput", err)
	}
	if _, err := service.Update(context.Background(), Defaults{Style: " OUTDOORS ", Dimension: "2D", LightPreset: "DAY"}, true); err != nil {
		t.Fatalf("Update() error = %v", err)
	}
	if store.input.Style != "outdoors" || store.input.Dimension != "2d" || store.input.LightPreset != "day" {
		t.Fatalf("normalized defaults = %#v", store.input)
	}
}
