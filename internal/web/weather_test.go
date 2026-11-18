package web

import (
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/munyac98/retki-go/internal/auth"
	routelib "github.com/munyac98/retki-go/internal/routes"
)

func TestWeatherAPIReportsMissingDataInsteadOfProviderOutage(t *testing.T) {
	at := time.Now().UTC().Add(2 * time.Hour).Round(time.Hour)
	provider := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		fmt.Fprintf(w, `{"hourly":{"time":[%q],"temperature_2m":[null],"precipitation_probability":[0],"wind_speed_10m":[0],"wind_direction_10m":[0],"wind_gusts_10m":[0]}}`, at.Format("2006-01-02T15:04"))
	}))
	defer provider.Close()
	handler := NewHandler(Dependencies{Weather: routelib.NewWeatherClient(provider.URL, provider.Client()), RateLimits: &rateLimitStub{}, Auth: auth.NewService(authStoreStub{}, nil, auth.Config{}), Routes: routelib.NewService(routeStoreStub{}, nil)})
	body, _ := json.Marshal(map[string]any{"samples": []routelib.WeatherSample{{Latitude: 43.25, Longitude: -79.87, Time: at}}})
	response := serve(handler, http.MethodPost, "/api/routes/weather", string(body), false)
	if response.Code != http.StatusServiceUnavailable || !strings.Contains(response.Body.String(), "weather data is unavailable for that ride time") || strings.Contains(response.Body.String(), "points") {
		t.Fatalf("incomplete forecast response=%d %s", response.Code, response.Body.String())
	}
	if response.Header().Get("Cache-Control") != "no-store" {
		t.Fatal("weather failure must not be cached")
	}
}
