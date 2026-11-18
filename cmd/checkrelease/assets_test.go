package main

import (
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestBuilderAssetGate(t *testing.T) {
	for _, test := range []struct {
		name, html, assetType, assetBody string
		assetStatus                      int
		want                             string
	}{
		{name: "valid builder", assetType: "text/javascript; charset=utf-8", assetBody: "export {}", assetStatus: 200},
		{name: "wrong page", html: `<main>Another service</main>`, want: "expected the route builder"},
		{name: "missing asset", assetStatus: 404, want: "unavailable or invalid"},
		{name: "empty asset", assetStatus: 200, assetType: "text/javascript", want: "unavailable or invalid"},
		{name: "HTML instead of JavaScript", assetStatus: 200, assetType: "text/html", assetBody: "<html>oops</html>", want: "incorrect content type"},
		{name: "builder without assets", html: `<main id="route-builder"></main>`, want: "no bundled assets"},
	} {
		t.Run(test.name, func(t *testing.T) {
			calls := 0
			html := test.html
			if html == "" {
				html = `<main id="route-builder"></main><script src="/assets/editor.js?v=review"></script><script src="/assets/editor.js?v=review"></script><script src="https://maps.example.invalid/never-request.js"></script>`
			}
			server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				if r.URL.Path == "/" {
					fmt.Fprint(w, html)
					return
				}
				if r.URL.Path != "/assets/editor.js" {
					t.Errorf("unexpected URL %s", r.URL.Path)
					http.NotFound(w, r)
					return
				}
				calls++
				w.Header().Set("Content-Type", test.assetType)
				w.WriteHeader(test.assetStatus)
				fmt.Fprint(w, test.assetBody)
			}))
			defer server.Close()
			err := checkBuilderAssets(server.Client(), server.URL)
			if test.want == "" {
				if err != nil || calls != 1 {
					t.Fatalf("err=%v asset calls=%d", err, calls)
				}
			} else if err == nil || !strings.Contains(err.Error(), test.want) {
				t.Fatalf("got %v, want %q", err, test.want)
			}
		})
	}
}
