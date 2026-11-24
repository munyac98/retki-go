package web

import (
	"crypto/sha256"
	"encoding/json"
	"errors"
	"fmt"
	"math"
	"net/http"
	"strings"

	routelib "github.com/munyac98/retki-go/internal/routes"
)

func (handlers authHandlers) routePreview(response http.ResponseWriter, request *http.Request) {
	response.Header().Set("Cache-Control", "no-store")
	service, userID, access := handlers.routeAccess(request)
	if !access {
		http.Error(response, "Sign in to view this route.", http.StatusUnauthorized)
		return
	}
	if handlers.currentUser(request) == nil && !handlers.limitRouteRequest(response, request, "route:guest-read", publicReadPolicy) {
		return
	}
	routeID := routeIDParam(request, "")
	if routeID == "" {
		http.NotFound(response, request)
		return
	}
	preview, err := service.PreviewGeometry(request.Context(), userID, routeID)
	if errors.Is(err, routelib.ErrForbidden) || errors.Is(err, routelib.ErrInvalidInput) {
		http.NotFound(response, request)
		return
	}
	if err != nil {
		handlers.logError(request, "load route preview", err)
		http.Error(response, "The route preview could not be loaded.", http.StatusServiceUnavailable)
		return
	}
	// Revalidation always runs the authorized read; no shared cache can expose
	// another organizer's geometry, and saved edits invalidate the image.
	digest := sha256.Sum256(append([]byte(preview.Color), preview.Geometry...))
	etag := fmt.Sprintf(`"preview-v1-%x"`, digest[:12])
	response.Header().Set("Cache-Control", "private, no-cache")
	response.Header().Set("ETag", etag)
	response.Header().Set("Content-Type", "image/svg+xml; charset=utf-8")
	response.Header().Set("Content-Security-Policy", "default-src 'none'")
	response.Header().Set("X-Content-Type-Options", "nosniff")
	if request.Header.Get("If-None-Match") == etag {
		response.WriteHeader(http.StatusNotModified)
		return
	}
	_, _ = response.Write([]byte(routePreviewSVG(preview.Geometry, preview.Color)))
}

// routePreviewSVG draws a route thumbnail: the route shape, and an elevation strip underneath when heights are known.
// color must already be a validated hex value.
func routePreviewSVG(geometry json.RawMessage, color string) string {
	const background = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 160" role="img" aria-label="Route preview"><rect width="320" height="160" fill="#f3f6f2"/>`
	var raw [][]float64
	if json.Unmarshal(geometry, &raw) != nil || len(raw) < 2 {
		return background + `<text x="160" y="83" text-anchor="middle" fill="#73796d" font-family="system-ui,sans-serif" font-size="12">No route geometry</text></svg>`
	}
	type point struct{ x, y, distance, elevation float64 }
	points := make([]point, 0, len(raw))
	minX, minY, maxX, maxY := math.Inf(1), math.Inf(1), math.Inf(-1), math.Inf(-1)
	previousLongitude, previousLatitude, distance := 0.0, 0.0, 0.0
	hasElevation := true
	for index, coordinate := range raw {
		if len(coordinate) < 2 || math.IsNaN(coordinate[0]) || math.IsNaN(coordinate[1]) || math.IsInf(coordinate[0], 0) || math.IsInf(coordinate[1], 0) || math.Abs(coordinate[0]) > 180 || math.Abs(coordinate[1]) > 90 {
			continue
		}
		longitude := coordinate[0]
		if index > 0 {
			// A route crossing the antimeridian should not span the whole world.
			longitude += 360 * math.Round((previousLongitude-longitude)/360)
		}
		if len(points) > 0 {
			distance += routelib.HaversineMeters(routelib.Point{Latitude: previousLatitude, Longitude: previousLongitude}, routelib.Point{Latitude: coordinate[1], Longitude: longitude})
		}
		previousLongitude, previousLatitude = longitude, coordinate[1]
		latitude := math.Max(-85.051129, math.Min(85.051129, coordinate[1])) * math.Pi / 180
		p := point{x: longitude * math.Pi / 180, y: -math.Log(math.Tan(math.Pi/4 + latitude/2)), distance: distance}
		if len(coordinate) > 2 && !math.IsNaN(coordinate[2]) && !math.IsInf(coordinate[2], 0) {
			p.elevation = coordinate[2]
		} else {
			hasElevation = false
		}
		points = append(points, p)
		minX, maxX = math.Min(minX, p.x), math.Max(maxX, p.x)
		minY, maxY = math.Min(minY, p.y), math.Max(maxY, p.y)
	}
	if len(points) < 2 {
		return routePreviewSVG(nil, color)
	}
	// The route shape fills the card, or the space above the elevation strip.
	centerY, height := 80.0, 128.0
	if hasElevation {
		centerY, height = 58.0, 92.0
	}
	scale := math.Min(272/math.Max(maxX-minX, 1e-9), height/math.Max(maxY-minY, 1e-9))
	project := func(p point) point {
		return point{x: 160 + (p.x-(minX+maxX)/2)*scale, y: centerY + (p.y-(minY+maxY)/2)*scale}
	}
	var path strings.Builder
	last := point{x: math.Inf(1), y: math.Inf(1)}
	stride := max(1, (len(points)+1535)/1536)
	for index, p := range points {
		if index%stride != 0 && index != len(points)-1 {
			continue
		}
		p = project(p)
		// Keep visible detail while bounding SVG output to thumbnail resolution.
		if index != len(points)-1 && math.Hypot(p.x-last.x, p.y-last.y) < 0.7 {
			continue
		}
		if path.Len() == 0 {
			fmt.Fprintf(&path, "M%.1f %.1f", p.x, p.y)
		} else {
			fmt.Fprintf(&path, "L%.1f %.1f", p.x, p.y)
		}
		last = p
	}
	start, end := project(points[0]), project(points[len(points)-1])
	finish := ""
	if math.Hypot(start.x-end.x, start.y-end.y) > 4 {
		finish = fmt.Sprintf(`<rect x="%.1f" y="%.1f" width="8" height="8" rx="1.5" fill="#fff" stroke="%s" stroke-width="2"/>`, end.x-4, end.y-4, color)
	}
	return background + elevationStrip(color, points[len(points)-1].distance, hasElevation, len(points), func(index int) (float64, float64) {
		return points[index].distance, points[index].elevation
	}) + fmt.Sprintf(`<path d="%s" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="%s" fill="none" stroke="%s" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="%.1f" cy="%.1f" r="4" fill="%s" stroke="#fff" stroke-width="2"/>%s</svg>`, path.String(), path.String(), color, start.x, start.y, color, finish)
}

// elevationStrip draws a filled elevation profile along the bottom of the thumbnail.
func elevationStrip(color string, total float64, hasElevation bool, count int, at func(int) (float64, float64)) string {
	if !hasElevation || total <= 0 {
		return ""
	}
	low, high := math.Inf(1), math.Inf(-1)
	for index := range count {
		_, elevation := at(index)
		low, high = math.Min(low, elevation), math.Max(high, elevation)
	}
	// Flat routes still read as flat rather than stretching small noise to full height.
	span := math.Max(high-low, 40)
	const top, bottom, left, width = 116.0, 150.0, 12.0, 296.0
	var line strings.Builder
	columns := make(map[int]bool, 300)
	for index := range count {
		distance, elevation := at(index)
		x := left + distance/total*width
		column := int(x)
		if columns[column] && index != count-1 {
			continue
		}
		columns[column] = true
		y := bottom - (elevation-low)/span*(bottom-top)
		if line.Len() == 0 {
			fmt.Fprintf(&line, "M%.1f %.1f", x, y)
		} else {
			fmt.Fprintf(&line, "L%.1f %.1f", x, y)
		}
	}
	profile := line.String()
	return fmt.Sprintf(`<path d="%sL%.1f %.1fL%.1f %.1fZ" fill="%s" fill-opacity=".12"/><path d="%s" fill="none" stroke="%s" stroke-opacity=".55" stroke-width="1.5" stroke-linejoin="round"/>`,
		profile, left+width, bottom, left, bottom, color, profile, color)
}
