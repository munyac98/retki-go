// routebench compares configured engines on public fixtures. It never prints
// URLs, tokens or route coordinates, and cannot evaluate real-world safety.
package main

import (
	"context"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"net/http"
	"os"
	"time"

	"github.com/munyac98/retki-go/internal/routes"
)

func main() {
	path := flag.String("cases", "cmd/routebench/testdata/cases.json", "Public fixture JSON")
	provider := flag.String("provider", "brouter", "brouter, mapbox, or both")
	flag.Parse()
	if *provider != "brouter" && *provider != "mapbox" && *provider != "both" {
		fmt.Fprintln(os.Stderr, "Unknown provider")
		os.Exit(2)
	}
	data, err := os.ReadFile(*path)
	if err != nil {
		fmt.Fprintln(os.Stderr, "Could not read fixtures")
		os.Exit(1)
	}
	var cases []struct {
		ID       string         `json:"id"`
		RideType string         `json:"rideType"`
		Points   []routes.Point `json:"points"`
	}
	if json.Unmarshal(data, &cases) != nil || len(cases) < 1 || len(cases) > 16 {
		fmt.Fprintln(os.Stderr, "Expected 1–16 public fixtures")
		os.Exit(2)
	}
	client := &http.Client{Timeout: 12 * time.Second}
	engines := map[string]routes.Engine{}
	if *provider != "mapbox" {
		endpoint := os.Getenv("BROUTER_URL")
		if endpoint == "" {
			endpoint = "https://brouter.de/brouter"
		}
		engines["brouter"] = routes.NewBRouter(endpoint, client)
	}
	if *provider != "brouter" {
		token := os.Getenv("MAPBOX_ROUTING_TOKEN")
		if token == "" {
			fmt.Fprintln(os.Stderr, "MAPBOX_ROUTING_TOKEN is required")
			os.Exit(2)
		}
		engines["mapbox"] = routes.NewMapbox("https://api.mapbox.com/directions/v5/mapbox", token, client)
	}
	encoder := json.NewEncoder(os.Stdout)
	for _, c := range cases {
		if len(c.Points) < 2 || len(c.Points) > 50 {
			fmt.Fprintln(os.Stderr, "Invalid fixture waypoint count")
			os.Exit(2)
		}
		for _, name := range []string{"brouter", "mapbox"} {
			engine, ok := engines[name]
			if !ok {
				continue
			}
			start := time.Now()
			result, err := engine.Snap(context.Background(), c.Points, c.RideType)
			outcome := "success"
			if err != nil {
				outcome = "unavailable"
				if errors.Is(err, routes.ErrNoRoute) {
					outcome = "no_route"
				}
				if errors.Is(err, routes.ErrUnsupported) {
					outcome = "unsupported"
				}
			}
			record := map[string]any{"case": c.ID, "provider": name, "rideType": c.RideType, "outcome": outcome, "durationMs": time.Since(start).Milliseconds(), "distanceMeters": result.DistanceM, "points": len(result.Points), "elevationAvailable": result.ElevationAvailable}
			if result.Surface != nil {
				record["surfaceMeters"] = result.Surface.Totals
			}
			if encoder.Encode(record) != nil {
				os.Exit(1)
			}
		}
	}
}
