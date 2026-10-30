// Package assistant translates short requests into proposals, never database writes.
package assistant

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"strings"
	"time"
)

var ErrUnavailable = errors.New("The assistant is temporarily unavailable. Try again.")

type Client struct {
	key, model string
	http       *http.Client
}

func New(key, model string, client *http.Client) *Client {
	if strings.TrimSpace(key) == "" {
		return nil
	}
	if client == nil {
		client = &http.Client{}
	}
	bounded := *client
	if bounded.Timeout == 0 {
		bounded.Timeout = 20 * time.Second
	}
	bounded.CheckRedirect = func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }
	return &Client{key: strings.TrimSpace(key), model: model, http: &bounded}
}

// One bounded call; no automatic retries that could silently double provider spend.
func (c *Client) Propose(ctx context.Context, prompt string, info Context) (Proposal, error) {
	messages := make([]map[string]any, 0, len(info.Conversation)*2+1)
	for _, turn := range info.Conversation {
		messages = append(messages, map[string]any{"role": "user", "content": turn.Request}, map[string]any{"role": "assistant", "content": turn.Response})
	}
	info.Conversation = nil // History is sent once, as conversation turns.
	data, _ := json.Marshal(struct {
		Context Context `json:"context"`
		Request string  `json:"request"`
	}{info, prompt})
	messages = append(messages, map[string]any{"role": "user", "content": string(data)})
	body, _ := json.Marshal(map[string]any{
		"model": c.model, "max_tokens": 1800, "system": instructionsFor(info.Scope),
		"messages":    messages,
		"tools":       []any{map[string]any{"name": "propose_action", "description": "Propose a reviewable group of supported edits, or ask for clarification.", "input_schema": schemaFor(info)}},
		"tool_choice": map[string]any{"type": "tool", "name": "propose_action", "disable_parallel_tool_use": true},
	})
	request, err := http.NewRequestWithContext(ctx, http.MethodPost, "https://api.anthropic.com/v1/messages", bytes.NewReader(body))
	if err != nil {
		return Proposal{}, ErrUnavailable
	}
	request.Header.Set("x-api-key", c.key)
	request.Header.Set("anthropic-version", "2023-06-01")
	request.Header.Set("Content-Type", "application/json")
	response, err := c.http.Do(request)
	if err != nil {
		return Proposal{}, ErrUnavailable
	}
	defer response.Body.Close()
	switch response.StatusCode {
	case http.StatusUnauthorized, http.StatusForbidden:
		return Proposal{}, errors.New("The Claude API key is not authorized. Check the server configuration.")
	case http.StatusNotFound:
		return Proposal{}, errors.New("The configured Claude model is unavailable. Check ANTHROPIC_MODEL.")
	case http.StatusTooManyRequests:
		return Proposal{}, errors.New("Claude's usage limit was reached. Try again later.")
	}
	if response.StatusCode != http.StatusOK {
		return Proposal{}, ErrUnavailable
	}
	// Provider bodies/errors may contain sensitive text; never log or forward them.
	raw, err := io.ReadAll(io.LimitReader(response.Body, 32<<10+1))
	if err != nil || len(raw) > 32<<10 {
		return Proposal{}, ErrUnavailable
	}
	var result struct {
		StopReason string `json:"stop_reason"`
		Content    []struct {
			Type  string          `json:"type"`
			Name  string          `json:"name"`
			Input json.RawMessage `json:"input"`
		} `json:"content"`
	}
	if json.Unmarshal(raw, &result) != nil || result.StopReason != "tool_use" {
		return Proposal{}, ErrUnavailable
	}
	var proposal Proposal
	count := 0
	for _, block := range result.Content {
		if block.Type != "tool_use" {
			continue
		}
		count++
		decoder := json.NewDecoder(bytes.NewReader(block.Input))
		decoder.DisallowUnknownFields()
		if block.Name != "propose_action" || decoder.Decode(&proposal) != nil {
			return Proposal{}, ErrUnavailable
		}
	}
	if count != 1 {
		return Proposal{}, ErrUnavailable
	}
	return proposal, nil
}
