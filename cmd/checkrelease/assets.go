package main

import (
	"fmt"
	"io"
	"net/http"
	"net/url"
	"regexp"
	"strings"
)

// Templates emit double-quoted local asset URLs. Check only those URLs; never
// follow third-party map or analytics resources during a release probe.
var assetLinks = regexp.MustCompile(`(?:href|src)="(/assets/[^"<>]+)"`)

func checkBuilderAssets(client *http.Client, base string) error {
	response, err := client.Get(base + "/")
	if err != nil {
		return fmt.Errorf("builder: unreachable")
	}
	body, readErr := io.ReadAll(io.LimitReader(response.Body, (8<<20)+1))
	response.Body.Close()
	if response.StatusCode != http.StatusOK || readErr != nil || len(body) > 8<<20 || !strings.Contains(string(body), `id="route-builder"`) {
		return fmt.Errorf("builder: expected the route builder page")
	}
	assets := assetLinks.FindAllSubmatch(body, -1)
	if len(assets) == 0 {
		return fmt.Errorf("builder: no bundled assets found")
	}
	seen := make(map[string]bool)
	for _, match := range assets {
		path := string(match[1])
		if seen[path] {
			continue
		}
		seen[path] = true
		parsed, err := url.Parse(path)
		if err != nil || parsed.Path == "" || !strings.HasPrefix(parsed.Path, "/assets/") {
			return fmt.Errorf("builder: invalid asset URL")
		}
		asset, err := client.Get(base + path)
		if err != nil {
			return fmt.Errorf("asset %s: unreachable", parsed.Path)
		}
		count, readErr := io.Copy(io.Discard, io.LimitReader(asset.Body, (8<<20)+1))
		asset.Body.Close()
		if asset.StatusCode != http.StatusOK || readErr != nil || count == 0 || count > 8<<20 {
			return fmt.Errorf("asset %s: unavailable or invalid", parsed.Path)
		}
		contentType := asset.Header.Get("Content-Type")
		if (strings.HasSuffix(parsed.Path, ".js") && !strings.HasPrefix(contentType, "text/javascript") && !strings.HasPrefix(contentType, "application/javascript")) || (strings.HasSuffix(parsed.Path, ".css") && !strings.HasPrefix(contentType, "text/css")) {
			return fmt.Errorf("asset %s: incorrect content type", parsed.Path)
		}
	}
	return nil
}
