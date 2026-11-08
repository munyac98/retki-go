package assistant

import (
	"context"
	"encoding/json"
	"io"
	"net/http"
	"strings"
	"testing"
)

type transport func(*http.Request) (*http.Response, error)

func (f transport) RoundTrip(r *http.Request) (*http.Response, error) { return f(r) }

func TestFollowUpsUseConversationTurnsAndCurrentState(t *testing.T) {
	calls := 0
	client := New("key", "model", &http.Client{Transport: transport(func(r *http.Request) (*http.Response, error) {
		calls++
		var body struct {
			Messages []struct {
				Role    string `json:"role"`
				Content string `json:"content"`
			} `json:"messages"`
		}
		if json.NewDecoder(r.Body).Decode(&body) != nil || len(body.Messages) != 5 {
			t.Fatal("missing conversation turns")
		}
		if body.Messages[0].Role != "user" || body.Messages[0].Content != "Create a weekly Thursday ride" || body.Messages[1].Role != "assistant" || body.Messages[1].Content != "What time should it start?" || body.Messages[2].Content != "8:30 PM" || body.Messages[3].Content != "Use next Thursday as the first date?" || body.Messages[4].Role != "user" {
			t.Fatal("follow-up lost the original request or pending question")
		}
		var current struct {
			Context Context `json:"context"`
			Request string  `json:"request"`
		}
		if json.Unmarshal([]byte(body.Messages[4].Content), &current) != nil || current.Request != "yes" || len(current.Context.Conversation) != 0 || len(current.Context.Forms) != 1 {
			t.Fatal("current state missing or history duplicated in context")
		}
		return &http.Response{StatusCode: 200, Body: io.NopCloser(strings.NewReader(`{"stop_reason":"tool_use","content":[{"type":"tool_use","name":"propose_action","input":{"message":"Review","changes":[]}}]}`))}, nil
	})})
	_, err := client.Propose(context.Background(), "yes", Context{Scope: "form", Forms: []Form{{ID: "ride", Mode: "edit", Fields: map[string]json.RawMessage{"name": json.RawMessage(`"Ride"`)}}}, Conversation: []Turn{{Request: "Create a weekly Thursday ride", Response: "What time should it start?"}, {Request: "8:30 PM", Response: "Use next Thursday as the first date?"}}})
	if err != nil || calls != 1 {
		t.Fatal("follow-up must use one bounded model request")
	}
}
func TestProposalIsOneBoundedServerSideToolCall(t *testing.T) {
	calls := 0
	client := New("private-test-key", "claude-haiku-5-5", &http.Client{Transport: transport(func(r *http.Request) (*http.Response, error) {
		calls++
		if r.URL.String() != "https://api.anthropic.com/v1/messages" || r.Header.Get("x-api-key") != "private-test-key" {
			t.Fatal("unexpected provider request")
		}
		body, _ := io.ReadAll(r.Body)
		if strings.Contains(string(body), "private-test-key") || !strings.Contains(string(body), `"max_tokens":1800`) {
			t.Fatal("unexpected body or credential exposure")
		}
		return &http.Response{StatusCode: 200, Body: io.NopCloser(strings.NewReader(`{"stop_reason":"tool_use","content":[{"type":"tool_use","name":"propose_action","input":{"message":"Rename the ride","changes":[{"type":"form.update","target":"ride","values":{"name":"Green ride"}}]}}]}`))}, nil
	})})
	proposal, err := client.Propose(context.Background(), "rename this ride Green ride", Context{Scope: "form", Ride: "Test ride", Today: "2026-10-29", Timezone: "America/Toronto"})
	if err != nil || len(proposal.Changes) != 1 || string(proposal.Changes[0].Values["name"]) != `"Green ride"` || calls != 1 {
		t.Fatalf("unexpected proposal: %#v, %v", proposal, err)
	}
}
func TestProviderFailuresNeverExposeBodiesOrRetry(t *testing.T) {
	for _, body := range []string{
		`{"stop_reason":"max_tokens","content":[]}`,
		`{"stop_reason":"tool_use","content":[{"type":"tool_use","name":"execute_sql","input":{}}]}`,
		`{"stop_reason":"tool_use","content":[{"type":"tool_use","name":"propose_action","input":{"message":"ok","changes":[],"sql":"secret"}}]}`,
		`{"stop_reason":"tool_use","content":[{"type":"tool_use","name":"propose_action","input":{"message":"ok","changes":[]}},{"type":"tool_use","name":"propose_action","input":{"message":"ok","changes":[]}}]}`,
		strings.Repeat("secret", 6000),
	} {
		calls := 0
		client := New("key", "model", &http.Client{Transport: transport(func(*http.Request) (*http.Response, error) {
			calls++
			return &http.Response{StatusCode: 200, Body: io.NopCloser(strings.NewReader(body))}, nil
		})})
		if _, err := client.Propose(context.Background(), "request", Context{}); err == nil || strings.Contains(err.Error(), "secret") || calls != 1 {
			t.Fatal("unsafe or repeated provider response")
		}
	}
	calls := 0
	client := New("key", "model", &http.Client{Transport: transport(func(*http.Request) (*http.Response, error) {
		calls++
		return &http.Response{StatusCode: 500, Body: io.NopCloser(strings.NewReader("private-provider-body"))}, nil
	})})
	if _, err := client.Propose(context.Background(), "request", Context{}); err != ErrUnavailable || calls != 1 {
		t.Fatal("provider failure must be generic and not retried")
	}
}

func TestAPIKeyIsNotForwardedThroughRedirects(t *testing.T) {
	calls := 0
	client := New("private-key", "model", &http.Client{Transport: transport(func(r *http.Request) (*http.Response, error) {
		calls++
		if r.URL.Host != "api.anthropic.com" {
			t.Fatal("key would leave the provider host")
		}
		return &http.Response{StatusCode: 302, Header: http.Header{"Location": []string{"https://other.example/messages"}}, Body: io.NopCloser(strings.NewReader(""))}, nil
	})})
	if _, err := client.Propose(context.Background(), "green", Context{}); err != ErrUnavailable || calls != 1 {
		t.Fatal("unexpected redirect handling")
	}
}

func TestFormRequestsOnlySendFormCapabilities(t *testing.T) {
	client := New("key", "model", &http.Client{Transport: transport(func(r *http.Request) (*http.Response, error) {
		var body struct {
			System string `json:"system"`
		}
		if json.NewDecoder(r.Body).Decode(&body) != nil || !strings.Contains(body.System, "FORM SCOPE:") || !strings.Contains(body.System, "context.nextWeekdays") || strings.Contains(body.System, "route.plan:") || strings.Contains(body.System, "ROUTE SCOPE:") {
			t.Fatal("form request lost its rules or included route-planning instructions")
		}
		return &http.Response{StatusCode: 200, Body: io.NopCloser(strings.NewReader(`{"stop_reason":"tool_use","content":[{"type":"tool_use","name":"propose_action","input":{"message":"Review","changes":[]}}]}`))}, nil
	})})
	if _, err := client.Propose(context.Background(), "Create a weekly Thursday ride", Context{Scope: "form"}); err != nil {
		t.Fatal(err)
	}
}
