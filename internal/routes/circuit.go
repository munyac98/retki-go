package routes

import (
	"encoding/json"
	"math"
	"sort"
	"strings"
)

const maxCircuitLaps = 50
const maxCircuitExportPoints = 200000
const maxCircuitSections = 8

type RouteCircuit struct {
	ID          string  `json:"id"`
	Name        string  `json:"name,omitempty"`
	StartOffset float64 `json:"startOffset"`
	EndOffset   float64 `json:"endOffset"`
	Laps        int     `json:"laps"`
}
type circuitSpan struct {
	start, end   Point
	first, after int
}
type circuitPlan struct {
	spans          []circuitSpan
	distance, gain float64
	count          int
}

func makeCircuitPlan(points []Point, annotations RouteAnnotations) (circuitPlan, error) {
	plan := circuitPlan{}
	if len(points) < 2 || len(annotations.Circuits) > maxCircuitSections {
		return plan, ErrInvalidInput
	}
	laps := annotations.Laps
	if laps == 0 {
		laps = 1
	}
	if laps < 1 || laps > maxCircuitLaps || (laps > 1 && len(annotations.Circuits) > 0) {
		return plan, ErrInvalidInput
	}
	if laps > 1 && HaversineMeters(points[0], points[len(points)-1]) > 20 {
		return plan, ErrInvalidInput
	}
	distances := make([]float64, len(points))
	rises := make([]float64, len(points))
	for i := 1; i < len(points); i++ {
		distances[i] = distances[i-1] + HaversineMeters(points[i-1], points[i])
		rises[i] = rises[i-1] + math.Max(0, points[i].Elevation-points[i-1].Elevation)
	}
	total := distances[len(distances)-1]
	at := func(distance float64) (Point, float64) {
		right := sort.SearchFloat64s(distances, distance)
		if right >= len(points) {
			right = len(points) - 1
		}
		if math.Abs(distances[right]-distance) < 1e-7 {
			return points[right], rises[right]
		}
		left := max(0, right-1)
		t := 0.0
		if span := distances[right] - distances[left]; span > 0 {
			t = (distance - distances[left]) / span
		}
		a, b := points[left], points[right]
		lng := b.Longitude - a.Longitude
		if lng > 180 {
			lng -= 360
		}
		if lng < -180 {
			lng += 360
		}
		p := Point{Longitude: math.Mod(a.Longitude+lng*t+540, 360) - 180, Latitude: a.Latitude + (b.Latitude-a.Latitude)*t, Elevation: a.Elevation + (b.Elevation-a.Elevation)*t, hasElevation: a.hasElevation && b.hasElevation}
		return p, rises[left] + math.Max(0, b.Elevation-a.Elevation)*t
	}
	var last *Point
	add := func(startOffset, endOffset float64) {
		startM, endM := startOffset*total, endOffset*total
		start, startRise := at(startM)
		end, endRise := at(endM)
		if last != nil {
			plan.distance += HaversineMeters(*last, start)
			plan.gain += math.Max(0, start.Elevation-last.Elevation)
		}
		first := sort.Search(len(distances), func(i int) bool { return distances[i] > startM })
		after := max(first, sort.SearchFloat64s(distances, endM))
		plan.spans = append(plan.spans, circuitSpan{start, end, first, after})
		plan.count += 2 + max(0, after-first)
		plan.distance += endM - startM
		plan.gain += endRise - startRise
		last = &plan.spans[len(plan.spans)-1].end
	}
	circuits := append([]RouteCircuit(nil), annotations.Circuits...)
	sort.Slice(circuits, func(i, j int) bool { return circuits[i].StartOffset < circuits[j].StartOffset })
	seen := map[string]bool{}
	previous := 0.0
	for _, c := range circuits {
		if !variantIDPattern.MatchString(c.ID) || seen[c.ID] || len(strings.TrimSpace(c.Name)) > 80 || math.IsNaN(c.StartOffset) || math.IsNaN(c.EndOffset) || math.IsInf(c.StartOffset, 0) || math.IsInf(c.EndOffset, 0) || c.StartOffset < previous || c.StartOffset < 0 || c.EndOffset > 1 || c.EndOffset <= c.StartOffset || c.Laps < 2 || c.Laps > maxCircuitLaps || (c.EndOffset-c.StartOffset)*total < 50 {
			return circuitPlan{}, ErrInvalidInput
		}
		seen[c.ID] = true
		start, _ := at(c.StartOffset * total)
		end, _ := at(c.EndOffset * total)
		if HaversineMeters(start, end) > 20 {
			return circuitPlan{}, ErrInvalidInput
		}
		if c.StartOffset > previous {
			add(previous, c.StartOffset)
		}
		for lap := 0; lap < c.Laps; lap++ {
			add(c.StartOffset, c.EndOffset)
		}
		previous = c.EndOffset
	}
	if len(circuits) == 0 {
		for lap := 0; lap < laps; lap++ {
			add(0, 1)
		}
	} else if previous < 1 {
		add(previous, 1)
	}
	if plan.count > maxCircuitExportPoints {
		return circuitPlan{}, ErrInvalidInput
	}
	return plan, nil
}

func circuitMetrics(points []Point, raw json.RawMessage) (int, int) {
	var annotations RouteAnnotations
	if json.Unmarshal(raw, &annotations) == nil {
		if plan, err := makeCircuitPlan(points, annotations); err == nil {
			return int(math.Round(plan.distance)), int(math.Round(plan.gain))
		}
	}
	return routeMetrics(points)
}
