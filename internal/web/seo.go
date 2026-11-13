package web

import (
	"encoding/xml"
	"fmt"
	"log/slog"
	"net/http"
	"net/url"
	"strings"

	"github.com/go-chi/chi/v5"
	routelib "github.com/munyac98/retki-go/internal/routes"
)

type sitemapURL struct {
	Location string `xml:"loc"`
}

// Shared routes are public already, but are not enumerated in the sitemap.
func registerSearchEndpoints(router chi.Router, baseURL string, production bool) {
	router.Get("/robots.txt", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "text/plain; charset=utf-8")
		w.Header().Set("Cache-Control", "public, max-age=300")
		if !production {
			fmt.Fprint(w, "User-agent: *\nDisallow: /\n")
			return
		}
		fmt.Fprintf(w, "User-agent: *\nAllow: /\nSitemap: %s/sitemap.xml\n", baseURL)
	})
	router.Get("/sitemap.xml", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/xml; charset=utf-8")
		w.Header().Set("Cache-Control", "public, max-age=300")
		sitemap := struct {
			XMLName   xml.Name     `xml:"urlset"`
			Namespace string       `xml:"xmlns,attr"`
			URLs      []sitemapURL `xml:"url"`
		}{Namespace: "http://www.sitemaps.org/schemas/sitemap/0.9"}
		if production && baseURL != "" {
			sitemap.URLs = []sitemapURL{{Location: baseURL + "/"}}
		}
		fmt.Fprint(w, xml.Header)
		if err := xml.NewEncoder(w).Encode(sitemap); err != nil {
			slog.ErrorContext(r.Context(), "write sitemap", "error", err)
		}
	})
}

func searchIndexing(production bool) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			publicPage := r.URL.Path == "/" || strings.HasPrefix(r.URL.Path, "/r/") && !strings.HasSuffix(r.URL.Path, ".gpx")
			if !production || !publicPage {
				w.Header().Set("X-Robots-Tag", "noindex")
			}
			next.ServeHTTP(w, r)
		})
	}
}

func publicRouteCanonical(baseURL string, route routelib.SavedRoute) string {
	if baseURL == "" {
		return ""
	}
	canonical := baseURL + "/r/" + url.PathEscape(route.Slug)
	// The first variant is the default route, so its query adds no new content.
	variants := route.VariantOptions()
	if route.VariantID != "" && len(variants) > 0 && route.VariantID != variants[0].ID {
		canonical += "?" + url.Values{"variant": {route.VariantID}}.Encode()
	}
	return canonical
}
