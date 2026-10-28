package routes

import (
	"context"
	"encoding/json"
	"errors"
	"path/filepath"
	"regexp"
	"strings"

	"github.com/gosimple/slug"
)

var creationKeyPattern = regexp.MustCompile(`^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$`)

var (
	ErrConflict     = errors.New("route changed since it was opened")
	ErrForbidden    = errors.New("route access denied")
	ErrInvalidInput = errors.New("invalid route details")
	ErrNoRoute      = errors.New("routing engine found no route")
	ErrUnavailable  = errors.New("routing engine unavailable")
	ErrUnsupported  = errors.New("routing engine does not support this ride type")
)

type Point struct {
	Latitude     float64 `json:"lat"`
	Longitude    float64 `json:"lng"`
	Elevation    float64 `json:"elevation,omitempty"`
	hasElevation bool
}

type SnappedRoute struct {
	Surface            *SurfaceReport `json:"surface,omitempty"`
	Points             []Point        `json:"points"`
	DistanceM          int            `json:"distanceMeters"`
	ElevationGain      int            `json:"elevationGainMeters"`
	ElevationAvailable bool           `json:"elevationAvailable"`
}

type Engine interface {
	Snap(context.Context, []Point, string) (SnappedRoute, error)
}

const MaxRouteWaypoints = 50

var routeGuideColor = regexp.MustCompile(`^#[0-9a-fA-F]{6}$`)

type RouteGuide struct {
	ID    string `json:"id"`
	Label string `json:"label"`
	Color string `json:"color"`
}

type RouteSection struct {
	ID      string  `json:"id"`
	GuideID string  `json:"guideId"`
	Label   string  `json:"label,omitempty"`
	StartM  float64 `json:"startM"`
	EndM    float64 `json:"endM"`
}

type RouteMarker struct {
	ID        string  `json:"id"`
	Type      string  `json:"type"`
	DistanceM float64 `json:"distanceM"`
	Label     string  `json:"label,omitempty"`
}

type RouteAppearance struct {
	Color         string `json:"color"`
	Width         int    `json:"width"`
	DirectionIcon string `json:"directionIcon"`
	Pattern       string `json:"pattern,omitempty"`
	Gradient      string `json:"gradient,omitempty"`
}

type RouteAnnotations struct {
	Circuits   []RouteCircuit   `json:"circuits,omitempty"`
	Laps       int              `json:"laps,omitempty"`
	Surface    *SurfaceReport   `json:"surface,omitempty"`
	Version    int              `json:"version"`
	Appearance *RouteAppearance `json:"appearance,omitempty"`
	Guides     []RouteGuide     `json:"guides"`
	Sections   []RouteSection   `json:"sections"`
	Markers    []RouteMarker    `json:"markers"`
}

type SavedRoute struct {
	CreationKey    string `json:"-"`
	Revision       int64
	ID             string
	RideID         string
	Name           string
	RideType       string
	SourceType     string
	Geometry       json.RawMessage
	Waypoints      json.RawMessage
	Annotations    json.RawMessage
	Variants       json.RawMessage
	VariantID      string `json:",omitempty"`
	DistanceM      int
	ElevationGainM int
	Filename       string
	ExternalURL    string
	UsageCount     int
	// OptionCount is the number of route options (A/B variants), loaded only for route lists.
	OptionCount int
}

// URLSlug keeps organizer links readable while retaining a short stable suffix
// so two routes with the same name never collide.
func (route SavedRoute) URLSlug() string {
	base := slug.Make(route.Name)
	if base == "" {
		base = "route"
	}
	suffix := strings.ReplaceAll(route.ID, "-", "")
	if len(suffix) > 8 {
		suffix = suffix[len(suffix)-8:]
	}
	return base + "-" + suffix
}

type Store interface {
	CountForRide(context.Context, string, string, bool) (int, error)
	ListMetadataByID(context.Context, string, string, []string, bool) ([]SavedRoute, error)
	ListLibrary(context.Context, string, string, bool, LibraryQuery) (LibraryPage, error)
	ResolveReference(context.Context, string, string, string, bool) (SavedRoute, error)
	ListForRide(context.Context, string, string, bool) ([]SavedRoute, error)
	GetForRide(context.Context, string, string, string, bool) (SavedRoute, error)
	Create(context.Context, string, string, SavedRoute, bool) (SavedRoute, error)
	Update(context.Context, string, string, string, string, string, bool) (SavedRoute, error)
	UpdateGPX(context.Context, string, string, string, SavedRoute, bool) (SavedRoute, error)
	UpdateDrawn(context.Context, string, string, string, SavedRoute, bool) (SavedRoute, error)
	Archive(context.Context, string, string, string, bool) error
	DateOptionIDs(context.Context, string, string, string, bool) ([]string, error)
	SetDateOptions(context.Context, string, string, string, string, []string, bool) error
	GetForDownload(context.Context, string, string, string, bool) (SavedRoute, error)
}

func (service *Service) DownloadGPX(ctx context.Context, viewerID, rideSlug, routeID string, platformAdmin bool, variantID ...string) (SavedRoute, []byte, error) {
	route, err := service.Preview(ctx, viewerID, rideSlug, routeID, platformAdmin)
	if err != nil {
		return SavedRoute{}, nil, err
	}
	if route.SourceType == "external" || len(route.Geometry) == 0 {
		return SavedRoute{}, nil, ErrUnsupported
	}
	if len(variantID) > 0 && variantID[0] != "" {
		route, err = route.WithVariant(variantID[0])
		if err != nil {
			return SavedRoute{}, nil, err
		}
	}
	data, err := encodeGPX(route)
	return route, data, err
}

func (service *Service) Preview(ctx context.Context, viewerID, rideSlug, routeID string, platformAdmin bool) (SavedRoute, error) {
	rideSlug = strings.TrimSpace(rideSlug)
	routeID = strings.TrimSpace(routeID)
	if rideSlug == "" || routeID == "" {
		return SavedRoute{}, ErrInvalidInput
	}
	route, err := service.store.GetForDownload(ctx, viewerID, rideSlug, routeID, platformAdmin)
	return route, err
}

type Service struct {
	store  Store
	engine Engine
}

func NewService(store Store, engine Engine) *Service {
	return &Service{store: store, engine: engine}
}

func (service *Service) CountForRide(ctx context.Context, userID, rideID string, platformAdmin bool) (int, error) {
	return service.store.CountForRide(ctx, userID, rideID, platformAdmin)
}

func (service *Service) ListForRide(ctx context.Context, userID, rideID string, platformAdmin bool) ([]SavedRoute, error) {
	return service.store.ListForRide(ctx, userID, rideID, platformAdmin)
}

func (service *Service) GetForRide(ctx context.Context, userID, rideID, routeID string, platformAdmin bool) (SavedRoute, error) {
	if strings.TrimSpace(rideID) == "" || strings.TrimSpace(routeID) == "" {
		return SavedRoute{}, ErrInvalidInput
	}
	return service.store.GetForRide(ctx, userID, rideID, routeID, platformAdmin)
}

func (service *Service) Archive(ctx context.Context, userID, rideID, routeID string, platformAdmin bool) error {
	if strings.TrimSpace(rideID) == "" || strings.TrimSpace(routeID) == "" {
		return ErrInvalidInput
	}
	return service.store.Archive(ctx, userID, rideID, routeID, platformAdmin)
}

func (service *Service) Update(ctx context.Context, userID, rideID, routeID, name, rideType string, platformAdmin bool) (SavedRoute, error) {
	if strings.TrimSpace(rideID) == "" || strings.TrimSpace(routeID) == "" {
		return SavedRoute{}, ErrInvalidInput
	}
	name, rideType, err := normalizeMetadata(name, rideType)
	if err != nil {
		return SavedRoute{}, err
	}
	existing, err := service.store.GetForRide(ctx, userID, rideID, routeID, platformAdmin)
	if err != nil {
		return SavedRoute{}, err
	}
	var envelope RouteVariants
	if json.Unmarshal(existing.Variants, &envelope) == nil && envelope.Version == 2 {
		projection, err := updateMapperMetadata(envelope.MapperDocument, name, rideType)
		if err != nil {
			return SavedRoute{}, err
		}
		return service.UpdateDrawn(ctx, userID, rideID, routeID, projection.Name, projection.RideType, projection.Points, projection.Waypoints, projection.Annotations, existing.Revision, platformAdmin, projection.Variants)
	}
	return service.store.Update(ctx, userID, rideID, routeID, name, rideType, platformAdmin)
}

func (service *Service) UploadGPX(ctx context.Context, userID, rideID, name, rideType, filename string, data []byte, platformAdmin bool) (SavedRoute, error) {
	var err error
	name, rideType, err = normalizeMetadata(name, rideType)
	if err != nil {
		return SavedRoute{}, err
	}
	filename = filepath.Base(filename)
	if len(filename) > 255 {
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

func (service *Service) ReplaceGPX(ctx context.Context, userID, rideID, routeID, name, rideType, filename string, data []byte, platformAdmin bool) (SavedRoute, error) {
	if strings.TrimSpace(rideID) == "" || strings.TrimSpace(routeID) == "" {
		return SavedRoute{}, ErrInvalidInput
	}
	name, rideType, err := normalizeMetadata(name, rideType)
	if err != nil {
		return SavedRoute{}, err
	}
	filename = filepath.Base(filename)
	if filename == "." || len(filename) > 255 {
		return SavedRoute{}, ErrInvalidInput
	}
	parsed, err := parseGPX(data)
	if err != nil {
		return SavedRoute{}, err
	}
	return service.store.UpdateGPX(ctx, userID, rideID, routeID, SavedRoute{
		Name: name, RideType: rideType, SourceType: "gpx", Geometry: parsed.Geometry,
		DistanceM: parsed.DistanceM, ElevationGainM: parsed.ElevationGain, Filename: filename,
	}, platformAdmin)
}

func (service *Service) DateOptionIDs(ctx context.Context, userID, rideID, dateID string, platformAdmin bool) ([]string, error) {
	if strings.TrimSpace(rideID) == "" || strings.TrimSpace(dateID) == "" {
		return nil, ErrInvalidInput
	}
	return service.store.DateOptionIDs(ctx, userID, rideID, dateID, platformAdmin)
}

func (service *Service) SetDateOptions(ctx context.Context, userID, rideID, dateID, primaryRouteID string, alternateRouteIDs []string, platformAdmin bool) error {
	if strings.TrimSpace(dateID) == "" || strings.TrimSpace(primaryRouteID) == "" || len(alternateRouteIDs) > 5 {
		return ErrInvalidInput
	}
	seen := map[string]bool{primaryRouteID: true}
	for index, routeID := range alternateRouteIDs {
		alternateRouteIDs[index] = strings.TrimSpace(routeID)
		if alternateRouteIDs[index] == "" || seen[alternateRouteIDs[index]] {
			return ErrInvalidInput
		}
		seen[alternateRouteIDs[index]] = true
	}
	return service.store.SetDateOptions(ctx, userID, rideID, dateID, primaryRouteID, alternateRouteIDs, platformAdmin)
}

func (service *Service) Snap(ctx context.Context, points []Point, rideType string) (SnappedRoute, error) {
	if !validRideType(rideType) || len(points) < 2 || len(points) > MaxRouteWaypoints || service.engine == nil {
		return SnappedRoute{}, ErrInvalidInput
	}
	for _, point := range points {
		if !validPoint(point) {
			return SnappedRoute{}, ErrInvalidInput
		}
	}
	return service.engine.Snap(ctx, points, rideType)
}

func (service *Service) SaveDrawn(ctx context.Context, userID, rideID, name, rideType string, points, waypoints []Point, annotations json.RawMessage, creationKey string, platformAdmin bool, variants ...json.RawMessage) (SavedRoute, error) {
	var err error
	name, rideType, err = normalizeMetadata(name, rideType)
	if err != nil || (creationKey != "" && !creationKeyPattern.MatchString(creationKey)) || !validDrawnPoints(points, waypoints) {
		return SavedRoute{}, ErrInvalidInput
	}
	geometry, err := encodeGeometry(points)
	if err != nil {
		return SavedRoute{}, err
	}
	waypointData, err := json.Marshal(waypoints)
	if err != nil {
		return SavedRoute{}, err
	}
	annotations, err = normalizeDrawnAnnotations(annotations, points)
	if err != nil {
		return SavedRoute{}, err
	}
	variantData, err := normalizeVariants(variants, name, rideType, points, waypoints, annotations)
	if err != nil {
		return SavedRoute{}, err
	}
	distance, elevation := circuitMetrics(points, annotations)
	return service.store.Create(ctx, userID, rideID, SavedRoute{
		CreationKey: creationKey,
		Name:        name, RideType: rideType, SourceType: "drawn", Geometry: geometry, Waypoints: waypointData, Annotations: annotations, Variants: variantData,
		DistanceM: distance, ElevationGainM: elevation,
	}, platformAdmin)
}

func (service *Service) UpdateDrawn(ctx context.Context, userID, rideID, routeID, name, rideType string, points, waypoints []Point, annotations json.RawMessage, revision int64, platformAdmin bool, variants ...json.RawMessage) (SavedRoute, error) {
	name, rideType, err := normalizeMetadata(name, rideType)
	if err != nil || strings.TrimSpace(routeID) == "" || !validDrawnPoints(points, waypoints) {
		return SavedRoute{}, ErrInvalidInput
	}
	geometry, err := encodeGeometry(points)
	if err != nil {
		return SavedRoute{}, err
	}
	waypointData, err := json.Marshal(waypoints)
	if err != nil {
		return SavedRoute{}, err
	}
	annotations, err = normalizeDrawnAnnotations(annotations, points)
	if err != nil {
		return SavedRoute{}, err
	}
	variantData, err := normalizeVariants(variants, name, rideType, points, waypoints, annotations)
	if err != nil {
		return SavedRoute{}, err
	}
	distance, elevation := circuitMetrics(points, annotations)
	return service.store.UpdateDrawn(ctx, userID, rideID, routeID, SavedRoute{
		Revision: revision,
		Name:     name, RideType: rideType, SourceType: "drawn", Geometry: geometry, Waypoints: waypointData, Annotations: annotations, Variants: variantData,
		DistanceM: distance, ElevationGainM: elevation,
	}, platformAdmin)
}

func normalizeAnnotations(raw json.RawMessage) (json.RawMessage, error) {
	if len(raw) == 0 {
		raw = json.RawMessage(`{"version":2,"guides":[],"sections":[],"markers":[]}`)
	}
	var annotations RouteAnnotations
	if err := json.Unmarshal(raw, &annotations); err != nil || annotations.Version != 2 ||
		(annotations.Laps < 0 || annotations.Laps > maxCircuitLaps) || len(annotations.Circuits) > maxCircuitSections || !validSurfaceReport(annotations.Surface) || len(annotations.Guides) > 12 || len(annotations.Sections) > 30 || len(annotations.Markers) > 50 {
		return nil, ErrInvalidInput
	}
	if annotations.Appearance != nil && (!routeGuideColor.MatchString(annotations.Appearance.Color) ||
		annotations.Appearance.Width < 3 || annotations.Appearance.Width > 9 ||
		!validDirectionIcon(annotations.Appearance.DirectionIcon) ||
		!validAppearanceChoice(annotations.Appearance.Pattern, "solid", "dashed", "dotted") ||
		!validAppearanceChoice(annotations.Appearance.Gradient, "none", "sunset", "ocean", "forest")) {
		return nil, ErrInvalidInput
	}
	for _, guide := range annotations.Guides {
		if len(guide.ID) == 0 || len(guide.ID) > 64 || len(strings.TrimSpace(guide.Label)) == 0 ||
			len(strings.TrimSpace(guide.Label)) > 32 || !routeGuideColor.MatchString(guide.Color) {
			return nil, ErrInvalidInput
		}
	}
	for _, section := range annotations.Sections {
		if len(section.ID) == 0 || len(section.ID) > 64 || len(section.GuideID) == 0 || len(section.GuideID) > 64 ||
			len(strings.TrimSpace(section.Label)) > 80 || section.StartM < 0 || section.EndM <= section.StartM {
			return nil, ErrInvalidInput
		}
	}
	for _, marker := range annotations.Markers {
		if len(marker.ID) == 0 || len(marker.ID) > 64 || !validRouteMarkerType(marker.Type) ||
			marker.DistanceM < 0 || len(strings.TrimSpace(marker.Label)) > 80 {
			return nil, ErrInvalidInput
		}
	}
	encoded, err := json.Marshal(annotations)
	return encoded, err
}

func validAppearanceChoice(value string, choices ...string) bool {
	if value == "" {
		return true
	}
	for _, choice := range choices {
		if value == choice {
			return true
		}
	}
	return false
}

func validDirectionIcon(icon string) bool {
	switch icon {
	case "chevron", "arrow", "triangle", "none":
		return true
	default:
		return false
	}
}

func validRouteMarkerType(markerType string) bool {
	switch markerType {
	case "REGROUP", "WATER", "CAUTION":
		return true
	default:
		return false
	}
}

func validDrawnPoints(points, waypoints []Point) bool {
	if len(points) < 2 || len(points) > 10000 || len(waypoints) < 2 || len(waypoints) > MaxRouteWaypoints {
		return false
	}
	for _, point := range append(points, waypoints...) {
		if !validPoint(point) {
			return false
		}
	}
	return true
}

func normalizeMetadata(name, rideType string) (string, string, error) {
	name = strings.TrimSpace(name)
	rideType = strings.TrimSpace(rideType)
	if name == "" || len(name) > 100 {
		return "", "", ErrInvalidInput
	}
	if !validRideType(rideType) {
		return "", "", ErrInvalidInput
	}
	return name, rideType, nil
}

func validRideType(rideType string) bool {
	switch rideType {
	case "road", "gravel", "mountain_bike":
		return true
	default:
		return false
	}
}
