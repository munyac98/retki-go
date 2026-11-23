package routes

import (
	"context"
	"crypto/rand"
	"encoding/base32"
	"encoding/json"
	"errors"
	"regexp"
	"strings"
	"time"

	"github.com/gosimple/slug"
)

var creationKeyPattern = regexp.MustCompile(`^[0-9a-f]{8}-[0-9a-f]{4}-[45][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$`)

var (
	ErrConflict       = errors.New("route changed since it was opened")
	ErrForbidden      = errors.New("route access denied")
	ErrInvalidInput   = errors.New("invalid route details")
	ErrUnsuitableRoad = errors.New("connection is unsuitable for road cycling")
	ErrNoRoute        = errors.New("routing engine found no route")
	ErrUnavailable    = errors.New("routing engine unavailable")
	ErrUnsupported    = errors.New("routing engine does not support this ride type")
	ErrSlugTaken      = errors.New("public link is already taken")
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

// Routing requests are bounded separately from already-drawn route storage.
const MaxRouteWaypoints = 50
const MaxSavedRouteWaypoints = 600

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
	Name           string
	RideType       string
	Geometry       json.RawMessage
	Waypoints      json.RawMessage
	Annotations    json.RawMessage
	Variants       json.RawMessage
	VariantID      string `json:",omitempty"`
	DistanceM      int
	ElevationGainM int
	// Slug is assigned at first publish and kept afterwards so re-publishing
	// restores the same public link. Empty until published once.
	Slug        string
	PublishedAt *time.Time
	// PublicURL is the site-relative public page, "" unless published.
	PublicURL string
	// OptionCount is the number of route options (A/B variants), loaded only for route lists.
	OptionCount int
}

func (route SavedRoute) Published() bool { return route.PublishedAt != nil }

func publicURL(slug string, publishedAt *time.Time) string {
	if publishedAt == nil || slug == "" {
		return ""
	}
	return "/r/" + slug
}

type Store interface {
	ClaimGuestRoutes(context.Context, []byte, string) error
	ListLibrary(context.Context, Owner, LibraryQuery) (LibraryPage, error)
	Get(context.Context, Owner, string) (SavedRoute, error)
	GetPublicBySlug(context.Context, string) (SavedRoute, error)
	Create(context.Context, Owner, SavedRoute) (SavedRoute, error)
	UpdateDrawn(context.Context, Owner, string, SavedRoute) (SavedRoute, error)
	Archive(context.Context, Owner, string) error
	SetPublished(context.Context, Owner, string, bool, string) (SavedRoute, error)
}

type Service struct {
	guestHash []byte
	store     Store
	engine    Engine
}

func NewService(store Store, engine Engine) *Service {
	return &Service{store: store, engine: engine}
}

func (service *Service) Get(ctx context.Context, userID, routeID string) (SavedRoute, error) {
	if strings.TrimSpace(routeID) == "" {
		return SavedRoute{}, ErrInvalidInput
	}
	return service.store.Get(ctx, service.owner(userID), routeID)
}

// GetPublicBySlug returns a published route; unpublished or unknown slugs are
// indistinguishable (ErrForbidden) so links never leak private routes.
func (service *Service) GetPublicBySlug(ctx context.Context, slug string) (SavedRoute, error) {
	slug = strings.TrimSpace(slug)
	if slug == "" {
		return SavedRoute{}, ErrInvalidInput
	}
	return service.store.GetPublicBySlug(ctx, slug)
}

// GPX encodes one variant of a route for download. An empty variantID keeps
// the primary path.
func GPX(route SavedRoute, variantID string) (SavedRoute, []byte, error) {
	if len(route.Geometry) == 0 {
		return SavedRoute{}, nil, ErrUnsupported
	}
	if variantID != "" {
		var err error
		if route, err = route.WithVariant(variantID); err != nil {
			return SavedRoute{}, nil, err
		}
	}
	data, err := encodeGPX(route)
	return route, data, err
}

func (service *Service) Archive(ctx context.Context, userID, routeID string) error {
	if strings.TrimSpace(routeID) == "" {
		return ErrInvalidInput
	}
	return service.store.Archive(ctx, service.owner(userID), routeID)
}

const slugAttempts = 5

// SetPublished toggles the public page. The slug is generated on first publish
// and retried on the rare suffix collision.
func (service *Service) SetPublished(ctx context.Context, userID, routeID string, published bool) (SavedRoute, error) {
	if strings.TrimSpace(routeID) == "" {
		return SavedRoute{}, ErrInvalidInput
	}
	route, err := service.store.Get(ctx, service.owner(userID), routeID)
	if err != nil {
		return SavedRoute{}, err
	}
	if !published || route.Slug != "" {
		return service.store.SetPublished(ctx, service.owner(userID), routeID, published, "")
	}
	for attempt := 0; attempt < slugAttempts; attempt++ {
		candidate, err := newSlug(route.Name)
		if err != nil {
			return SavedRoute{}, err
		}
		published, err := service.store.SetPublished(ctx, service.owner(userID), routeID, true, candidate)
		if !errors.Is(err, ErrSlugTaken) {
			return published, err
		}
	}
	return SavedRoute{}, ErrSlugTaken
}

var slugEncoding = base32.NewEncoding("abcdefghijklmnopqrstuvwxyz234567").WithPadding(base32.NoPadding)

// newSlug keeps links readable (slug of the name) with a short random suffix
// so two routes with the same name never collide.
func newSlug(name string) (string, error) {
	base := slug.Make(name)
	if base == "" {
		base = "route"
	}
	if len(base) > 60 {
		base = strings.TrimRight(base[:60], "-")
	}
	var raw [4]byte
	if _, err := rand.Read(raw[:]); err != nil {
		return "", err
	}
	return base + "-" + slugEncoding.EncodeToString(raw[:])[:6], nil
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

// SaveProjection stores a projected builder document as a new route.
func (service *Service) SaveProjection(ctx context.Context, userID string, projection MapperProjection, creationKey string) (SavedRoute, error) {
	if creationKey != "" && !creationKeyPattern.MatchString(creationKey) {
		return SavedRoute{}, ErrInvalidInput
	}
	route, err := projection.savedRoute()
	if err != nil {
		return SavedRoute{}, err
	}
	route.CreationKey = creationKey
	return service.store.Create(ctx, service.owner(userID), route)
}

// UpdateProjection replaces a saved route with a projected builder document.
func (service *Service) UpdateProjection(ctx context.Context, userID, routeID string, projection MapperProjection, revision int64) (SavedRoute, error) {
	if strings.TrimSpace(routeID) == "" {
		return SavedRoute{}, ErrInvalidInput
	}
	route, err := projection.savedRoute()
	if err != nil {
		return SavedRoute{}, err
	}
	route.Revision = revision
	return service.store.UpdateDrawn(ctx, service.owner(userID), routeID, route)
}

// drawnRoute validates and measures imported geometry into a storable row.
func drawnRoute(name, rideType string, points, waypoints []Point, annotations json.RawMessage) (SavedRoute, error) {
	name, rideType, err := normalizeMetadata(name, rideType)
	if err != nil || !validDrawnPoints(points, waypoints) {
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
	distance, elevation := circuitMetrics(points, annotations)
	return SavedRoute{
		Name: name, RideType: rideType, Geometry: geometry, Waypoints: waypointData, Annotations: annotations,
		DistanceM: distance, ElevationGainM: elevation,
	}, nil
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
		!validAppearanceChoice(annotations.Appearance.Pattern, "solid", "dashed", "dotted")) {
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
	if len(points) < 2 || len(points) > 10000 || len(waypoints) < 2 || len(waypoints) > MaxSavedRouteWaypoints {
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

// savedRoute stores a projection without re-deriving it: ProjectMapperDocument
// has already validated and normalized every field. A zero value is rejected.
func (projection MapperProjection) savedRoute() (SavedRoute, error) {
	if len(projection.variants) == 0 {
		return SavedRoute{}, ErrInvalidInput
	}
	geometry, err := encodeGeometry(projection.points)
	if err != nil {
		return SavedRoute{}, err
	}
	waypoints, err := json.Marshal(projection.waypoints)
	if err != nil {
		return SavedRoute{}, err
	}
	distance, elevation := circuitMetrics(projection.points, projection.annotations)
	return SavedRoute{
		Name: projection.name, RideType: projection.rideType, Geometry: geometry, Waypoints: waypoints,
		Annotations: projection.annotations, Variants: projection.variants, DistanceM: distance, ElevationGainM: elevation,
	}, nil
}
