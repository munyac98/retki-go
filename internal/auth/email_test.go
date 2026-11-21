package auth

import (
	"context"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"testing"
	"time"
)

func TestResendSenderCancelsDeliveryWithRequest(t *testing.T) {
	started := make(chan struct{})
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		_, _ = io.Copy(io.Discard, r.Body)
		close(started)
		select {
		case <-r.Context().Done():
		case <-time.After(2 * time.Second):
			w.Header().Set("Content-Type", "application/json")
			_, _ = io.WriteString(w, `{"id":"test-email"}`)
		}
	}))
	defer server.Close()
	sender := NewResendSender("test-key", "signin@example.test")
	sender.client.BaseURL, _ = url.Parse(server.URL + "/")
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	done := make(chan error, 1)
	go func() { done <- sender.SendLoginCode(ctx, "rider@example.test", "123456") }()
	<-started
	cancel()
	select {
	case err := <-done:
		if !errors.Is(err, context.Canceled) {
			t.Fatalf("delivery error = %v, want cancellation", err)
		}
	case <-time.After(time.Second):
		t.Fatal("delivery ignored request cancellation")
	}
}

func TestResendFailuresRemainErrorsWithoutAutomaticResends(t *testing.T) {
	for _, status := range []int{401, 403, 429, 503} {
		t.Run(fmt.Sprint(status), func(t *testing.T) {
			calls := 0
			server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				calls++
				w.Header().Set("Content-Type", "application/json")
				w.WriteHeader(status)
				_, _ = io.WriteString(w, `{"message":"provider failure details"}`)
			}))
			defer server.Close()
			sender := NewResendSender("test-key", "signin@example.test")
			sender.client.BaseURL, _ = url.Parse(server.URL + "/")
			err := sender.SendLoginCode(context.Background(), "rider@example.test", "123456")
			if err == nil || !strings.Contains(err.Error(), "resend:") || !strings.Contains(err.Error(), "provider failure details") || calls != 1 {
				t.Fatalf("error=%v calls=%d, want provider error and one attempt", err, calls)
			}
		})
	}
}
