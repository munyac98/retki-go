package rides

import (
	"context"
	"errors"
	"testing"
)

type rideLinkStoreStub struct {
	*rideStoreStub
	input RideLinkInput
}

func (*rideLinkStoreStub) ListLinks(context.Context, string, string, bool) ([]RideLink, error) {
	return nil, nil
}

func (store *rideLinkStoreStub) CreateLink(_ context.Context, _, _ string, input RideLinkInput, _ bool) (RideLink, error) {
	store.input = input
	return RideLink{Label: input.Label}, nil
}

func (*rideLinkStoreStub) UpdateLink(context.Context, string, string, string, RideLinkInput, bool) (RideLink, error) {
	return RideLink{}, nil
}

func (*rideLinkStoreStub) DeleteLink(context.Context, string, string, string, bool) error { return nil }

func TestCreateLinkNormalizesAndValidatesURL(t *testing.T) {
	store := &rideLinkStoreStub{rideStoreStub: &rideStoreStub{}}
	service := NewService(store)
	_, err := service.CreateLink(context.Background(), "user", "ride", RideLinkInput{
		Label: " Waiver ", URL: " https://example.com/waiver ", Type: "WAIVER", Required: true,
	}, false)
	if err != nil {
		t.Fatalf("CreateLink() error = %v", err)
	}
	if store.input.Label != "Waiver" || store.input.Type != "waiver" || store.input.URL != "https://example.com/waiver" {
		t.Fatalf("normalized input = %#v", store.input)
	}

	for _, input := range []RideLinkInput{
		{Label: "Waiver", URL: "javascript:alert(1)", Type: "waiver"},
		{Label: "Waiver", URL: "https://example.com", Type: "unknown"},
		{Label: "", URL: "https://example.com", Type: "waiver"},
	} {
		if _, err := service.CreateLink(context.Background(), "user", "ride", input, false); !errors.Is(err, ErrInvalidInput) {
			t.Fatalf("CreateLink(%#v) error = %v, want ErrInvalidInput", input, err)
		}
	}
}
