package strava

import (
	"bytes"
	"context"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"github.com/munyac98/retki-go/internal/dbtest"
)

func testConfig() Config {
	return Config{ClientID: "123", ClientSecret: "test-client-secret", RedirectURL: "http://localhost:3001/settings/strava/callback", EncryptionKey: base64.StdEncoding.EncodeToString(bytes.Repeat([]byte{7}, 32))}
}
func TestTokenEncryptionIsAuthenticatedAndUserBound(t *testing.T) {
	aead, err := newCipher(testConfig().EncryptionKey)
	if err != nil {
		t.Fatal(err)
	}
	plaintext := []byte(`{"access_token":"secret-access","refresh_token":"secret-refresh"}`)
	encrypted := encrypt(aead, "user-a", plaintext)
	if bytes.Contains(encrypted, []byte("secret")) {
		t.Fatal("plaintext leaked")
	}
	again := encrypt(aead, "user-a", plaintext)
	if bytes.Equal(encrypted, again) {
		t.Fatal("nonce reused")
	}
	decoded, err := decrypt(aead, "user-a", encrypted)
	if err != nil || !bytes.Equal(decoded, plaintext) {
		t.Fatalf("decrypt: %v", err)
	}
	if _, err = decrypt(aead, "user-b", encrypted); err == nil {
		t.Fatal("ciphertext accepted for another user")
	}
	encrypted[len(encrypted)-1] ^= 1
	if _, err = decrypt(aead, "user-a", encrypted); err == nil {
		t.Fatal("tampered ciphertext accepted")
	}
	if _, err = decrypt(aead, "user-a", []byte("short")); err == nil {
		t.Fatal("short ciphertext accepted")
	}
}
func TestConfigRequiresCompleteSecureSettings(t *testing.T) {
	if err := (Config{}).Validate(); err != nil {
		t.Fatal(err)
	}
	cases := []Config{testConfig(), testConfig(), testConfig(), testConfig()}
	cases[0].EncryptionKey = "short"
	cases[1].RedirectURL = "http://example.test/callback"
	cases[2].ClientSecret = ""
	cases[3].RedirectURL = "https://example.test/callback?token=oops"
	for _, config := range cases {
		if err := config.Validate(); err == nil {
			t.Fatalf("accepted invalid configuration")
		}
	}
	if err := testConfig().Validate(); err != nil {
		t.Fatal(err)
	}
}
func TestClientDoesNotExposeRemoteErrorsOrFollowRedirects(t *testing.T) {
	target := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { t.Error("followed credentials redirect") }))
	defer target.Close()
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/redirect" {
			http.Redirect(w, r, target.URL, http.StatusTemporaryRedirect)
			return
		}
		w.WriteHeader(http.StatusBadRequest)
		fmt.Fprint(w, `{"message":"test-client-secret secret-access"}`)
	}))
	defer server.Close()
	client := NewClient(testConfig())
	for _, path := range []string{"/error", "/redirect"} {
		err := client.request(context.Background(), http.MethodPost, server.URL+path, nil, "secret-access", false, nil)
		if err == nil || strings.Contains(err.Error(), "secret") {
			t.Fatalf("unsafe error: %v", err)
		}
	}
}
func TestPostgresStravaLinkRefreshAndDisconnect(t *testing.T) {
	pool := dbtest.Open(t)
	ctx := context.Background()
	user := dbtest.User(t, pool, "strava-"+dbtest.Unique(t)+"@example.test")
	other := dbtest.User(t, pool, "strava-other-"+dbtest.Unique(t)+"@example.test")
	t.Cleanup(func() { pool.Exec(ctx, "DELETE FROM users WHERE id=ANY($1::uuid[])", []string{user, other}) })
	var refreshes, revocations, listCalls atomic.Int32
	var failProfile atomic.Bool
	var failRevoke atomic.Bool
	athleteID := time.Now().UnixNano() / 1000
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/oauth/token":
			r.ParseForm()
			if r.Form.Get("client_secret") != "test-client-secret" {
				t.Error("missing client credentials")
			}
			if r.Form.Get("grant_type") == "refresh_token" {
				refreshes.Add(1)
				time.Sleep(25 * time.Millisecond)
				if r.Form.Get("refresh_token") != "refresh-1" {
					t.Error("used stale refresh token")
				}
				json.NewEncoder(w).Encode(tokenResponse{tokens: tokens{Access: "access-2", Refresh: "refresh-2", Expires: time.Now().Add(time.Hour).Unix()}})
			} else {
				yes := true
				json.NewEncoder(w).Encode(tokenResponse{tokens: tokens{Access: "access-1", Refresh: "refresh-1", Expires: time.Now().Add(time.Hour).Unix()}, Athlete: athlete{ID: athleteID, Subscriber: &yes}})
			}
		case "/api/athlete":
			if failProfile.Load() {
				w.WriteHeader(http.StatusServiceUnavailable)
				return
			}
			if r.Header.Get("Authorization") != "Bearer access-2" {
				t.Error("profile used wrong access token")
			}
			no := false
			json.NewEncoder(w).Encode(athlete{ID: athleteID, Subscriber: &no})
		case "/api/athletes/" + fmt.Sprint(athleteID) + "/routes":
			listCalls.Add(1)
			if r.Header.Get("Authorization") != "Bearer access-2" {
				t.Error("route list used wrong access token")
			}
			json.NewEncoder(w).Encode([]Route{{ID: 9007199254740993, Name: "Private gravel", Type: 6, Distance: 20000, Gain: 100}, {ID: 2, Name: "Run", Type: 2}})
		case "/api/routes/9007199254740993":
			json.NewEncoder(w).Encode(Route{ID: 9007199254740993, Name: "Private gravel", Type: 6, Athlete: athlete{ID: athleteID}})
		case "/api/routes/9007199254740995":
			w.WriteHeader(http.StatusNotFound)
		case "/api/routes/9007199254740994":
			json.NewEncoder(w).Encode(Route{ID: 9007199254740994, Name: "Not yours", Type: 1, Athlete: athlete{ID: athleteID + 1}})
		case "/api/routes/9007199254740993/export_gpx":
			fmt.Fprint(w, `<gpx><trk><trkseg><trkpt lat="60" lon="24"/><trkpt lat="60.1" lon="24.1"/></trkseg></trk></gpx>`)
		case "/oauth/revoke":
			if failRevoke.Load() {
				w.WriteHeader(http.StatusServiceUnavailable)
				return
			}
			id, secret, ok := r.BasicAuth()
			if !ok || id != "123" || secret != "test-client-secret" {
				t.Error("missing revocation basic auth")
			}
			r.ParseForm()
			if r.Form.Get("token") != "refresh-2" {
				t.Error("did not revoke latest token")
			}
			revocations.Add(1)
		default:
			t.Errorf("unexpected Strava request: %s", r.URL.Path)
			w.WriteHeader(404)
		}
	}))
	defer server.Close()
	service, err := NewService(pool, testConfig())
	if err != nil {
		t.Fatal(err)
	}
	service.client.budget.application = "test:" + dbtest.Unique(t)
	t.Cleanup(func() {
		pool.Exec(ctx, `DELETE FROM provider_rate_limits WHERE application_id=$1`, service.client.budget.application)
	})
	service.client.oauthURL = server.URL + "/oauth"
	service.client.apiURL = server.URL + "/api"
	state, _, err := service.Begin(ctx, user)
	if err != nil {
		t.Fatal(err)
	}
	if _, err = pool.Exec(ctx, "UPDATE strava_oauth_states SET expires_at=now()-interval '1 minute' WHERE user_id=$1", user); err != nil {
		t.Fatal(err)
	}
	if err = service.Complete(ctx, user, state, "code"); !errors.Is(err, ErrState) {
		t.Fatal("accepted expired OAuth state")
	}
	state, _, err = service.Begin(ctx, user)
	if err != nil {
		t.Fatal(err)
	}
	if err = service.Complete(ctx, other, state, "code"); !errors.Is(err, ErrState) {
		t.Fatalf("accepted another user's state: %v", err)
	}
	if err = service.Complete(ctx, user, state, "code"); err != nil {
		t.Fatal(err)
	}
	if err = service.Complete(ctx, user, state, "code"); !errors.Is(err, ErrState) {
		t.Fatalf("accepted replay: %v", err)
	}
	status, err := service.Status(ctx, user)
	if err != nil || !status.Connected || status.Subscriber == nil || !*status.Subscriber {
		t.Fatalf("bad connection: %+v %v", status, err)
	}
	status, err = service.Status(ctx, other)
	if err != nil || status.Connected {
		t.Fatal("connection leaked to another user")
	}
	var encrypted []byte
	if err = pool.QueryRow(ctx, "SELECT encrypted_tokens FROM strava_connections WHERE user_id=$1", user).Scan(&encrypted); err != nil {
		t.Fatal(err)
	}
	if bytes.Contains(encrypted, []byte("access-1")) || bytes.Contains(encrypted, []byte("refresh-1")) {
		t.Fatal("tokens stored in plaintext")
	}
	expired, _ := json.Marshal(tokens{Access: "access-1", Refresh: "refresh-1", Expires: time.Now().Add(-time.Minute).Unix()})
	if _, err = pool.Exec(ctx, "UPDATE strava_connections SET encrypted_tokens=$2 WHERE user_id=$1", user, encrypt(service.cipher, user, expired)); err != nil {
		t.Fatal(err)
	}
	// A profile outage must not roll back the newly rotated refresh token.
	failProfile.Store(true)
	var failed sync.WaitGroup
	for i := 0; i < 2; i++ {
		failed.Add(1)
		go func() {
			defer failed.Done()
			if err := service.Refresh(ctx, user); err == nil {
				t.Error("reported success during profile outage")
			}
		}()
	}
	failed.Wait()
	if refreshes.Load() != 1 {
		t.Fatalf("concurrent expired tokens refreshed %d times", refreshes.Load())
	}
	failProfile.Store(false)
	var wg sync.WaitGroup
	for i := 0; i < 2; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			if err := service.Refresh(ctx, user); err != nil {
				t.Error(err)
			}
		}()
	}
	wg.Wait()
	if refreshes.Load() != 1 {
		t.Fatalf("refreshed %d times; expected once", refreshes.Load())
	}
	status, err = service.Status(ctx, user)
	if err != nil || status.Subscriber == nil || *status.Subscriber {
		t.Fatal("subscription was not refreshed")
	}
	page, err := service.Routes(ctx, user, 1)
	if err != nil || len(page.Routes) != 1 || page.Routes[0].IDString() != "9007199254740993" || page.Routes[0].RideType() != "gravel" {
		t.Fatalf("route list: %+v %v", page, err)
	}
	page.Routes[0].Name = "Modified local result"
	cached, err := service.Routes(ctx, user, 1)
	if err != nil || cached.Routes[0].Name != "Private gravel" || listCalls.Load() != 1 {
		t.Fatal("route cache missed or shared mutable data")
	}
	service.ClearRouteCache(user)
	if _, err = service.Routes(ctx, user, 1); err != nil || listCalls.Load() != 2 {
		t.Fatal("explicit cache refresh failed")
	}
	info, err := service.ImportInfo(ctx, user, 9007199254740993)
	if err != nil || info.RouteID != "" || info.Key == "" {
		t.Fatalf("new import info: %+v %v", info, err)
	}
	var localID string
	err = pool.QueryRow(ctx, `INSERT INTO routes(owner_id,name,ride_type,distance_m,elevation_gain_m,creation_key) VALUES($1,'Imported','road',100,0,$2::uuid) RETURNING id::text`, user, info.Key).Scan(&localID)
	if err != nil {
		t.Fatal(err)
	}
	if _, err = pool.Exec(ctx, "UPDATE routes SET name='Edited route' WHERE id=$1", localID); err != nil {
		t.Fatal(err)
	}
	existing, err := service.ImportInfo(ctx, user, 9007199254740993)
	if err != nil || existing.RouteID != localID || existing.Key != info.Key {
		t.Fatal("edited existing import was not recognized")
	}
	if _, err = pool.Exec(ctx, "UPDATE routes SET deleted_at=now() WHERE id=$1", localID); err != nil {
		t.Fatal(err)
	}
	existing, err = service.ImportInfo(ctx, user, 9007199254740993)
	if err != nil || !existing.Deleted {
		t.Fatal("deleted import would be recreated")
	}
	if _, err = pool.Exec(ctx, "DELETE FROM routes WHERE id=$1", localID); err != nil {
		t.Fatal(err)
	}
	remote, data, err := service.RouteGPX(ctx, user, 9007199254740993)
	if err != nil || remote.Name != "Private gravel" || !strings.Contains(string(data), "<gpx>") {
		t.Fatalf("GPX download failed: %v", err)
	}
	if _, _, err = service.RouteGPX(ctx, user, 9007199254740994); err == nil {
		t.Fatal("imported another athlete's route")
	}
	if _, _, err = service.RouteGPX(ctx, user, 9007199254740995); err == nil {
		t.Fatal("missing Strava resource accepted")
	}
	if _, err = service.Routes(ctx, user, 1); err != nil || listCalls.Load() != 3 {
		t.Fatal("known-deleted Strava data remained cached")
	}
	if _, err = pool.Exec(ctx, "UPDATE strava_connections SET granted_scope='read' WHERE user_id=$1", user); err != nil {
		t.Fatal(err)
	}
	if _, err = service.Routes(ctx, user, 1); !errors.Is(err, ErrRoutePermission) {
		t.Fatalf("legacy scope was accepted: %v", err)
	}
	if _, err = pool.Exec(ctx, "UPDATE strava_connections SET granted_scope='read_all' WHERE user_id=$1", user); err != nil {
		t.Fatal(err)
	}
	pending, _, err := service.Begin(ctx, user)
	if err != nil {
		t.Fatal(err)
	}
	failRevoke.Store(true)
	if err = service.Disconnect(ctx, user); err == nil {
		t.Fatal("reported successful disconnect when revocation failed")
	}
	status, err = service.Status(ctx, user)
	if err != nil || !status.Connected {
		t.Fatal("deleted connection despite failed revocation")
	}
	failRevoke.Store(false)
	if err = service.Disconnect(ctx, user); err != nil {
		t.Fatal(err)
	}
	service.routeCache.Lock()
	for key := range service.routeCache.pages {
		if key.userID == user {
			t.Error("disconnect retained cached route data")
		}
	}
	service.routeCache.Unlock()
	if revocations.Load() != 1 {
		t.Fatal("token not revoked")
	}
	if err = service.Complete(ctx, user, pending, "code"); !errors.Is(err, ErrState) {
		t.Fatal("disconnect did not invalidate pending authorization")
	}
	status, err = service.Status(ctx, user)
	if err != nil || status.Connected {
		t.Fatal("connection survived disconnect")
	}
}

func TestAuthorizeURLRequestsPrivateRouteAccess(t *testing.T) {
	u, err := url.Parse(NewClient(testConfig()).AuthorizeURL("browser-state"))
	if err != nil {
		t.Fatal(err)
	}
	if u.Query().Get("scope") != "read,read_all" || u.Query().Get("approval_prompt") != "force" {
		t.Fatal("private route permission was not requested")
	}
}

func TestRouteCacheCopiesMutableFields(t *testing.T) {
	subscribed := true
	original := RoutePage{Routes: []Route{{Name: "Original", Athlete: athlete{Subscriber: &subscribed}}}}
	cloned := cloneRoutePage(original)
	cloned.Routes[0].Name = "Changed"
	*cloned.Routes[0].Athlete.Subscriber = false
	if original.Routes[0].Name != "Original" || !*original.Routes[0].Athlete.Subscriber {
		t.Fatal("cache shared mutable fields with caller")
	}
}
