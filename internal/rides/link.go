package rides

import (
	"context"
	"net/url"
	"strings"
)

type RideLink struct {
	ID        string `json:"id"`
	RideID    string `json:"rideId"`
	Label     string `json:"label"`
	URL       string `json:"url"`
	Type      string `json:"type"`
	Required  bool   `json:"required"`
	SortOrder int    `json:"sortOrder"`
}

type RideLinkInput struct {
	Label     string `json:"label"`
	URL       string `json:"url"`
	Type      string `json:"type"`
	Required  bool   `json:"required"`
	SortOrder int    `json:"sortOrder"`
}

type RideLinkStore interface {
	ListLinks(context.Context, string, string, bool) ([]RideLink, error)
	CreateLink(context.Context, string, string, RideLinkInput, bool) (RideLink, error)
	UpdateLink(context.Context, string, string, string, RideLinkInput, bool) (RideLink, error)
	DeleteLink(context.Context, string, string, string, bool) error
}

func normalizeRideLinkInput(input RideLinkInput) (RideLinkInput, error) {
	input.Label = strings.TrimSpace(input.Label)
	input.URL = strings.TrimSpace(input.URL)
	input.Type = strings.ToLower(strings.TrimSpace(input.Type))
	if input.Label == "" || len(input.Label) > 100 || input.URL == "" || len(input.URL) > 1000 || input.SortOrder < 0 || input.SortOrder > 10_000 {
		return RideLinkInput{}, ErrInvalidInput
	}
	parsed, err := url.ParseRequestURI(input.URL)
	if err != nil || (parsed.Scheme != "https" && parsed.Scheme != "http") || parsed.Host == "" {
		return RideLinkInput{}, ErrInvalidInput
	}
	if input.Type != "update" && input.Type != "waiver" && input.Type != "registration" && input.Type != "membership" {
		return RideLinkInput{}, ErrInvalidInput
	}
	return input, nil
}
