package strava

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"
)

var ErrReconnect = errors.New("Strava access has expired or been revoked; connect your account again")

type APIError struct {
	Status  int
	RetryAt time.Time
}

func (e *APIError) Error() string {
	if e.Status == http.StatusTooManyRequests {
		return "Strava is rate limiting requests; try again later"
	}
	return fmt.Sprintf("Strava request failed (HTTP %d)", e.Status)
}

type Config struct {
	ClientID, ClientSecret, RedirectURL, EncryptionKey string
	Workers, MaxAttempts, InteractiveReserve           int
	OverallShort, OverallDay, ReadShort, ReadDay       int
}

func (c Config) Enabled() bool {
	return c.ClientID != "" || c.ClientSecret != "" || c.RedirectURL != "" || c.EncryptionKey != ""
}
func (c Config) Validate() error {
	if !c.Enabled() {
		return nil
	}
	id, err := strconv.ParseInt(c.ClientID, 10, 64)
	if err != nil || id <= 0 || c.ClientSecret == "" {
		return errors.New("Strava requires a valid client ID and client secret")
	}
	u, err := url.Parse(c.RedirectURL)
	if err != nil || u.Host == "" || u.User != nil || u.RawQuery != "" || u.Fragment != "" || u.Path != "/settings/strava/callback" {
		return errors.New("Strava redirect URL must be an absolute callback URL without credentials or query parameters")
	}
	local := u.Hostname() == "localhost" || u.Hostname() == "127.0.0.1" || u.Hostname() == "::1"
	if u.Scheme != "https" && !(u.Scheme == "http" && local) {
		return errors.New("Strava redirect URL requires HTTPS, except on localhost")
	}
	_, err = newCipher(c.EncryptionKey)
	return err
}

type tokens struct {
	Access  string `json:"access_token"`
	Refresh string `json:"refresh_token"`
	Expires int64  `json:"expires_at"`
}
type athlete struct {
	ID         int64 `json:"id"`
	Subscriber *bool `json:"summit"`
}
type tokenResponse struct {
	tokens
	Athlete athlete `json:"athlete"`
}
type Client struct {
	config           Config
	http             *http.Client
	oauthURL, apiURL string
	budget           *budget
}

func NewClient(config Config) *Client {
	return &Client{config: config, http: &http.Client{Timeout: 10 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}, oauthURL: "https://www.strava.com/oauth", apiURL: "https://www.strava.com/api/v3"}
}
func (c *Client) AuthorizeURL(state string) string {
	q := url.Values{"client_id": {c.config.ClientID}, "redirect_uri": {c.config.RedirectURL}, "response_type": {"code"}, "approval_prompt": {"force"}, "scope": {"read,read_all"}, "state": {state}}
	return c.oauthURL + "/authorize?" + q.Encode()
}
func (c *Client) token(ctx context.Context, values url.Values) (tokenResponse, error) {
	values.Set("client_id", c.config.ClientID)
	values.Set("client_secret", c.config.ClientSecret)
	var result tokenResponse
	err := c.request(ctx, http.MethodPost, c.oauthURL+"/token", values, "", false, &result)
	if err != nil {
		var api *APIError
		if errors.As(err, &api) && (api.Status == 400 || api.Status == 401) {
			return result, ErrReconnect
		}
		return result, err
	}
	if result.Access == "" || result.Refresh == "" || result.Expires <= time.Now().Unix() {
		return result, errors.New("Strava returned incomplete credentials")
	}
	return result, nil
}
func (c *Client) profile(ctx context.Context, access string) (athlete, error) {
	var result athlete
	err := c.request(ctx, http.MethodGet, c.apiURL+"/athlete", nil, access, false, &result)
	if err == nil && result.ID <= 0 {
		err = errors.New("Strava returned an incomplete athlete profile")
	}
	return result, err
}
func (c *Client) revoke(ctx context.Context, refresh string) error {
	return c.request(ctx, http.MethodPost, c.oauthURL+"/revoke", url.Values{"token": {refresh}, "token_type_hint": {"refresh_token"}}, "", true, nil)
}
func (c *Client) request(ctx context.Context, method, endpoint string, form url.Values, access string, basic bool, out any) error {
	var body io.Reader
	if form != nil {
		body = strings.NewReader(form.Encode())
	}
	response, err := c.do(ctx, method, endpoint, body, form != nil, access, basic)
	if err != nil {
		return err
	}
	defer response.Body.Close()
	if out != nil && json.NewDecoder(io.LimitReader(response.Body, 1<<20)).Decode(out) != nil {
		return errors.New("Strava returned an invalid response")
	}
	return nil
}
func (c *Client) do(ctx context.Context, method, endpoint string, body io.Reader, isForm bool, access string, basic bool) (*http.Response, error) {
	req, err := http.NewRequestWithContext(ctx, method, endpoint, body)
	if err != nil {
		return nil, errors.New("invalid Strava endpoint")
	}
	req.Header.Set("Accept", "application/json")
	if isForm {
		req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	}
	if access != "" {
		req.Header.Set("Authorization", "Bearer "+access)
	}
	if basic {
		req.SetBasicAuth(c.config.ClientID, c.config.ClientSecret)
	}
	var reserved reservation
	if c.budget != nil && strings.HasPrefix(endpoint, c.apiURL+"/") {
		reserved, err = c.budget.acquire(ctx)
		if err != nil {
			return nil, err
		}
	}
	response, err := c.http.Do(req)
	if len(reserved.windows) > 0 {
		// The caller may have timed out; accounting still needs a bounded independent commit.
		accounting, cancel := context.WithTimeout(context.WithoutCancel(ctx), 3*time.Second)
		recordErr := c.budget.reconcile(accounting, reserved, response)
		cancel()
		if recordErr != nil {
			if response != nil {
				response.Body.Close()
			}
			return nil, budgetError(recordErr)
		}
	}
	// Never include response bodies or request URLs in errors: they can contain credentials.
	if err != nil {
		return nil, &TransportError{cause: err}
	}
	if response.StatusCode < 200 || response.StatusCode >= 300 {
		response.Body.Close()
		switch response.StatusCode {
		case http.StatusUnauthorized:
			return nil, ErrReconnect
		case http.StatusTooManyRequests:
			retryAt := retryAfter(response.Header, time.Now())
			if len(reserved.windows) > 0 {
				accounting, cancel := context.WithTimeout(context.WithoutCancel(ctx), 3*time.Second)
				quotas, readErr := c.budget.snapshot(accounting)
				cancel()
				if readErr != nil {
					return nil, budgetError(readErr)
				}
				for _, q := range quotas {
					if q.Blocked.After(retryAt) {
						retryAt = q.Blocked
					}
				}
			}
			return nil, &APIError{Status: response.StatusCode, RetryAt: retryAt}
		}
		return nil, &APIError{Status: response.StatusCode, RetryAt: retryAfter(response.Header, time.Now())}
	}
	return response, nil
}
