package pages

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"strings"
	"testing"

	"github.com/a-h/templ"
	"github.com/munyac98/retki-go/internal/features"
	routelib "github.com/munyac98/retki-go/internal/routes"
)

func TestVariantRowsCompareOptionsAndBadgeOnlyStrictWinners(t *testing.T) {
	variants, _ := json.Marshal(map[string]any{
		"version": 2,
		"variants": []map[string]any{
			{"id": "primary", "name": "Main", "distanceMeters": 52000, "elevationGainMeters": 600},
			{"id": "short", "name": "Short cut", "distanceMeters": 38000, "elevationGainMeters": 600},
			{"id": "flat", "name": "Lakeshore", "distanceMeters": 61000, "elevationGainMeters": 120},
		},
	})
	route := routelib.SavedRoute{Name: "Saturday loop", Slug: "saturday-loop-abc234", RideType: "road", DistanceM: 52000, ElevationGainM: 600, Variants: variants, VariantID: "short"}
	rows := variantRows(route)
	if len(rows) != 3 {
		t.Fatalf("rows = %d, want 3", len(rows))
	}
	if !rows[1].Current || rows[0].Current {
		t.Fatalf("current row = %+v, want the selected variant", rows)
	}
	if !rows[1].Shortest || rows[0].Shortest || !rows[2].LeastClimbing {
		t.Fatalf("badges = %+v, want Short cut shortest and Lakeshore least climbing", rows)
	}
	if rows[0].ClimbRate != "12 m/km" || rows[1].Href != "/r/saturday-loop-abc234?variant=short" || rows[0].Time != routelib.FormatDuration(routelib.MovingMinutes(52000, 600, "road")) {
		t.Fatalf("row details = %+v", rows[0])
	}

	// Equal climbing on two options means no "least climbing" badge for either.
	tied, _ := json.Marshal(map[string]any{"version": 2, "variants": []map[string]any{
		{"id": "a", "name": "A", "distanceMeters": 1000, "elevationGainMeters": 50},
		{"id": "b", "name": "B", "distanceMeters": 2000, "elevationGainMeters": 50},
	}})
	for _, row := range variantRows(routelib.SavedRoute{Name: "A", DistanceM: 1000, ElevationGainM: 50, Variants: tied}) {
		if row.LeastClimbing {
			t.Fatalf("tie produced a least-climbing badge: %+v", row)
		}
	}
	if variantRows(routelib.SavedRoute{Name: "Solo"}) != nil {
		t.Fatal("a single-option route should not render a comparison")
	}
}

func TestLibraryLoadFailureDoesNotClaimThereAreNoRoutes(t *testing.T) {
	var body bytes.Buffer
	err := Library(routelib.LibraryPage{Query: routelib.LibraryQuery{}.Normalize()}, "Your routes could not be loaded.").Render(context.Background(), &body)
	if err != nil {
		t.Fatal(err)
	}
	for _, text := range []string{"Your routes start here", ">No routes<", "No matching routes"} {
		if strings.Contains(body.String(), text) {
			t.Errorf("load failure shows misleading empty state: %s", text)
		}
	}
	for _, required := range []string{"data-route-initial-error", "data-route-update-error", "Reload routes"} {
		if !strings.Contains(body.String(), required) {
			t.Errorf("load failure missing recovery control: %s", required)
		}
	}
	if !strings.Contains(body.String(), "Your routes could not be loaded.") {
		t.Fatal("missing load error")
	}
}

func TestPublicRouteIsFocusedOnTheMapWithoutPrintOrSiteChrome(t *testing.T) {
	var body bytes.Buffer
	view := PublicRouteView{Route: routelib.SavedRoute{Name: "Guelphy", Slug: "guelphy-zpnk3p", RideType: "road"}, MapboxToken: "pk.test"}
	if err := PublicRoutePage(view).Render(context.Background(), &body); err != nil {
		t.Fatal(err)
	}
	for _, unwanted := range []string{`class="site-header"`, `class="site-footer"`, `data-print`, `public-route-print-map`, `Print course`, `id="public-route-pace-comparison"`, `/assets/mapper/style.css`, `public-route-info__overview`} {
		if strings.Contains(body.String(), unwanted) {
			t.Errorf("public route contains removed UI: %s", unwanted)
		}
	}
	for _, required := range []string{`id="public-route-map"`, `data-public-route-name`, `data-public-route-summary`, `data-public-gpx`, `data-share`, `data-route-info-open`, `aria-haspopup="dialog"`, `data-route-info-close`, `og:title`, `id="public-route-stops"`, `/assets/route-playback.css`} {
		if !strings.Contains(body.String(), required) {
			t.Errorf("public route missing %s", required)
		}
	}
	if !strings.Contains(body.String(), `data-route-info-open hidden`) {
		t.Fatal("a route without extra details must not initially show the details button")
	}
	info := strings.Index(body.String(), `<dialog id="public-route-info"`)
	profile := strings.Index(body.String(), `id="public-route-elevation-profile"`)
	weather := strings.Index(body.String(), `id="public-route-weather"`)
	stops := strings.Index(body.String(), `id="public-route-stops"`)
	if info < 0 || profile < 0 || profile > info || weather < info || stops < info {
		t.Fatal("map and profile must stay in the main view; longer route details belong in the dialog")
	}
}

func TestStravaImportOffersSelectionAndProgress(t *testing.T) {
	var body bytes.Buffer
	err := StravaRoutes().Render(context.Background(), &body)
	if err != nil {
		t.Fatal(err)
	}
	if strings.Contains(body.String(), "data-sync-quotas") || strings.Contains(body.String(), "Strava request allowance") {
		t.Fatal("import page includes operator-only quota details")
	}
	for _, required := range []string{"data-import-selected", "data-import-all", "data-strava-rows", "data-batch-progress", "data-job-details", "data-page-next", "data-route-search", "data-job-retry", "data-job-resume"} {
		if !strings.Contains(body.String(), required) {
			t.Errorf("import page missing %s", required)
		}
	}
}

func TestLibraryPaginationShowsTotalAndKeepsFilters(t *testing.T) {
	page := routelib.LibraryPage{Total: 37, HasNext: true, Query: routelib.LibraryQuery{Page: 2, MinKM: 27, MaxKM: 236, Sort: "climbing"}}
	var body bytes.Buffer
	if err := Library(page, "").Render(context.Background(), &body); err != nil {
		t.Fatal(err)
	}
	html := body.String()
	for _, required := range []string{`Page <strong>2</strong> of 4`, `aria-label="First page"`, `aria-label="Last page"`, `aria-label="Previous page"`, `aria-label="Next page"`, `page=4`, `min_km=27`, `max_km=236`, `sort=climbing`} {
		if !strings.Contains(html, required) {
			t.Errorf("missing pagination content: %s", required)
		}
	}
	page.Query.Page = 4
	page.HasNext = false
	body.Reset()
	if err := Library(page, "").Render(context.Background(), &body); err != nil {
		t.Fatal(err)
	}
	if strings.Contains(body.String(), `rel="next"`) {
		t.Fatal("last page offers a next page")
	}
	body.Reset()
	if err := Library(routelib.LibraryPage{Query: routelib.LibraryQuery{Page: 1}}, "").Render(context.Background(), &body); err != nil {
		t.Fatal(err)
	}
	if strings.Contains(body.String(), `aria-label="Route pages"`) {
		t.Fatal("empty results should not display pagination")
	}
}

func TestBuilderLoadingKeepsIntroInsideNoScript(t *testing.T) {
	var body bytes.Buffer
	if err := RouteBuilder(BuilderView{}).Render(context.Background(), &body); err != nil {
		t.Fatal(err)
	}
	html := body.String()
	start := strings.Index(html, "<noscript>")
	end := strings.Index(html, "</noscript>")
	if start < 0 || end < start {
		t.Fatal("missing JavaScript-disabled fallback")
	}
	fallback := html[start:end]
	for _, text := range []string{"<h1>Cycling route builder</h1>", "Enable JavaScript to draw routes"} {
		if !strings.Contains(fallback, text) || strings.Contains(html[:start], text) {
			t.Errorf("intro must only appear with JavaScript disabled: %s", text)
		}
	}
	if !strings.Contains(html, `class="builder-loading" role="status"`) || !strings.Contains(html, `<span class="visually-hidden">Loading route builder…</span>`) {
		t.Fatal("missing accessible, visually quiet loading state")
	}
}

func TestRouteFeatureManifest(t *testing.T) {
	for _, flags := range []features.Flags{{}, {Crits: true}, {Sections: true}, {Crits: true, Sections: true}, {MemeMode: true}, {MemeMusic: true}} {
		want, _ := json.Marshal(flags)
		for name, component := range map[string]templ.Component{
			"builder": RouteBuilder(BuilderView{Features: flags}),
			"public":  PublicRoutePage(PublicRouteView{Features: flags, MapboxToken: "pk.test", Route: routelib.SavedRoute{Name: "Route", Slug: "route-test"}}),
		} {
			t.Run(fmt.Sprintf("%s/%s", name, want), func(t *testing.T) {
				var out bytes.Buffer
				if err := component.Render(context.Background(), &out); err != nil {
					t.Fatal(err)
				}
				html := out.String()
				marker := `id="route-feature-flags"`
				if strings.Count(html, marker) != 1 {
					t.Fatalf("expected exactly one feature manifest on %s", name)
				}
				tail := html[strings.Index(html, marker):]
				start := strings.Index(tail, ">") + 1
				end := strings.Index(tail, "</script>")
				if end < start || strings.TrimSpace(tail[start:end]) != string(want) {
					t.Fatalf("manifest does not match server flags: %s", tail)
				}
			})
		}
	}
}
