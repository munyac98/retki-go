package routes

import (
	"context"
	_ "embed"
	"encoding/json"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"
)

//go:embed profiles/retki-road.brf
var roadPlanningProfile string

// Upload routing rules only: no locations, saved routes, prompts or secrets.
// BRouter supports temporary custom profiles. Share one per process for six
// hours, and back off failures instead of uploading for every candidate.
func (router *BRouter) planningRoadProfile(ctx context.Context) (string, error) {
	router.profileMu.Lock()
	defer router.profileMu.Unlock()
	if time.Now().Before(router.profileExpires) {
		if router.roadProfile == "" {
			return "", ErrUnavailable
		}
		return router.roadProfile, nil
	}
	router.roadProfile = ""
	router.profileExpires = time.Now().Add(time.Minute)
	endpoint, err := url.Parse(router.baseURL)
	if err != nil {
		return "", ErrUnavailable
	}
	endpoint.Path = strings.TrimRight(endpoint.Path, "/") + "/profile"
	parentContext := ctx
	ctx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()
	request, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint.String(), strings.NewReader(roadPlanningProfile))
	if err != nil {
		return "", ErrUnavailable
	}
	request.Header.Set("Content-Type", "text/plain;charset=UTF-8")
	client := *router.client
	client.CheckRedirect = func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }
	response, err := client.Do(request)
	if err != nil {
		if parentContext.Err() != nil {
			// Cancelling a preview is not a provider outage.
			router.profileExpires = time.Time{}
		}
		return "", ErrUnavailable
	}
	defer response.Body.Close()
	var result struct {
		ID    string `json:"profileid"`
		Error string `json:"error"`
	}
	if response.StatusCode != http.StatusOK || json.NewDecoder(io.LimitReader(response.Body, 4096)).Decode(&result) != nil || result.Error != "" || !validCustomProfileID(result.ID) {
		return "", ErrUnavailable
	}
	router.roadProfile = result.ID
	router.profileExpires = time.Now().Add(6 * time.Hour)
	return result.ID, nil
}

func validCustomProfileID(id string) bool {
	if !strings.HasPrefix(id, "custom_") || len(id) <= 7 || len(id) > 80 {
		return false
	}
	for _, c := range id {
		if !(c >= '0' && c <= '9' || c >= 'a' && c <= 'z' || c == '_') {
			return false
		}
	}
	return true
}

func (router *BRouter) forgetRoadProfile(id string) {
	router.profileMu.Lock()
	defer router.profileMu.Unlock()
	if router.roadProfile == id {
		router.roadProfile = ""
		router.profileExpires = time.Time{}
		if time.Since(router.profileRejected) < time.Minute {
			// One replacement is enough to recover expiry. Persistent provider
			// errors must not cause an upload on every routing attempt.
			router.profileExpires = time.Now().Add(time.Minute)
		}
		router.profileRejected = time.Now()
	}
}
