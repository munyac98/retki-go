package observability

import (
	"log/slog"
	"net/http"
	"time"

	"github.com/go-chi/chi/v5/middleware"
	"go.opentelemetry.io/otel/trace"
)

func HTTPOutcomes(logger *slog.Logger, slowAfter time.Duration) func(http.Handler) http.Handler {
	if logger == nil {
		logger = slog.Default()
	}
	if slowAfter <= 0 {
		slowAfter = 2 * time.Second
	}
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(response http.ResponseWriter, request *http.Request) {
			wrapped := middleware.NewWrapResponseWriter(response, request.ProtoMajor)
			started := time.Now()
			next.ServeHTTP(wrapped, request)
			duration := time.Since(started)
			streaming := response.Header().Get("Content-Type") == "text/event-stream"
			if wrapped.Status() < http.StatusInternalServerError && (streaming || duration < slowAfter) {
				return
			}

			attributes := []any{
				"method", request.Method,
				"path", request.URL.Path,
				"status", wrapped.Status(),
				"duration_ms", duration.Milliseconds(),
				"request_id", middleware.GetReqID(request.Context()),
			}
			if traceID := trace.SpanFromContext(request.Context()).SpanContext().TraceID(); traceID.IsValid() {
				attributes = append(attributes, "trace_id", traceID.String())
			}
			if wrapped.Status() >= http.StatusInternalServerError {
				logger.Error("http request failed", attributes...)
				return
			}
			logger.Warn("slow http request", attributes...)
		})
	}
}
