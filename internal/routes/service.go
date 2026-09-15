package routes

import (
	"context"
	"encoding/json"
	"errors"
	"path/filepath"
	"strings"
)

var (
	ErrForbidden    = errors.New("route access denied")
	ErrInvalidInput = errors.New("invalid route details")
)

type SavedRoute struct {
	ID             string
	RideID         string
	Name           string
	RideType       string
	SourceType     string
	Geometry       json.RawMessage
	DistanceM      int
	ElevationGainM int
	Filename       string
}

type Store interface {
	ListForRide(context.Context, string, string, bool) ([]SavedRoute, error)
	Create(context.Context, string, string, SavedRoute, bool) (SavedRoute, error)
	AttachToDate(context.Context, string, string, string, string, bool) error
	GetForDownload(context.Context, string, string, string, bool) (SavedRoute, error)
}

func (service *Service) DownloadGPX(ctx context.Context, viewerID, rideSlug, routeID string, platformAdmin bool) (SavedRoute, []byte, error) {
	if strings.TrimSpace(rideSlug) == "" || strings.TrimSpace(routeID) == "" {
		return SavedRoute{}, nil, ErrInvalidInput
	}
	route, err := service.store.GetForDownload(ctx, viewerID, rideSlug, routeID, platformAdmin)
	if err != nil {
		return SavedRoute{}, nil, err
	}
	data, err := encodeGPX(route)
	return route, data, err
}

type Service struct {
	store Store
}

func NewService(store Store) *Service {
	return &Service{store: store}
}

func (service *Service) ListForRide(ctx context.Context, userID, rideID string, platformAdmin bool) ([]SavedRoute, error) {
	return service.store.ListForRide(ctx, userID, rideID, platformAdmin)
}

func (service *Service) UploadGPX(ctx context.Context, userID, rideID, name, rideType, filename string, data []byte, platformAdmin bool) (SavedRoute, error) {
	name = strings.TrimSpace(name)
	rideType = strings.TrimSpace(rideType)
	filename = filepath.Base(filename)
	if name == "" || len(name) > 100 || len(filename) > 255 ||
		(rideType != "road" && rideType != "gravel" && rideType != "mountain_bike") {
		return SavedRoute{}, ErrInvalidInput
	}
	parsed, err := parseGPX(data)
	if err != nil {
		return SavedRoute{}, err
	}
	return service.store.Create(ctx, userID, rideID, SavedRoute{
		Name: name, RideType: rideType, SourceType: "gpx", Geometry: parsed.Geometry,
		DistanceM: parsed.DistanceM, ElevationGainM: parsed.ElevationGain, Filename: filename,
	}, platformAdmin)
}

func (service *Service) AttachToDate(ctx context.Context, userID, rideID, dateID, routeID string, platformAdmin bool) error {
	if dateID == "" || routeID == "" {
		return ErrInvalidInput
	}
	return service.store.AttachToDate(ctx, userID, rideID, dateID, routeID, platformAdmin)
}
