package web

import (
	"encoding/json"
	"encoding/xml"
	"net/http"
	"net/http/httptest"
	"regexp"
	"strings"
	"testing"

	"github.com/munyac98/retki-go/internal/auth"
	routelib "github.com/munyac98/retki-go/internal/routes"
)

func TestSearchMetadataAndIndexing(t *testing.T) {
	for _, environment := range []string{"production", "development", "staging"} {
		t.Run(environment, func(t *testing.T) {
			handler := NewHandler(Dependencies{RateLimits: &rateLimitStub{}, Environment: environment, PublicBaseURL: "https://retki.ca",
				Auth: auth.NewService(authStoreStub{}, nil, auth.Config{}), Routes: routelib.NewService(routeStoreStub{}, nil)})
			for _, path := range []string{"/?utm_source=test", "/r/" + testRoute.Slug + "?utm_source=test", "/routes", "/login", "/api/health", "/missing", "/r/missing-route-abc234", "/robots.txt", "/sitemap.xml"} {
				r := httptest.NewRequest(http.MethodGet, "https://untrusted.example"+path, nil)
				w := httptest.NewRecorder()
				handler.ServeHTTP(w, r)
				public := (strings.HasPrefix(path, "/?") || strings.HasPrefix(path, "/r/")) && w.Code == http.StatusOK
				wantNoindex := environment != "production" || !public
				if got := w.Header().Get("X-Robots-Tag") == "noindex"; got != wantNoindex {
					t.Errorf("%s noindex=%v, want %v", path, got, wantNoindex)
				}
				body := w.Body.String()
				if public {
					canonical := "https://retki.ca/"
					if strings.HasPrefix(path, "/r/") {
						canonical += "r/" + testRoute.Slug
					}
					for _, expected := range []string{`rel="canonical" href="` + canonical + `"`, `property="og:url" content="` + canonical + `"`, `name="twitter:title"`, `name="description"`} {
						if !strings.Contains(body, expected) {
							t.Errorf("%s missing %s", path, expected)
						}
					}
					if strings.Contains(body, "untrusted.example") || strings.Contains(body, "utm_source") {
						t.Errorf("request URL leaked into metadata on %s", path)
					}
				}
				if path == "/robots.txt" {
					if environment == "production" && !strings.Contains(body, "Sitemap: https://retki.ca/sitemap.xml") {
						t.Error("missing sitemap declaration")
					}
					if environment != "production" && !strings.Contains(body, "Disallow: /") {
						t.Error("nonproduction crawl permitted")
					}
				}
				if path == "/sitemap.xml" {
					var sitemap struct {
						URLs []sitemapURL `xml:"url"`
					}
					if err := xml.Unmarshal(w.Body.Bytes(), &sitemap); err != nil {
						t.Fatal(err)
					}
					if environment == "production" {
						if len(sitemap.URLs) != 1 || sitemap.URLs[0].Location != "https://retki.ca/" {
							t.Fatalf("sitemap=%+v", sitemap)
						}
					} else if len(sitemap.URLs) != 0 {
						t.Fatal("development sitemap contains URLs")
					}
				}
			}
		})
	}
}

func TestVariantCanonicalRetainsOnlyMeaningfulVariant(t *testing.T) {
	variants, _ := json.Marshal(map[string]any{"version": 2, "variants": []map[string]any{{"id": "primary"}, {"id": "alternate"}}})
	route := routelib.SavedRoute{Slug: "test-loop", Variants: variants}
	for _, tc := range []struct{ variant, want string }{
		{"", "https://retki.ca/r/test-loop"}, {"primary", "https://retki.ca/r/test-loop"}, {"alternate", "https://retki.ca/r/test-loop?variant=alternate"},
	} {
		route.VariantID = tc.variant
		if got := publicRouteCanonical("https://retki.ca", route); got != tc.want {
			t.Errorf("%q: %q, want %q", tc.variant, got, tc.want)
		}
	}
}

func TestBuilderInitialHTMLContainsContentAndStructuredData(t *testing.T) {
	handler := NewHandler(Dependencies{RateLimits: &rateLimitStub{}, Environment: "production", PublicBaseURL: "https://retki.ca",
		Auth: auth.NewService(authStoreStub{}, nil, auth.Config{}), Routes: routelib.NewService(routeStoreStub{}, nil)})
	w := httptest.NewRecorder()
	handler.ServeHTTP(w, httptest.NewRequest(http.MethodGet, "/", nil))
	body := w.Body.String()
	for _, expected := range []string{"<h1>Cycling route builder</h1>", "<noscript>", "Cycling route builder &amp; GPX planner", "elevation profiles"} {
		if !strings.Contains(body, expected) {
			t.Errorf("missing initial HTML content %q", expected)
		}
	}
	script := regexp.MustCompile(`(?s)<script[^>]*type="application/ld\+json"[^>]*>(.*?)</script>`).FindStringSubmatch(body)
	if len(script) != 2 {
		t.Fatal("missing application structured data")
	}
	var data map[string]string
	if err := json.Unmarshal([]byte(script[1]), &data); err != nil {
		t.Fatal(err)
	}
	if data["@type"] != "WebApplication" || data["url"] != "https://retki.ca/" || data["name"] != "Retki" {
		t.Fatalf("structured data=%v", data)
	}
}
