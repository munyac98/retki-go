package web

import (
	"crypto/sha256"
	"encoding/json"
	"fmt"
	"math"
	"net/http"
	"strings"

	"github.com/go-chi/chi/v5"
)

func (handlers authHandlers) routePreview(response http.ResponseWriter, request *http.Request) {
	response.Header().Set("Cache-Control", "no-store")
	user := handlers.currentUser(request)
	if user == nil {
		http.Error(response, "Sign in to view this route.", http.StatusUnauthorized)
		return
	}
	geometry, err := handlers.routeService.PreviewGeometryForRide(request.Context(), user.ID,
		chi.URLParam(request, "rideID"), chi.URLParam(request, "routeID"), user.PlatformRole == "admin")
	if err != nil {
		http.NotFound(response, request)
		return
	}
	// Revalidation always runs the authorized read; no shared cache can expose
	// another organizer's geometry, and saved edits invalidate the image.
	digest := sha256.Sum256(geometry)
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
	_, _ = response.Write([]byte(routePreviewSVG(geometry)))
}

func routePreviewSVG(geometry json.RawMessage) string {
	const background = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 160" role="img" aria-label="Route outline"><defs><pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="#e2e7df" stroke-width=".7"/></pattern></defs><rect width="320" height="160" fill="#f1f4ed"/><rect width="320" height="160" fill="url(#grid)"/>`
	var raw [][]float64
	if json.Unmarshal(geometry, &raw) != nil || len(raw) < 2 {
		return background + `<text x="160" y="83" text-anchor="middle" fill="#73796d" font-family="system-ui,sans-serif" font-size="12">No route geometry</text></svg>`
	}
	type point struct{ x, y float64 }
	points := make([]point, 0, len(raw))
	minX, minY, maxX, maxY := math.Inf(1), math.Inf(1), math.Inf(-1), math.Inf(-1)
	previousLongitude := 0.0
	for index, coordinate := range raw {
		if len(coordinate) < 2 || math.IsNaN(coordinate[0]) || math.IsNaN(coordinate[1]) || math.IsInf(coordinate[0], 0) || math.IsInf(coordinate[1], 0) || math.Abs(coordinate[0]) > 180 || math.Abs(coordinate[1]) > 90 {
			continue
		}
		longitude := coordinate[0]
		if index > 0 {
			// A route crossing the antimeridian should not span the whole world.
			longitude += 360 * math.Round((previousLongitude-longitude)/360)
		}
		previousLongitude = longitude
		latitude := math.Max(-85.051129, math.Min(85.051129, coordinate[1])) * math.Pi / 180
		p := point{longitude * math.Pi / 180, -math.Log(math.Tan(math.Pi/4 + latitude/2))}
		points = append(points, p)
		minX, maxX = math.Min(minX, p.x), math.Max(maxX, p.x)
		minY, maxY = math.Min(minY, p.y), math.Max(maxY, p.y)
	}
	if len(points) < 2 {
		return routePreviewSVG(nil)
	}
	scale := math.Min(272/math.Max(maxX-minX, 1e-9), 112/math.Max(maxY-minY, 1e-9))
	project := func(p point) point { return point{160 + (p.x-(minX+maxX)/2)*scale, 76 + (p.y-(minY+maxY)/2)*scale} }
	var path strings.Builder
	last := point{math.Inf(1), math.Inf(1)}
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
		finish = fmt.Sprintf(`<rect x="%.1f" y="%.1f" width="8" height="8" rx="1.5" fill="#fff" stroke="#285b4d" stroke-width="2"/>`, end.x-4, end.y-4)
	}
	return background + fmt.Sprintf(`<path d="%s" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="%s" fill="none" stroke="#285b4d" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="%.1f" cy="%.1f" r="4" fill="#285b4d" stroke="#fff" stroke-width="2"/>%s<path d="m301 20 4-9 4 9-4-2z" fill="#73796d"/><text x="305" y="31" text-anchor="middle" font-family="system-ui,sans-serif" font-size="9" fill="#73796d">N</text><text x="12" y="149" font-family="system-ui,sans-serif" font-size="10" fill="#73796d">Route outline</text></svg>`, path.String(), path.String(), start.x, start.y, finish)
}
