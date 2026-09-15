package feedback

import (
	"context"
	"errors"
	"testing"
)

type feedbackStoreStub struct {
	created []Input
}

func (store *feedbackStoreStub) Create(_ context.Context, input Input) error {
	store.created = append(store.created, input)
	return nil
}

func (*feedbackStoreStub) List(context.Context, int) ([]Message, error) { return nil, nil }

func TestSubmitDiscardsHoneypotWithoutWriting(t *testing.T) {
	store := &feedbackStoreStub{}
	service := NewService(store)

	err := service.Submit(context.Background(), Input{
		Category: "general",
		Body:     "This looks like valid feedback.",
		Website:  "https://spam.example",
	})
	if err != nil {
		t.Fatalf("Submit() error = %v", err)
	}
	if len(store.created) != 0 {
		t.Fatalf("created messages = %d, want 0", len(store.created))
	}
}

func TestSubmitValidatesAndNormalizesFeedback(t *testing.T) {
	store := &feedbackStoreStub{}
	service := NewService(store)
	input := Input{
		Email:    " Rider@Example.COM ",
		Category: " general ",
		Body:     "  The calendar needs a clearer date.  ",
		PagePath: " /discover ",
	}

	if err := service.Submit(context.Background(), input); err != nil {
		t.Fatalf("Submit() error = %v", err)
	}
	if len(store.created) != 1 {
		t.Fatalf("created messages = %d, want 1", len(store.created))
	}
	got := store.created[0]
	if got.Email != "rider@example.com" || got.Category != "general" || got.PagePath != "/discover" {
		t.Fatalf("stored input = %#v, want normalized fields", got)
	}

	if err := service.Submit(context.Background(), Input{Category: "general", Body: "too short"}); !errors.Is(err, ErrInvalidInput) {
		t.Fatalf("short feedback error = %v, want ErrInvalidInput", err)
	}
}
