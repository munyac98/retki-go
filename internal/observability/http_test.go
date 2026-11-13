package observability

import (
	"bytes"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

func TestHTTPOutcomesDoesNotReportHealthySSEAsSlow(t *testing.T) {
	for _, test := range []struct {
		name, content string
		status        int
		logged        bool
	}{
		{"healthy stream", "text/event-stream", 200, false},
		{"failed stream", "text/event-stream", 503, true},
		{"slow ordinary request", "application/json", 200, true},
	} {
		t.Run(test.name, func(t *testing.T) {
			var output bytes.Buffer
			logger := slog.New(slog.NewJSONHandler(&output, nil))
			handler := HTTPOutcomes(logger, time.Nanosecond)(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				w.Header().Set("Content-Type", test.content)
				w.WriteHeader(test.status)
				w.Write([]byte("data: {}\n\n"))
			}))
			handler.ServeHTTP(httptest.NewRecorder(), httptest.NewRequest("GET", "/api/strava/events", nil))
			if (output.Len() > 0) != test.logged {
				t.Fatalf("unexpected request log: %s", output.String())
			}
			if test.status >= 500 && !strings.Contains(output.String(), "http request failed") {
				t.Fatal("stream error was hidden")
			}
		})
	}
}
